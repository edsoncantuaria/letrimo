// Seed opcional de demonstração para desenvolvimento local (nunca ligado por padrão).
// Popula o D1 local com uma conta de demonstração, fontes RSS fictícias e roteiros de exemplo.
import { getPlatformProxy } from 'wrangler';

const EMAIL = 'demo@letrimo.test';
const PASSWORD = 'demo-letrimo-2026-local';
const ITERATIONS = 100_000;

const toHex = (bytes) =>
  [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS },
    key,
    256,
  );
  return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${toHex(bits)}`;
}

const proxy = await getPlatformProxy({
  configPath: 'wrangler.toml',
  persist: process.env.CUE_PERSIST_TO ? { path: process.env.CUE_PERSIST_TO } : true,
});

try {
  const db = proxy.env.DB;
  const existing = await db.prepare('SELECT id FROM users WHERE email = ?').bind(EMAIL).first();
  if (existing) {
    process.stdout.write(
      `Conta de demonstração já existe no banco local.\n  e-mail: ${EMAIL}\n  senha:  ${PASSWORD}\n`,
    );
  } else {
    const now = Date.now();
    const wsId = crypto.randomUUID();
    const userId = crypto.randomUUID();
    const srcId = crypto.randomUUID();
    const artId = crypto.randomUUID();
    const scrId = crypto.randomUUID();
    const passwordHash = await hashPassword(PASSWORD);

    await db.batch([
      db
        .prepare(
          'INSERT INTO workspaces (id, name, tone, plan, access_until, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .bind(wsId, 'Redação Demonstração', 'neutro', 'teste', now + 14 * 86_400_000, now),
      db
        .prepare(
          'INSERT INTO users (id, workspace_id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .bind(userId, wsId, EMAIL, 'Marina Duarte (Demo)', passwordHash, now),
      db
        .prepare(
          'INSERT INTO sources (id, workspace_id, name, url, every_minutes, active, last_fetch_at, last_ok, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          srcId,
          wsId,
          'Gazeta do Vale — Cidades (Demo)',
          'https://gazeta-demo.example/rss/cidades.xml',
          60,
          1,
          now,
          1,
          now,
        ),
      db
        .prepare(
          'INSERT INTO articles (id, workspace_id, source_id, source_name, guid, title, link, body, published_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          artId,
          wsId,
          srcId,
          'Gazeta do Vale — Cidades (Demo)',
          'demo-ciclovia-1',
          'Prefeitura de Vale Verde anuncia ciclovia de 12 km até a rodoviária',
          'https://gazeta-demo.example/materia/ciclovia',
          'A Prefeitura de Vale Verde anunciou nesta terça-feira a construção de uma ciclovia de 12 quilômetros ligando o centro à rodoviária. A obra deve começar em março e custar R$ 18 milhões, segundo a administração municipal. A prefeitura não divulgou quando a obra deve ser concluída.',
          now - 3_600_000,
          now,
        ),
      db
        .prepare(
          'INSERT INTO scripts (id, article_id, workspace_id, status, summary, sentences, gaps, hashtags, model, prompt_version, tone, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          scrId,
          artId,
          wsId,
          'revisao',
          'Prefeitura de Vale Verde anunciou ciclovia de 12 km com início em março e custo estimado de R$ 18 milhões.',
          JSON.stringify([
            'Vale Verde vai ganhar uma ciclovia de 12 quilômetros ligando o centro à rodoviária.',
            'Segundo a administração municipal, a obra começa em março com investimento de R$ 18 milhões.',
            'A secretaria de Mobilidade informou que o trajeto terá faixa separada do trânsito em toda a extensão.',
            'A prefeitura ainda [[não divulgou o prazo de conclusão]] da obra.',
            'Fonte: Gazeta do Vale — Cidades (Demo).',
          ]),
          JSON.stringify(['Prazo de conclusão da obra não informado na matéria original.']),
          '#ValeVerde #Mobilidade #Cidades',
          'demo/seed',
          'v1',
          'neutro',
          now,
          now,
        ),
    ]);
    process.stdout.write(
      `Conta de demonstração criada no D1 local.\n  e-mail: ${EMAIL}\n  senha:  ${PASSWORD}\n`,
    );
  }
} finally {
  await proxy.dispose();
}
