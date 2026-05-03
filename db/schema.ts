import {
  pgTable,
  uuid,
  text,
  timestamp,
  jsonb,
  customType,
  integer,
  uniqueIndex,
  index,
  primaryKey,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

const bytea = customType<{ data: Buffer; default: false }>({
  dataType() {
    return 'bytea';
  },
});

// Schema notes
//
// Two encryption key paths:
//   1. user-key path: argon2id(password) -> AES-GCM. Used for `articles.content_encrypted`,
//      `raw_dumps.raw_text_encrypted`, `corrections.content_encrypted`. Server cannot
//      decrypt without the user's password.
//   2. share-token path: HKDF(share_token) -> AES-GCM. Used for `share_snapshots.*_encrypted`.
//      Server can decrypt whenever the token is presented in the URL. Snapshot rows are
//      CASCADE-dropped when the parent token expires or is revoked.
//
// Plaintext columns: `articles.title`, `articles.slug`, `articles.sources`, `article_links.*`.
// Required for indexing, search, and backlinks without per-request decrypt-everything.

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  encryptionSalt: bytea('encryption_salt').notNull(),
  apiKeyEncrypted: bytea('api_key_encrypted'), // BYO key, scaffolded for v2
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const wikis = pgTable('wikis', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull().default('My Wiki'),
  lastCompiledAt: timestamp('last_compiled_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const articles = pgTable(
  'articles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    wikiId: uuid('wiki_id').notNull().references(() => wikis.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    type: text('type').notNull(), // person | project | place | company | concept | philosophy | situation | pattern
    contentEncrypted: bytea('content_encrypted').notNull(),
    sources: jsonb('sources').notNull().$type<('chatgpt' | 'claude' | 'gemini')[]>(),
    contradictions: jsonb('contradictions').$type<{ claim: string; sources: string[] }[]>(),
    lastUpdated: timestamp('last_updated', { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    slugUnique: uniqueIndex('articles_wiki_slug_uq').on(t.wikiId, t.slug),
    titleIdx: index('articles_title_idx').on(t.wikiId, t.title), // ILIKE search
  }),
);

export const articleLinks = pgTable(
  'article_links',
  {
    fromArticleId: uuid('from_article_id').notNull().references(() => articles.id, { onDelete: 'cascade' }),
    toArticleId: uuid('to_article_id').notNull().references(() => articles.id, { onDelete: 'cascade' }),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.fromArticleId, t.toArticleId] }),
    toIdx: index('article_links_to_idx').on(t.toArticleId), // backlinks lookup
  }),
);

export const rawDumps = pgTable(
  'raw_dumps',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    wikiId: uuid('wiki_id').notNull().references(() => wikis.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull(), // chatgpt | claude | gemini
    rawTextEncrypted: bytea('raw_text_encrypted').notNull(),
    ingestedAt: timestamp('ingested_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    providerUnique: uniqueIndex('raw_dumps_wiki_provider_uq').on(t.wikiId, t.provider), // one dump per provider per wiki
  }),
);

export const shareTokens = pgTable('share_tokens', {
  id: uuid('id').defaultRandom().primaryKey(),
  wikiId: uuid('wiki_id').notNull().references(() => wikis.id, { onDelete: 'cascade' }),
  token: text('token').notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  scope: jsonb('scope').notNull().default({ all: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// Share snapshot: pre-rendered + encrypted under a key derived from the share token via HKDF.
// Allows agent (anonymous) endpoints to decrypt without the user's password, while keeping
// the "no active share token = no server-decryptable data" property intact for non-shared wikis.
export const shareSnapshots = pgTable('share_snapshots', {
  id: uuid('id').defaultRandom().primaryKey(),
  shareTokenId: uuid('share_token_id').notNull().references(() => shareTokens.id, { onDelete: 'cascade' }),
  snapshotEncrypted: bytea('snapshot_encrypted').notNull(), // rendered HTML wiki
  diffMdEncrypted: bytea('diff_md_encrypted').notNull(),
  llmsTxtEncrypted: bytea('llms_txt_encrypted').notNull(),
  llmsFullTxtEncrypted: bytea('llms_full_txt_encrypted').notNull(),
  generatedAt: timestamp('generated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const corrections = pgTable('corrections', {
  id: uuid('id').defaultRandom().primaryKey(),
  wikiId: uuid('wiki_id').notNull().references(() => wikis.id, { onDelete: 'cascade' }).unique(),
  contentEncrypted: bytea('content_encrypted').notNull(),
  lastUpdated: timestamp('last_updated', { withTimezone: true }).defaultNow().notNull(),
});

// Per-token request log for abuse alerting (>500 req/hr threshold per .env)
export const shareRequestLog = pgTable(
  'share_request_log',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    shareTokenId: uuid('share_token_id').notNull().references(() => shareTokens.id, { onDelete: 'cascade' }),
    requestedAt: timestamp('requested_at', { withTimezone: true }).defaultNow().notNull(),
    ip: text('ip'),
    pathSegment: text('path_segment'), // 'llms.txt' | 'llms-full.txt' | 'article-slug' etc.
  },
  (t) => ({
    tokenTimeIdx: index('share_request_log_token_time_idx').on(t.shareTokenId, t.requestedAt),
  }),
);

// Compile-time quota tracking
export const compileLog = pgTable(
  'compile_log',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    wikiId: uuid('wiki_id').notNull().references(() => wikis.id, { onDelete: 'cascade' }),
    status: text('status').notNull(), // 'pending' | 'succeeded' | 'failed'
    error: text('error'),
    inputTokens: integer('input_tokens'),
    outputTokens: integer('output_tokens'),
    startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (t) => ({
    userTimeIdx: index('compile_log_user_time_idx').on(t.userId, t.startedAt),
  }),
);

// Relations

export const usersRelations = relations(users, ({ many }) => ({
  wikis: many(wikis),
}));

export const wikisRelations = relations(wikis, ({ one, many }) => ({
  user: one(users, { fields: [wikis.userId], references: [users.id] }),
  articles: many(articles),
  rawDumps: many(rawDumps),
  shareTokens: many(shareTokens),
  corrections: one(corrections, { fields: [wikis.id], references: [corrections.wikiId] }),
}));

export const articlesRelations = relations(articles, ({ one, many }) => ({
  wiki: one(wikis, { fields: [articles.wikiId], references: [wikis.id] }),
  outboundLinks: many(articleLinks, { relationName: 'from' }),
  inboundLinks: many(articleLinks, { relationName: 'to' }),
}));

export const articleLinksRelations = relations(articleLinks, ({ one }) => ({
  from: one(articles, {
    fields: [articleLinks.fromArticleId],
    references: [articles.id],
    relationName: 'from',
  }),
  to: one(articles, {
    fields: [articleLinks.toArticleId],
    references: [articles.id],
    relationName: 'to',
  }),
}));

export const shareTokensRelations = relations(shareTokens, ({ one, many }) => ({
  wiki: one(wikis, { fields: [shareTokens.wikiId], references: [wikis.id] }),
  snapshot: one(shareSnapshots, { fields: [shareTokens.id], references: [shareSnapshots.shareTokenId] }),
  requestLog: many(shareRequestLog),
}));
