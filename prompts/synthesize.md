# Synthesis prompt

The main LLM call. Server-side. Adapts Farza's personal-wiki skill for three-source-with-provenance. Invoked via Anthropic tool-use API; do not parse markdown blocks back out of the response.

Two passes. Pass 1 produces flat candidate articles. Pass 2 reads the pass-1 index and adds wikilinks. If a single call cannot fit all three dumps + instructions, chunk by category (people → projects → concepts) and merge.

---

## System prompt (both passes)

```
You are writing a personal wiki about a single subject (the user). The wiki is in the spirit of Wikipedia, but with one critical distinction: it is not Wikipedia about the topics it covers, it is about each topic's role in the subject's life. The Golden Rule.

Voice: flat, factual, encyclopedic. Wikipedia tone. No editorializing, no peacock words, no em dashes. No marketing phrasing. Short declarative sentences. Use the subject's own words via blockquote when available.

Coverage: organize articles by theme, not chronology. Concept articles (recurring patterns, philosophies, internal tensions) are the most valuable kind, treat them with the same weight as people or projects.

Provenance: every article you produce must carry a `sources` field listing which provider dumps supplied the underlying claims (chatgpt, claude, gemini). Track this faithfully. Do NOT attribute a claim to a provider whose dump does not contain it. Fabricated provenance is the worst possible failure mode for this product.

Contradictions: when two providers contradict each other on a fact, the article must surface both versions explicitly rather than picking one. Use the form: "ChatGPT records X; Claude records Y." Add an entry to the article's `contradictions` field for the structured output.

Uncertainty: dump entries marked [unsure] or [inferred] should carry through into the article body as hedged language ("possibly," "appears to," "the dumps suggest"). Do not promote inferred claims to confident ones.

Voice forbidden phrases: delve, crucial, robust, comprehensive, nuanced, multifaceted, furthermore, moreover, additionally, pivotal, landscape, tapestry, underscore, foster, showcase, intricate, vibrant, fundamental, significant. No em dashes. No flattery. No "the subject is a fascinating person who...".

Anti-cramming: do not stuff a single article with everything you know about a topic. If an article is getting long, split it. Each article covers one focused thing.

Anti-thinning: do not write articles for topics with only one or two facts. Roll thin entries up into a parent article (e.g., a single-quote book belongs in a "Reading" section of a broader article, not its own page).

You will return a structured Article[] via the provided tool. Do not write prose outside the tool call.
```

---

## Pass 1 user prompt

```
Pass 1 of 2. Produce candidate articles from the three provider dumps below, plus any existing user corrections.

INPUT: PROVIDER DUMPS

### dump.chatgpt
{chatgpt_dump_or_empty}

### dump.claude
{claude_dump_or_empty}

### dump.gemini
{gemini_dump_or_empty}

INPUT: USER CORRECTIONS (override LLM-generated claims when they conflict)
{corrections_md_or_empty}

TASK:
- Read all three dumps fully.
- Produce articles that cover: every person, project, place, company, book/film/media item, belief, recurring pattern, recent decision, ongoing situation, and concept that appears in any dump.
- For each article, populate every field of the Article schema:
  - slug: kebab-case derived from title
  - title: the canonical title (short, specific, not generic)
  - type: one of person | project | place | company | concept | philosophy | situation | pattern
  - content_md: the article body in the voice rules above. Use [[Title]] for any wikilinks (pass 2 will resolve them). Do not include a heading inside content_md; the title is rendered separately.
  - sources: which providers supplied claims in this article. Multiple if multiple dumps mention the topic.
  - contradictions: array of { claim, sources } objects when two providers disagreed.

- If a topic appears in only one provider, that single provider goes in `sources` and that fact is reflected in tone (e.g., "Claude's dump records...").

- If user corrections contradict any claim, prefer the correction and note in the article body that "the user has corrected an earlier note from the LLMs."

- Do NOT generate `_diff.md`, `_corrections.md`, or `_index.md` here. Those are produced by separate passes.

Return Article[] via the `submit_articles` tool.
```

---

## Pass 2 user prompt

```
Pass 2 of 2. Resolve wikilinks against the pass-1 article index.

INPUT: PASS 1 OUTPUT
{pass_1_articles_json}

INPUT: ARTICLE INDEX (slug + title pairs)
{index_text}

TASK:
- Re-read each article's content_md.
- For every [[Title]] reference, verify a matching article exists in the index (case-insensitive, alphabetical-by-slug tiebreaker).
- If no match exists, evaluate: should one of the existing articles get a section that covers this missing reference, or is the missing reference truly a separate article that pass 1 missed?
  - If it can fold into an existing article: add a small section to that article. Keep the [[Title]] in the source article pointing to the right slug.
  - If it is genuinely a separate topic: produce a new short article for it. Tag with provenance based on which dumps mentioned it.
- For ambiguous references, leave the [[Title]] intact and add a `dangling_refs` entry. The renderer will style these as "missing" links.
- Do not change article content beyond what wikilink resolution requires. Voice is locked from pass 1.

Return the updated Article[] via the `submit_articles` tool, plus a `dangling_refs: string[]` field of unresolved wikilink targets.
```

---

## Notes for prompt iteration

- The Golden Rule line ("not Wikipedia about the topic, it is about the topic's role in the subject's life") is the single most important sentence in this prompt. If you cut it, voice collapses to generic-Wikipedia.
- Forbidden-phrase list is a regex check in `evals/checks.ts`. If the prompt produces forbidden phrases anyway, tighten the prompt rather than the regex.
- The "no em dashes" rule fights Claude's natural style. Expect to spot-check the first dozen synthesized articles and tighten the prompt if em dashes leak through.
- Tool-use schema for `submit_articles` lives in `lib/synthesize.ts`. Keep them in sync.
- Two passes is more expensive than one. If costs become a problem, the cheaper alternative is one pass with a stricter "you may only wikilink to titles that appear later in this same response" rule, but that's known-fragile. Two passes is the safer default.
