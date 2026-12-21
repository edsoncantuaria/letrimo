const MAX_BYTES = 1_000_000;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 8_000;

const PRIVATE_V4 = [
  /^0\./,
  /^10\./,
  /^127\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
];

/** Bloqueia hosts internos (SSRF). Em produção o Workers já não alcança a rede privada; é defesa extra. */
export function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  )
    return true;
  if (PRIVATE_V4.some((re) => re.test(host))) return true;
  return (
    host === '::1' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80')
  );
}

export class FeedFetchError extends Error {}

function checkUrl(raw: string, allowPrivate: boolean): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new FeedFetchError('Endereço inválido.');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:')
    throw new FeedFetchError('Só são aceitos http:// ou https://.');
  if (!allowPrivate && isPrivateHost(url.hostname))
    throw new FeedFetchError('Esse endereço aponta para a rede interna e não pode ser coletado.');
  return url;
}

async function readLimited(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new FeedFetchError('O feed passa de 1 MB e foi recusado.');
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    all.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(all);
}

/** Baixa o XML do feed com limite de tempo, de tamanho e de redirecionamentos (cada salto é revalidado). */
export async function fetchFeedXml(
  fetchFn: typeof fetch,
  raw: string,
  allowPrivate: boolean,
): Promise<string> {
  let url = checkUrl(raw, allowPrivate);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    let response: Response;
    try {
      response = await fetchFn(url.toString(), {
        redirect: 'manual',
        headers: {
          accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
          'user-agent': 'Letrimo/1.0 (leitor de feeds)',
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new FeedFetchError('Não foi possível conectar ao servidor do feed.');
    }
    const location = response.headers.get('location');
    if (response.status >= 300 && response.status < 400 && location) {
      url = checkUrl(new URL(location, url).toString(), allowPrivate);
      continue;
    }
    if (!response.ok) throw new FeedFetchError(`O servidor respondeu ${response.status}.`);
    return readLimited(response);
  }
  throw new FeedFetchError('Redirecionamentos demais.');
}
