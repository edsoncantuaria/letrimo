import { AI_REPLY, FEED_XML, json, type World } from './fakes';

/** Roteia feed, IA e Telegram para respostas de sucesso. Cada teste pode sobrescrever com world.route. */
export function routeHappyPath(world: World): void {
  world.route(
    'https://gazeta.example/feed',
    () => new Response(FEED_XML, { headers: { 'content-type': 'application/rss+xml' } }),
  );
  world.route('http://ia.test/v1/chat/completions', () =>
    json({ choices: [{ message: { content: JSON.stringify(AI_REPLY) } }] }),
  );
  world.route('http://telegram.test/bot', ({ url }) => {
    if (url.endsWith('/getMe')) return json({ ok: true, result: { id: 777 } });
    if (url.endsWith('/getChat'))
      return json({ ok: true, result: { id: -1001, type: 'channel', title: 'Canal de Teste' } });
    if (url.endsWith('/getChatMember'))
      return json({ ok: true, result: { status: 'administrator', can_post_messages: true } });
    if (url.endsWith('/sendMessage')) return json({ ok: true, result: { message_id: 4821 } });
    return json({ ok: false, description: 'método desconhecido' });
  });
}

export const SOURCE = {
  nome: 'Gazeta de Teste — Cidades',
  url: 'https://gazeta.example/feed.xml',
  cadaMinutos: 60,
};
