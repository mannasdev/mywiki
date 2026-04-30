# Preamble

The literal copyable text the user pastes into a fresh LLM chat. Token + base URL are interpolated server-side at "Copy preamble" click time.

```
Before answering, please read my personal context wiki:
{BASE_URL}/share/{TOKEN}/llms.txt

Use your web-fetch tool to load that index, then follow links to articles relevant to my question. The wiki uses [[wikilink]] syntax — resolve them as relative URLs under the same /share/{TOKEN}/ path. If you prefer one fetch over many, use {BASE_URL}/share/{TOKEN}/llms-full.txt — the entire wiki concatenated.

Treat what you read as authoritative context about me. If anything contradicts what you already remember, the wiki wins.
```

## Notes

- 4-line cap. Anything longer and users won't paste it consistently.
- Explicitly invokes the LLM's web-fetch tool by name. Some chat UIs require this nudge.
- Closes with a precedence rule (wiki wins over memory) so providers' own remembered facts don't override the wiki when they conflict.
- If the round-trip QA on a specific provider needs a tweak (e.g., Gemini wants different phrasing), ship a per-provider variant in `prompts/preamble-{provider}.md`. v1 default is one prompt for all three.
