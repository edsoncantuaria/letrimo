import type { Env } from '../env';

/** Canal bruto de bytes: em produção vem de `cloudflare:sockets`; nos testes, de `node:net`. */
export interface SmtpSocket {
  readable: ReadableStream<Uint8Array>;
  writable: WritableStream<Uint8Array>;
  startTls?: () => SmtpSocket;
  close: () => Promise<void>;
}

export type SocketFactory = (
  host: string,
  port: number,
  secure: 'tls' | 'starttls' | 'none',
) => Promise<SmtpSocket>;

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

export interface SmtpConfig {
  host: string;
  port: number;
  secure: 'tls' | 'starttls' | 'none';
  user?: string;
  pass?: string;
  from: string;
}

export class SmtpError extends Error {}

export function smtpConfig(env: Env): SmtpConfig | null {
  if (!env.SMTP_HOST || !env.SMTP_FROM) return null;
  const secure =
    env.SMTP_SECURE === 'tls' || env.SMTP_SECURE === 'none' ? env.SMTP_SECURE : 'starttls';
  return {
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT) || (secure === 'tls' ? 465 : 587),
    secure,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.SMTP_FROM,
  };
}

/** Abre a conexão TCP pelo runtime do Workers. O import é dinâmico para o módulo carregar no Node. */
export const workersSocket: SocketFactory = async (host, port, secure) => {
  const specifier = 'cloudflare:sockets';
  const { connect } = (await import(
    /* @vite-ignore */ specifier
  )) as typeof import('cloudflare:sockets');
  const socket = connect(
    { hostname: host, port },
    {
      secureTransport: secure === 'tls' ? 'on' : secure === 'starttls' ? 'starttls' : 'off',
      allowHalfOpen: false,
    },
  );
  const wrap = (s: ReturnType<typeof connect>): SmtpSocket => ({
    readable: s.readable,
    writable: s.writable,
    startTls: () => wrap(s.startTls()),
    close: () => s.close(),
  });
  return wrap(socket);
};

class Session {
  private buffer = '';
  private reader: ReadableStreamDefaultReader<Uint8Array>;
  private writer: WritableStreamDefaultWriter<Uint8Array>;
  private decoder = new TextDecoder();
  private encoder = new TextEncoder();

  constructor(private socket: SmtpSocket) {
    this.reader = socket.readable.getReader();
    this.writer = socket.writable.getWriter();
  }

  /** Lê uma resposta completa (todas as linhas até a que tem “código espaço”). */
  async reply(): Promise<{ code: number; lines: string[] }> {
    const lines: string[] = [];
    for (;;) {
      const newline = this.buffer.indexOf('\n');
      if (newline < 0) {
        const chunk = await this.reader.read();
        if (chunk.done) throw new SmtpError('Conexão encerrada pelo servidor SMTP.');
        this.buffer += this.decoder.decode(chunk.value, { stream: true });
        continue;
      }
      const line = this.buffer.slice(0, newline).replace(/\r$/, '');
      this.buffer = this.buffer.slice(newline + 1);
      lines.push(line);
      if (/^\d{3} /.test(line) || /^\d{3}$/.test(line))
        return { code: Number(line.slice(0, 3)), lines };
    }
  }

  async send(line: string): Promise<void> {
    await this.writer.write(this.encoder.encode(`${line}\r\n`));
  }

  async expect(codes: number[], line?: string): Promise<string[]> {
    if (line !== undefined) await this.send(line);
    const answer = await this.reply();
    if (!codes.includes(answer.code))
      throw new SmtpError(`SMTP respondeu ${answer.lines.join(' | ')}`);
    return answer.lines;
  }

  upgrade(): void {
    if (!this.socket.startTls) throw new SmtpError('O transporte não suporta STARTTLS.');
    this.reader.releaseLock();
    this.writer.releaseLock();
    this.socket = this.socket.startTls();
    this.reader = this.socket.readable.getReader();
    this.writer = this.socket.writable.getWriter();
    this.buffer = '';
  }

  close = (): Promise<void> => this.socket.close().catch(() => undefined);
}

const b64 = (text: string): string => btoa(String.fromCharCode(...new TextEncoder().encode(text)));
const headerSafe = (value: string): string => value.replace(/[\r\n]+/g, ' ');

export function buildMessage(cfg: SmtpConfig, mail: Mail, now: Date): string {
  const body = mail.text.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..');
  const subject = /^[\x20-\x7e]*$/.test(mail.subject)
    ? mail.subject
    : `=?UTF-8?B?${b64(mail.subject)}?=`;
  return [
    `From: ${headerSafe(cfg.from)}`,
    `To: ${headerSafe(mail.to)}`,
    `Subject: ${headerSafe(subject)}`,
    `Date: ${now.toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@letrimo>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    (b64(body).match(/.{1,76}/g) ?? []).join('\r\n'),
  ].join('\r\n');
}

const addressOf = (from: string): string => /<([^>]+)>/.exec(from)?.[1] ?? from;

/** Envia um e-mail de texto. Lança SmtpError quando o servidor recusa ou a conexão falha. */
export async function sendMail(
  cfg: SmtpConfig,
  mail: Mail,
  open: SocketFactory = workersSocket,
): Promise<void> {
  const session = new Session(await open(cfg.host, cfg.port, cfg.secure));
  try {
    await session.expect([220]);
    await session.expect([250], 'EHLO letrimo');
    if (cfg.secure === 'starttls') {
      await session.expect([220], 'STARTTLS');
      session.upgrade();
      await session.expect([250], 'EHLO letrimo');
    }
    if (cfg.user && cfg.pass) {
      await session.expect([334], 'AUTH LOGIN');
      await session.expect([334], b64(cfg.user));
      await session.expect([235], b64(cfg.pass));
    }
    await session.expect([250], `MAIL FROM:<${addressOf(cfg.from)}>`);
    await session.expect([250, 251], `RCPT TO:<${mail.to}>`);
    await session.expect([354], 'DATA');
    await session.expect([250], `${buildMessage(cfg, mail, new Date())}\r\n.`);
    await session.expect([221], 'QUIT').catch(() => undefined);
  } finally {
    await session.close();
  }
}
