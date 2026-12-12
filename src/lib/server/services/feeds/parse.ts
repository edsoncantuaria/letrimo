import { XMLParser } from 'fast-xml-parser';

export interface FeedItem {
  guid: string;
  title: string;
  link: string;
  body: string;
  publishedAt: number;
}

export const MAX_BODY_CHARS = 4000;
export const MAX_ITEMS = 30;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  processEntities: true,
  trimValues: true,
});

type Node = Record<string, unknown>;

const list = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : value === undefined ? [] : [value];

function text(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (value && typeof value === 'object') return text((value as Node)['#text']);
  return '';
}

const NAMED: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

/** HTML do feed para texto corrido: sem tags, sem entidades, espaços normalizados. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|br)>|<br\s*\/?>/gi, '. ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_m, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (m, name: string) => NAMED[name.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;!?])/g, '$1')
    .replace(/(\.\s*){2,}/g, '. ')
    .trim();
}

function atomLink(value: unknown): string {
  const links = list(value) as Node[];
  const alternate = links.find((l) => !l['@_rel'] || l['@_rel'] === 'alternate') ?? links[0];
  return alternate ? text(alternate['@_href']) : '';
}

function toItem(node: Node, atom: boolean): FeedItem | null {
  const title = htmlToText(text(node.title));
  const link = (atom ? atomLink(node.link) : text(node.link)).trim();
  if (!title || !/^https?:\/\//i.test(link)) return null;
  const rawBody =
    text(node['content:encoded']) ||
    text(node.content) ||
    text(node.description) ||
    text(node.summary);
  const date = Date.parse(
    text(node.pubDate) || text(node.published) || text(node.updated) || text(node['dc:date']),
  );
  return {
    guid: text(node.guid) || text(node.id) || link,
    title,
    link,
    body: htmlToText(rawBody).slice(0, MAX_BODY_CHARS),
    publishedAt: Number.isNaN(date) ? 0 : date,
  };
}

/** Lê RSS 2.0, RSS 1.0 (RDF) ou Atom. Lança Error quando o XML não é um feed. */
export function parseFeed(xml: string): FeedItem[] {
  const root = parser.parse(xml) as Node;
  const rss = root.rss as Node | undefined;
  const atom = root.feed as Node | undefined;
  const rdf = root['rdf:RDF'] as Node | undefined;
  const raw = rss
    ? list((rss.channel as Node | undefined)?.item)
    : atom
      ? list(atom.entry)
      : rdf
        ? list(rdf.item)
        : null;
  if (raw === null) throw new Error('O endereço não devolveu um feed RSS ou Atom.');
  return raw
    .map((node) => toItem(node as Node, Boolean(atom)))
    .filter((item): item is FeedItem => item !== null)
    .slice(0, MAX_ITEMS);
}
