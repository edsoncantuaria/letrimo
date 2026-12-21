import { createServer, type Server, type Socket } from 'node:net';
import { Readable, Writable } from 'node:stream';
import { afterEach, describe, expect, it } from 'vitest';
import {
  type SmtpConfig,
  type SocketFactory,
  buildMessage,
  sendMail,
  smtpConfig,
} from '../../src/lib/server/providers/smtp';

let server: Server | undefined;
afterEach(() => new Promise<void>((done) => (server ? server.close(() => done()) : done())));

/** Servidor SMTP de mentira: responde ao roteiro de comandos e guarda o que recebeu. */
function fakeSmtp(rejectRcpt = false): Promise<{ port: number; received: string[] }> {
  const received: string[] = [];
  server = createServer((socket: Socket) => {
    let data = false;
    socket.write('220 fake ESMTP\r\n');
    socket.on('data', (chunk) => {
      for (const line of chunk.toString().split('\r\n').filter(Boolean)) {
        received.push(line);
        if (data) {
          if (line === '.') {
            data = false;
            socket.write('250 queued\r\n');
          }
        } else if (line.startsWith('EHLO')) socket.write('250-fake\r\n250 AUTH LOGIN\r\n');
        else if (line === 'AUTH LOGIN') socket.write('334 VXNlcm5hbWU6\r\n');
        else if (line === Buffer.from('usuario').toString('base64'))
          socket.write('334 UGFzc3dvcmQ6\r\n');
        else if (line === Buffer.from('segredo').toString('base64')) socket.write('235 ok\r\n');
        else if (line.startsWith('MAIL FROM')) socket.write('250 ok\r\n');
        else if (line.startsWith('RCPT TO'))
          socket.write(rejectRcpt ? '550 no such user\r\n' : '250 ok\r\n');
        else if (line === 'DATA') {
          data = true;
          socket.write('354 go\r\n');
        } else if (line === 'QUIT') socket.end('221 bye\r\n');
      }
    });
  });
  return new Promise((resolve) =>
    server?.listen(0, '127.0.0.1', () =>
      resolve({ port: (server?.address() as { port: number }).port, received }),
    ),
  );
}

const open: SocketFactory = async (host, port) => {
  const { connect } = await import('node:net');
  const socket = connect(port, host);
  await new Promise<void>((ok) => socket.once('connect', () => ok()));
  return {
    readable: Readable.toWeb(socket) as ReadableStream<Uint8Array>,
    writable: Writable.toWeb(socket) as WritableStream<Uint8Array>,
    close: async () => void socket.end(),
  };
};

const config = (port: number): SmtpConfig => ({
  host: '127.0.0.1',
  port,
  secure: 'none',
  user: 'usuario',
  pass: 'segredo',
  from: 'Letrimo <nao-responda@letrimo.example>',
});

describe('cliente SMTP', () => {
  it('conversa com o servidor, autentica e entrega a mensagem codificada', async () => {
    const { port, received } = await fakeSmtp();
    await sendMail(
      config(port),
      { to: 'ana@exemplo.com.br', subject: 'Redefinir a sua senha', text: 'Olá\n.linha com ponto' },
      open,
    );
    expect(received).toContain('MAIL FROM:<nao-responda@letrimo.example>');
    expect(received).toContain('RCPT TO:<ana@exemplo.com.br>');
    expect(received).toContain('QUIT');
  });

  it('lança erro quando o servidor recusa o destinatário', async () => {
    const { port } = await fakeSmtp(true);
    await expect(
      sendMail(config(port), { to: 'x@y.com', subject: 's', text: 't' }, open),
    ).rejects.toThrow('550');
  });

  it('monta cabeçalhos seguros e corpo em base64 UTF-8', () => {
    const raw = buildMessage(
      config(25),
      { to: 'a@b.com\r\nBcc: x@y.com', subject: 'Atenção: recibo', text: 'Olá, mundo' },
      new Date(0),
    );
    expect(raw).not.toMatch(/\r\nBcc:/);
    expect(raw).toContain('Subject: =?UTF-8?B?');
    expect(raw).toContain('Content-Transfer-Encoding: base64');
  });

  it('só considera o SMTP configurado com host e remetente', () => {
    expect(smtpConfig({ SMTP_HOST: 'smtp.example' } as never)).toBeNull();
    expect(smtpConfig({ SMTP_HOST: 'smtp.example', SMTP_FROM: 'a@b.c' } as never)).toMatchObject({
      port: 587,
      secure: 'starttls',
    });
  });
});
