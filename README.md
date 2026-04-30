# MyBrain

A personal context wiki compiled from what ChatGPT, Claude, and Gemini remember about you, with per-claim provenance and a token-gated agent-readable share URL.

Status: scaffold. v1 in active build. See `idea.md` for the original spec and `~/.gstack/projects/mybrain/` for the design and engineering review docs.

## What it does

1. You sign up. Dashboard shows three cards: ChatGPT, Claude, Gemini.
2. Click "Copy extraction prompt." Paste it into a fresh chat with each provider. Each one dumps everything it remembers about you.
3. Paste each dump back into the corresponding card. Click "Compile wiki."
4. MyBrain calls Claude server-side to synthesize the dumps into a Wikipedia-style personal wiki. Articles carry provenance (`sources: [chatgpt, claude]`). Contradictions between providers are surfaced explicitly. A `_diff.md` page shows what each provider uniquely knew.
5. You browse the wiki at `/wiki`. You correct mistakes via `/wiki/_corrections` (corrections override LLM claims at render time).
6. You generate a time-limited share URL like `https://mybrain.app/share/{token}`. Paste the preamble (one click) into any new ChatGPT, Claude, or Gemini chat. The LLM fetches your wiki and grounds its answers in your context.

## Architecture

- Next.js 15 (App Router) + TypeScript + Tailwind + shadcn/ui
- Postgres + Drizzle ORM
- Auth.js for email/password
- Anthropic SDK for synthesis (Claude Sonnet 4.6 default, swappable via `synthesize()` interface)
- AES-GCM at rest with argon2id-derived per-user keys; share endpoints decrypt a separate snapshot keyed by the share token via HKDF
- Vercel deploy or `docker compose up` for self-host

See the design doc for the data model, encryption layout, compile pipeline, and the test plan.

## Privacy model (read this honestly)

**This is not zero-knowledge.** Articles, raw dumps, and corrections are AES-GCM encrypted at rest. The encryption key is derived from your password via argon2id when you log in and held only in server memory for the request. The server cannot read your wiki without your password.

**Share tokens change the threat model.** When you generate a share URL, the server creates a snapshot of your rendered wiki encrypted under a key derived from the share token itself. Because the token is in the URL the server has it on every share request, so the server can decrypt the snapshot whenever it serves a share endpoint. The snapshot is dropped (CASCADE) when the token expires or is revoked. While a share token is active, the server holds the means to decrypt that wiki's snapshot.

**What you can rely on:**
- Your password is the only key for the live articles and dumps. Forget your password, lose access permanently. We mean it; there is no recovery path.
- Article titles, slugs, source tags, and the wikilink graph are stored in plaintext for indexing.
- v1 search is title-only ILIKE. Full-content search is v2 (it requires either dropping encryption or using searchable encryption schemes; both are out of v1 scope).

**What you cannot rely on:**
- An operator with DB + server access can decrypt any wiki that has an active share token.
- The hosted instance is not zero-knowledge. If that matters to you, self-host (`docker compose up`) and the threat model collapses to "you trust your own machine."

## Self-host

```bash
git clone https://github.com/mannas/mybrain.git
cd mybrain
cp .env.example .env  # set ANTHROPIC_API_KEY and DATABASE_URL
docker compose up
```

App at `http://localhost:3000`. Postgres at `localhost:5432`.

## Development

```bash
bun install
bun run dev        # start Next.js on :3000
bun run db:push    # apply Drizzle schema to local Postgres
bun run evals      # run synthesis-prompt evals against local fixtures
```

## License

MIT.

## Status / not-yet-shipped

See the design doc's "NOT in scope" section. Highlights:

- Per-user BYO API keys (schema scaffolded, UI in v2)
- Incremental dump merging (v1 = destructive replace on re-paste)
- Per-page share-token scope (v1 = whole-wiki)
- Full-content search (v1 = title-only)
- OAuth providers (v1 = email + password only)
- Mobile UI (desktop-first)
