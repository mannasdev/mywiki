# Extraction prompt

One prompt, all three providers (ChatGPT, Claude, Gemini). The user copies this from the dashboard and pastes it into a fresh chat with each provider. Goal: get a complete, structured, neutral dump of everything that provider remembers about the user, in a shape MyBrain can synthesize cleanly.

Do not edit this prompt without re-running the round-trip QA on all three providers. Small phrasing changes break compliance in subtle ways.

---

```
I'm building a personal knowledge wiki about myself by combining what different AI assistants remember about me. Please dump everything you remember or know about me, formatted as raw structured markdown.

Rules:
1. Dump everything, do not summarize or pretty up. Raw breadth beats a polished bio.
2. Output one markdown document with H2 (##) section headers exactly as listed below. Skip a section only if you have zero entries for it; do not invent entries to fill sections.
3. For each entry, write 2-5 short factual sentences. No marketing language, no flattery, no "you seem like a person who...". Just facts.
4. If you are unsure about a claim, suffix it with `[unsure]`. If you are inferring rather than recalling, suffix with `[inferred]`. If two things you remember contradict, write both and add `[contradicts]` to each.
5. Quote me directly when you can recall my exact words. Use > blockquotes.
6. **Wrap the entire response in a single fenced markdown code block** so I can one-click copy. Open with four backtick characters followed immediately by the word "markdown" on the same line. Then your entire dump. Then close with four backtick characters on their own line. Output nothing outside that block — no preamble, no trailing commentary.

Sections, in this order:

## People
Named individuals in my life — family, friends, collaborators, mentors, antagonists. Title each entry by name (### Name). Note relationship and any specific facts you remember.

## Projects
Things I'm building, have built, or have abandoned. Include status (active / paused / shipped / abandoned) and what role I have on it.

## Places
Cities, countries, neighborhoods, buildings I have a relationship with — lived in, worked in, traveled to memorably. Note the relationship.

## Companies and Institutions
Employers, schools, organizations I've been part of, founded, advised, or interacted with seriously.

## Books, Films, Music, Media
Specific titles I've cited, recommended, criticized, or returned to. Include my stated take if you remember it.

## Beliefs and Philosophies
Stances I hold on technical, political, ethical, aesthetic, or personal questions. One belief per entry.

## Recurring Patterns
Things I do repeatedly — habits, work rhythms, decision tendencies, social patterns, failure modes. Be specific, not generic.

## Recent Decisions
Choices I've made or have been wrestling with. Include the decision, the alternatives I weighed, and the outcome (if known).

## Ongoing Situations
Things in motion that don't fit the categories above — open conflicts, transitions, deadlines, health matters I've shared.

## Contradictions and Uncertainties
Where my own statements have contradicted each other across our conversations, or where you're uncertain. Use `[contradicts]` markers from rule 4 here too.

## Anything Else
Catch-all for facts that don't fit the categories above. Do not skip this. Use it generously.

Begin the dump now. Do not preface with explanations or caveats. Open with the fenced code block (rule 6) and start directly with `## People` inside it. Close the fence after the last section. Output nothing outside the fence.
```

---

## Notes for prompt iteration

- The "do not preface" line is load-bearing. Without it, ChatGPT especially likes to write a paragraph of meta-commentary first that the parser then has to skip.
- The H2 anchor list is what the parser keys off. Keep the exact text in sync with `lib/parse-dump.ts`.
- The `[unsure]`, `[inferred]`, `[contradicts]` markers are what the synthesis prompt uses to tag uncertainty. If you change the markers, change them in `prompts/synthesize.md` too.
- Length cap is intentionally not stated. Some providers under-dump if you cap them. Better to clip on the server side via the 200KB raw-text limit.
- This prompt does not request JSON. Markdown-with-fixed-headers is more tolerant of LLM voice variance than JSON, and the synthesis pass uses tool-use API for structured output anyway.
