import { describe, expect, it } from 'vitest';
import { fetchFeedXml, isPrivateHost } from '../../src/lib/server/services/feeds/fetch';
import { htmlToText, parseFeed } from '../../src/lib/server/services/feeds/parse';

const ATOM = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Título Atom</title><id>tag:x,1</id>
<link rel="alternate" href="https://site.example/a"/><updated>2026-12-08T10:00:00Z</updated><summary>Resumo &amp; texto</summary></entry></feed>`;

describe('leitura de feeds', () => {
  it('lê Atom com link por atributo e entidades', () => {
    const [item] = parseFeed(ATOM);
    expect(item).toMatchObject({
      title: 'Título Atom',
      link: 'https://site.example/a',
      guid: 'tag:x,1',
      body: 'Resumo & texto',
    });
    expect(item?.publishedAt).toBe(Date.UTC(2026, 11, 8, 10));
  });

  it('descarta itens sem título ou sem link válido', () => {
    const xml =
      '<rss><channel><item><title>Sem link</title></item><item><title>Ok</title><link>https://a.example/x</link></item></channel></rss>';
    expect(parseFeed(xml).map((i) => i.title)).toEqual(['Ok']);
  });

  it('recusa conteúdo que não é feed', () => {
    expect(() => parseFeed('<html><body>oi</body></html>')).toThrow('feed RSS ou Atom');
  });

  it('limpa HTML, scripts e entidades numéricas', () => {
    expect(htmlToText('<p>Olá&nbsp;&#233;<script>alert(1)</script></p><p>Fim</p>')).toBe(
      'Olá é. Fim.',
    );
  });
});

describe('busca segura do feed', () => {
  it('identifica hosts internos', () => {
    for (const host of [
      'localhost',
      '127.0.0.1',
      '10.1.2.3',
      '192.168.0.9',
      '172.20.0.1',
      '169.254.169.254',
      '[::1]',
      'api.internal',
    ]) {
      expect(isPrivateHost(host), host).toBe(true);
    }
    expect(isPrivateHost('gazeta.example')).toBe(false);
  });

  it('revalida cada redirecionamento', async () => {
    const hop = async (url: RequestInfo | URL) =>
      String(url).startsWith('https://a.example')
        ? new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/segredo' } })
        : new Response('x');
    await expect(
      fetchFeedXml(hop as typeof fetch, 'https://a.example/feed', false),
    ).rejects.toThrow('rede interna');
  });

  it('recusa feed acima de 1 MB', async () => {
    const big = async () => new Response('x'.repeat(1_100_000));
    await expect(
      fetchFeedXml(big as typeof fetch, 'https://a.example/feed', false),
    ).rejects.toThrow('1 MB');
  });
});
