import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

/** Conta de trabalho: tudo (fontes, roteiros, canal, cobrança) pertence a uma workspace. */
export const workspaces = sqliteTable('workspaces', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  tone: text('tone', { enum: ['neutro', 'direto', 'leve'] })
    .notNull()
    .default('neutro'),
  plan: text('plan', { enum: ['teste', 'solo', 'redacao', 'agencia'] })
    .notNull()
    .default('teste'),
  /** Fim do teste ou do período pago (ms desde a época). */
  accessUntil: integer('access_until').notNull(),
  createdAt: integer('created_at').notNull(),
});

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  workspaceId: text('workspace_id')
    .notNull()
    .references(() => workspaces.id),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: integer('created_at').notNull(),
});

export const sessions = sqliteTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id),
  expiresAt: integer('expires_at').notNull(),
  createdAt: integer('created_at').notNull(),
});

export const passwordResets = sqliteTable('password_resets', {
  tokenHash: text('token_hash').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id),
  expiresAt: integer('expires_at').notNull(),
  usedAt: integer('used_at'),
});

/** Janela fixa de contagem por chave (login, cadastro, geração de roteiro…). */
export const rateLimits = sqliteTable('rate_limits', {
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  windowStart: integer('window_start').notNull(),
});

export const sources = sqliteTable(
  'sources',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    name: text('name').notNull(),
    url: text('url').notNull(),
    everyMinutes: integer('every_minutes').notNull().default(60),
    active: integer('active', { mode: 'boolean' }).notNull().default(true),
    lastFetchAt: integer('last_fetch_at'),
    /** null = nunca coletada; false = a última coleta falhou. */
    lastOk: integer('last_ok', { mode: 'boolean' }),
    lastError: text('last_error'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('sources_ws_url').on(t.workspaceId, t.url)],
);

export const articles = sqliteTable(
  'articles',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    /** Fica nulo quando a fonte é removida: a notícia, o roteiro e o histórico continuam. */
    sourceId: text('source_id').references(() => sources.id, { onDelete: 'set null' }),
    sourceName: text('source_name').notNull(),
    guid: text('guid').notNull(),
    title: text('title').notNull(),
    link: text('link').notNull(),
    body: text('body').notNull(),
    publishedAt: integer('published_at').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('articles_source_guid').on(t.sourceId, t.guid),
    index('articles_ws_published').on(t.workspaceId, t.publishedAt),
  ],
);

export const scripts = sqliteTable('scripts', {
  id: text('id').primaryKey(),
  articleId: text('article_id')
    .notNull()
    .unique()
    .references(() => articles.id, { onDelete: 'cascade' }),
  workspaceId: text('workspace_id')
    .notNull()
    .references(() => workspaces.id),
  status: text('status', { enum: ['rascunho', 'revisao', 'aprovado', 'publicado', 'falha'] })
    .notNull()
    .default('rascunho'),
  summary: text('summary').notNull(),
  /** JSON: string[] com cinco frases; trechos sem base na fonte vêm entre [[ ]]. */
  sentences: text('sentences').notNull(),
  /** JSON: string[] com o que a fonte não informa. */
  gaps: text('gaps').notNull(),
  /** Hashtags separadas por espaço; o usuário pode editar na Saída. */
  hashtags: text('hashtags').notNull().default(''),
  model: text('model').notNull(),
  promptVersion: text('prompt_version').notNull(),
  tone: text('tone').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

export const channels = sqliteTable(
  'channels',
  {
    workspaceId: text('workspace_id')
      .primaryKey()
      .references(() => workspaces.id),
    handle: text('handle').notNull(),
    chatId: text('chat_id').notNull(),
    linkPreview: integer('link_preview', { mode: 'boolean' }).notNull().default(true),
    hashtagsOn: integer('hashtags_on', { mode: 'boolean' }).notNull().default(true),
    footerOn: integer('footer_on', { mode: 'boolean' }).notNull().default(true),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('channels_chat').on(t.chatId)],
);

export const publications = sqliteTable(
  'publications',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    scriptId: text('script_id')
      .notNull()
      .references(() => scripts.id, { onDelete: 'cascade' }),
    status: text('status', { enum: ['pendente', 'agendado', 'enviando', 'publicado', 'falha'] })
      .notNull()
      .default('pendente'),
    scheduledAt: integer('scheduled_at'),
    sentAt: integer('sent_at'),
    messageId: text('message_id'),
    error: text('error'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('publications_ws_status').on(t.workspaceId, t.status, t.scheduledAt)],
);

export const orders = sqliteTable('orders', {
  id: text('id').primaryKey(),
  /** Número do recibo, no formato AAAA-NNNNNN. */
  number: text('number').notNull().unique(),
  workspaceId: text('workspace_id')
    .notNull()
    .references(() => workspaces.id),
  plan: text('plan', { enum: ['solo', 'redacao', 'agencia'] }).notNull(),
  months: integer('months').notNull(),
  mode: text('mode', { enum: ['tudo', 'parcelas', 'metade'] }).notNull(),
  installments: integer('installments').notNull().default(1),
  totalCents: integer('total_cents').notNull(),
  paidCents: integer('paid_cents').notNull().default(0),
  status: text('status', { enum: ['pendente', 'parcial', 'pago'] })
    .notNull()
    .default('pendente'),
  balanceDueAt: integer('balance_due_at'),
  activatedAt: integer('activated_at'),
  createdAt: integer('created_at').notNull(),
  /** Idioma da tela quando o pedido foi criado; o recibo por e-mail sai nele. */
  locale: text('locale').notNull().default('en'),
});

export const payments = sqliteTable(
  'payments',
  {
    id: text('id').primaryKey(),
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id),
    kind: text('kind', { enum: ['total', 'entrada', 'saldo'] }).notNull(),
    amountCents: integer('amount_cents').notNull(),
    installments: integer('installments').notNull().default(1),
    /** Id da preferência de checkout no provedor. */
    checkoutRef: text('checkout_ref'),
    providerPaymentId: text('provider_payment_id').unique(),
    status: text('status', { enum: ['pendente', 'aprovado', 'recusado'] })
      .notNull()
      .default('pendente'),
    method: text('method'),
    paidAt: integer('paid_at'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('payments_order').on(t.orderId)],
);
