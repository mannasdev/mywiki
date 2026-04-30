# Build Prompt: MyBrain

You are building **MyBrain** (working name — alternatives: Brain, Wikipediame, anything cleaner you can come up with), an open-source web app that solves one specific problem: **context fragmentation across LLM providers**.

Today, ChatGPT, Claude, and Gemini each accumulate separate, incomplete, sometimes contradictory pictures of a user through their respective memory features. There is no portable, agent-readable, user-owned representation of "who you are" that any LLM can read on demand.

MyBrain solves this by compiling LLM-extracted personal context into a Farzapedia-style personal wiki — a graph of interlinked markdown articles — hosted as a multi-user web app. The wiki is accessible to the user via a browsable Wikipedia-like UI, and to any LLM via a token-gated, agent-optimized URL the user can drop into a fresh chat.

The end-state usage loop:

1. User signs up, generates an extraction prompt in MyBrain.
2. User pastes that prompt into ChatGPT, Claude, and Gemini. Each LLM dumps everything it knows about them.
3. User pastes the three dumps back into MyBrain.
4. MyBrain calls an LLM under the hood to synthesize the dumps into a personal wiki — interlinked markdown articles with provenance.
5. User browses, searches, and edits the wiki via the web UI.
6. When the user starts any new LLM chat, they paste a one-line preamble like "Read my context: https://mybrain.app/share/{token} — fetch the index and follow links as needed." The LLM uses its web-fetch tool to navigate the wiki and load relevant context.

---

## Read this before coding

The compilation logic in MyBrain is closely modeled on Farza's open-sourced personal wiki skill. Before writing any code, read it: https://gist.github.com/farzaa/c35ac0cfbeb957788650e36aabea836d

It defines the article writing standards, directory taxonomy, anti-cramming/anti-thinning principles, wikilink structure, and absorption loop. MyBrain's synthesis prompt should adapt his patterns. Do not reinvent these — use what works.

The key behavioral references for the wiki itself:

- **Tone**: flat, factual, encyclopedic. Wikipedia voice. No editorializing, no peacock words, no em dashes.
- **Structure**: articles organized by theme, not chronology. Concept articles (patterns, philosophies, tensions) are the most valuable kind.
- **Linking**: `[[wikilink]]` syntax between articles. `_index.md` as the master catalog. `_backlinks.json` as the reverse index.
- **The Golden Rule**: this is not Wikipedia about the topic. It is about the topic's role in the subject's life.

For agent-readability, follow the llms.txt convention: https://llmstxt.org. Serve a `/llms.txt` at the wiki root that catalogs all articles with one-line descriptions and links to `.md` versions of each page. Optionally also serve `/llms-full.txt` (the entire wiki concatenated into one markdown file) for LLMs that prefer one-shot ingestion over crawling.

---

## What makes MyBrain different from Farzapedia

Farzapedia ingests one source (the user's own writing) and runs as a local Claude Code skill. MyBrain is different in four important ways. These differences are not optional polish — they define the product.

### 1. Source = LLM chat memories, not personal writing

MyBrain compiles "what AIs collectively know about you," not "what you wrote about yourself." This is secondhand context, sometimes wrong, sometimes contradictory between providers. The product must take this seriously: every claim in the wiki carries provenance.

### 2. Multi-source provenance per claim

Every article has a `sources:` field in its frontmatter listing which LLMs supplied the underlying claims (e.g. `sources: [chatgpt, claude]`). When the synthesis LLM creates an article, it must track which dump each claim came from. When two providers contradict each other, the article notes the contradiction explicitly rather than picking a winner. This is the single biggest reason MyBrain is different from Farzapedia — lean into it.

### 3. A `_diff.md` page

Auto-generated. Shows what each LLM uniquely knew vs. what they agreed on. Three sections: "Only ChatGPT knew", "Only Claude knew", "Only Gemini knew", plus a "Contradictions" section. Useful for the user (audit what each AI got wrong) and a strong demo artifact.

### 4. Corrections layer

A `_corrections.md` page the user hand-edits. It sits above the LLM-generated articles. When the wiki is rebuilt or queried, corrections are read first and override conflicting LLM-generated claims. This is how the user escapes "garbage from one LLM becomes gospel forever." Persists across rebuilds.

### 5. Web app, multi-user, with token-gated agent-readable share URLs

Farzapedia lives on Farza's filesystem. MyBrain is a deployed Next.js + Postgres app where multiple users sign up, store their wikis encrypted-at-rest, and generate time-limited share tokens that produce a URL serving the wiki as raw markdown to LLM web-fetch tools. The same wiki is browsable in the web UI as a Wikipedia-style site (article pages, search, sidebar nav, backlinks panel).

---

## Architecture

### Stack

- **Frontend**: Next.js (App Router), TypeScript, Tailwind. shadcn/ui for components.
- **Database**: Postgres (use Drizzle or Prisma — pick one and stick with it).
- **Auth**: simple email + password to start. Add OAuth later if needed. Use a well-trodden library (NextAuth/Auth.js or Lucia).
- **Storage**: wiki content lives in Postgres as rows (one row per article). No filesystem dependency. Markdown is the canonical format stored in a `content` column.
- **Synthesis LLM**: OpenAI or Anthropic API. v1 is hardcoded with the operator's API key (an env var, `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`), but architect it so per-user BYO-key is a clean future addition (a `user.api_key_encrypted` column scaffolded but unused in v1).
- **Encryption at rest**: wiki content encrypted with a key derived from the user's password (PBKDF2 or scrypt) so the operator cannot read user wikis from the database directly. Note clearly: this is "encrypted at rest from casual operator inspection," not zero-knowledge — when the user accesses the wiki, the server decrypts in memory. This is a pragmatic privacy stance, not a cryptographic guarantee. Document this honestly in the README.
- **Deployment**: Vercel + a managed Postgres (Neon, Supabase, or Railway). Self-hostable via Docker Compose for the OSS angle.

### Data model

Rough sketch — refine as needed:

```
users
  id, email, password_hash, created_at, encryption_salt

wikis
  id, user_id, name, created_at, last_compiled_at

articles
  id, wiki_id, slug, title, type, content_encrypted,
  sources (jsonb: ['chatgpt', 'claude']), created_at, last_updated

article_links  (reverse index for backlinks)
  from_article_id, to_article_id

raw_dumps  (the original pastes, kept for re-synthesis)
  id, wiki_id, provider (chatgpt|claude|gemini),
  raw_text_encrypted, ingested_at

share_tokens
  id, wiki_id, token, expires_at, created_at, scope (jsonb — for future per-page scoping; v1 just 'all')

corrections
  id, wiki_id, content_encrypted, last_updated
```

### Key flows

**Onboarding / first compile:**

1. User signs up, lands on dashboard.
2. Dashboard shows three big cards: ChatGPT, Claude, Gemini. Each card has (a) a "Copy extraction prompt" button, (b) a textarea to paste the dump back. Status indicator shows which providers have dumps loaded.
3. Once at least one provider has a dump (let user proceed even with one — the wiki gets richer with more), user clicks "Compile wiki."
4. Server fires the synthesis LLM call. This may take minutes — show a progress indicator. Stream status if possible.
5. On completion, user is redirected to their wiki home page (browsable UI rendering of `_index.md`).

**Browsing UI:**

- Left sidebar: list of articles grouped by directory (`people/`, `projects/`, `philosophies/`, etc.).
- Main pane: rendered markdown of current article. `[[wikilinks]]` are real clickable links.
- Right sidebar: backlinks (which articles link here), `sources:` tags rendered as small badges.
- Top bar: full-text search across all articles (use Postgres full-text search; fancy semantic search is v2).
- Edit button on every article: opens a markdown editor. Edits are saved as user overrides — flagged in the article so a future re-synthesis won't clobber them. The corrections layer is a separate page accessible from the sidebar.

**Sharing flow:**

1. User clicks "Generate share link" on dashboard.
2. Picks expiry (1 hour / 24 hours / 7 days / custom).
3. Server generates random token, stores in `share_tokens` table, returns URL: `https://mybrain.app/share/{token}` (the token doubles as the auth — anyone with the URL during its lifetime can read).
4. Dashboard shows the URL with a copy button and a one-click "Copy preamble for LLMs" that copies a ready-to-paste block like:

   ```
   Before answering, please read my personal context wiki:
   https://mybrain.app/share/{token}/llms.txt
   Use web_fetch to read the index, then follow links to articles relevant to my question.
   The wiki uses [[wikilink]] syntax — resolve them as relative URLs.
   ```

**Share endpoint behavior:**

- `GET /share/{token}` — returns rendered HTML wiki (Wikipedia-style, browsable in a browser).
- `GET /share/{token}/llms.txt` — returns the llms.txt manifest as plain text/markdown (one-shot agent-friendly catalog).
- `GET /share/{token}/llms-full.txt` — returns the entire wiki concatenated as raw markdown.
- `GET /share/{token}/{slug}.md` — returns one article as raw markdown.

All share endpoints check token validity and expiry. All return 410 Gone after expiry. No login required for share endpoints — the token *is* the auth. Set `Cache-Control: private, no-store` and `X-Robots-Tag: noindex`.

---

## The two prompts you must design carefully

These two prompts determine the entire quality of the product. Spend real time on them.

### Extraction prompt (user pastes into ChatGPT / Claude / Gemini)

The user copies this from MyBrain and pastes it into a fresh chat with each provider. Goal: extract a complete, structured, neutral dump of everything that provider knows about the user, in a form MyBrain can synthesize cleanly.

Design constraints:

- One prompt that works across all three providers (don't ship three different prompts in v1 — too much surface area).
- Should ask the LLM to list named entities (people, projects, places, companies, books, films), beliefs/philosophies, ongoing situations, recent decisions, recurring patterns, and contradictions/uncertainties.
- Should explicitly request structured markdown output with H2 sections per category, so MyBrain's parser doesn't have to guess.
- Should ask the LLM to flag uncertainty: "If you're not sure, mark the claim with `[unsure]`."
- Should explicitly request the LLM to dump *everything*, not summarize — the user wants raw breadth, not a polished bio.
- Reasonable length cap so the dump fits in MyBrain's synthesis context window.

Iterate on this prompt by testing it across all three providers and reading the dumps. The shape of the output will tell you what to refine.

### Synthesis prompt (MyBrain calls server-side)

This is the main LLM call. Input: the three dumps + the existing wiki state (empty on first compile). Output: a set of article files with frontmatter, written in Farzapedia voice, with provenance tags and wikilinks.

Adapt Farza's skill prompt heavily. Key additions specific to MyBrain:

- Every claim must be tagged with the source provider(s) it came from.
- When two providers contradict, the article must say so (e.g. "ChatGPT records the user as living in Mumbai; Claude and Gemini record Chandigarh") rather than picking one.
- Generate `_diff.md` after main articles are written, summarizing per-provider unique knowledge and contradictions.
- The corrections file (if it exists from a prior session) is read first; corrections override conflicting LLM-generated claims.

Consider doing the synthesis in two passes: pass 1 produces a flat list of candidate articles + their content; pass 2 adds wikilinks by re-reading the index. This mirrors Farza's absorb-then-cleanup pattern.

If a single LLM call can't fit all three dumps + instructions, chunk by category (people first, then projects, then concepts, etc.) and merge.

---

## v1 scope (ship this, nothing more)

Must-have:

- Email/password auth, multi-user.
- Three-provider dump intake + extraction prompt generator.
- Server-side synthesis using operator API key (env var).
- Encrypted-at-rest article storage.
- Browsable Wikipedia-style web UI with full-text search.
- Per-claim provenance tags rendered as badges.
- Auto-generated `_diff.md`.
- User-editable `_corrections.md`.
- Time-limited share tokens with `/share/{token}/...` endpoints serving HTML, llms.txt, llms-full.txt, and individual `.md` files.
- "Copy preamble for LLMs" UX.
- Self-hostable via Docker Compose. README explains the privacy model honestly.

Explicitly out of scope for v1 (note them in the README as planned):

- Per-user BYO API keys (scaffold the column, don't build the UI).
- Incremental updates / merging new dumps into existing wikis (v1 is regenerate-from-scratch).
- Per-page scope on share tokens (v1 share = whole wiki).
- Semantic search (v1 = Postgres full-text only).
- OAuth providers.
- Mobile-optimized UI (desktop-first).
- Direct LLM API integrations (v1 is paste-based; no provider OAuth).
- Image / attachment ingestion.

---

## Visual design direction

The browsable UI should feel like Wikipedia but cleaner — think Notion meets Wikipedia meets a developer doc site. Serif body type for article reading. Monospace for frontmatter and metadata. Plenty of whitespace. Backlinks panel on the right, persistent. Sidebar nav grouped by directory. No flashy animations. The product is a *reference tool* — visual restraint signals seriousness.

The dashboard (pre-compile, where the user pastes dumps) can be more product-y: gradient backgrounds, big provider cards, progress indicators. But once you're in the wiki, it goes quiet.

---

## Open questions for the implementer to resolve

These are decisions I'm leaving to you because they depend on tradeoffs you'll see clearly during implementation:

1. **Synthesis LLM choice**: GPT-4-class or Claude-class? Recommend Claude for long-context synthesis and writing quality; GPT for cost. Pick one for v1, abstract the call so swapping is trivial.
2. **Markdown rendering library**: react-markdown + remark plugins is the obvious default. You'll need a custom remark plugin for `[[wikilinks]]`.
3. **Encryption key derivation**: PBKDF2 vs. scrypt vs. argon2id. Pick the one your auth library plays nicest with.
4. **Postgres full-text search vs. SQLite FTS5 for self-hosters**: probably support both via a search abstraction, but v1 can be Postgres-only.
5. **Whether the wiki is one big graph or per-user namespaced wikis**: v1 = one wiki per user. Multi-wiki-per-user is v2.

---

## Deliverable

A working Next.js + Postgres app meeting the v1 scope above. Open-source MIT license. README that honestly documents the privacy model, the architecture, and the path from "personal use with operator API key" to "real multi-user OSS with BYO keys."

Build it tight, ship it fast, dogfood it on yourself first.