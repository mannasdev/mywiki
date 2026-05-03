import OpenAI from 'openai';
import { z } from 'zod';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Synthesize the user's wiki from raw memory dumps.
//
// Two passes. Pass 1 produces flat candidate articles. Pass 2 reads the pass-1
// index and adds wikilinks. Uses OpenAI structured outputs (JSON schema with
// strict mode) so we never have to parse markdown out of free-form responses.

export const ArticleType = z.enum([
  'person',
  'project',
  'place',
  'company',
  'concept',
  'philosophy',
  'situation',
  'pattern',
]);

export const Provider = z.enum(['chatgpt', 'claude', 'gemini']);

export const ArticleSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'kebab-case lowercase'),
  title: z.string().min(1),
  type: ArticleType,
  content_md: z.string().min(1),
  sources: z.array(Provider).min(1),
  contradictions: z
    .array(
      z.object({
        claim: z.string(),
        sources: z.array(Provider),
      }),
    )
    .nullable()
    .optional(),
});

export type Article = z.infer<typeof ArticleSchema>;
export type Pass1Output = { articles: Article[] };
export type Pass2Output = { articles: Article[]; dangling_refs: string[] };

export type SynthesizeArgs = {
  dumps: { provider: z.infer<typeof Provider>; raw: string }[];
  corrections_md: string;
  pass: 1 | 2;
  prior_index?: { slug: string; title: string }[];
  prior_articles?: Article[];
};

const MODEL = process.env.OPENAI_MODEL ?? 'gpt-4.1';

const PROMPT_FILE = readFileSync(resolve(process.cwd(), 'prompts/synthesize.md'), 'utf-8');
const SYSTEM_PROMPT =
  PROMPT_FILE.split('## System prompt (both passes)')[1]
    ?.split('---')[0]
    ?.replace(/^```|```$/g, '')
    ?.trim() ?? '';
const PASS_1_TEMPLATE =
  PROMPT_FILE.split('## Pass 1 user prompt')[1]
    ?.split('---')[0]
    ?.replace(/^```|```$/g, '')
    ?.trim() ?? '';
const PASS_2_TEMPLATE =
  PROMPT_FILE.split('## Pass 2 user prompt')[1]
    ?.split('---')[0]
    ?.replace(/^```|```$/g, '')
    ?.trim() ?? '';

const ARTICLE_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    slug: { type: 'string' },
    title: { type: 'string' },
    type: {
      type: 'string',
      enum: ['person', 'project', 'place', 'company', 'concept', 'philosophy', 'situation', 'pattern'],
    },
    content_md: { type: 'string' },
    sources: {
      type: 'array',
      items: { type: 'string', enum: ['chatgpt', 'claude', 'gemini'] },
    },
    contradictions: {
      type: ['array', 'null'],
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          claim: { type: 'string' },
          sources: {
            type: 'array',
            items: { type: 'string', enum: ['chatgpt', 'claude', 'gemini'] },
          },
        },
        required: ['claim', 'sources'],
      },
    },
  },
  required: ['slug', 'title', 'type', 'content_md', 'sources', 'contradictions'],
} as const;

const PASS_1_SCHEMA = {
  name: 'submit_articles',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      articles: { type: 'array', items: ARTICLE_JSON_SCHEMA },
    },
    required: ['articles'],
  },
} as const;

const PASS_2_SCHEMA = {
  name: 'submit_articles',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      articles: { type: 'array', items: ARTICLE_JSON_SCHEMA },
      dangling_refs: { type: 'array', items: { type: 'string' } },
    },
    required: ['articles', 'dangling_refs'],
  },
} as const;

export async function synthesize(args: SynthesizeArgs): Promise<Pass1Output | Pass2Output> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not set');
  }
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const dumpByProvider = Object.fromEntries(args.dumps.map((d) => [d.provider, d.raw]));
  const userPrompt =
    args.pass === 1
      ? PASS_1_TEMPLATE.replace('{chatgpt_dump_or_empty}', dumpByProvider.chatgpt ?? '_(no dump)_')
          .replace('{claude_dump_or_empty}', dumpByProvider.claude ?? '_(no dump)_')
          .replace('{gemini_dump_or_empty}', dumpByProvider.gemini ?? '_(no dump)_')
          .replace('{corrections_md_or_empty}', args.corrections_md || '_(no corrections)_')
      : PASS_2_TEMPLATE.replace('{pass_1_articles_json}', JSON.stringify(args.prior_articles ?? []))
          .replace(
            '{index_text}',
            (args.prior_index ?? []).map((i) => `- [[${i.title}]] -> ${i.slug}`).join('\n'),
          );

  const schema = args.pass === 1 ? PASS_1_SCHEMA : PASS_2_SCHEMA;

  const resp = await client.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_schema', json_schema: schema },
  });

  const content = resp.choices[0]?.message?.content;
  if (!content) throw new Error('synthesize: empty response from model');

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(content);
  } catch (err) {
    throw new Error(`synthesize: model returned non-JSON (${(err as Error).message})`);
  }

  const obj = parsedJson as Record<string, unknown>;

  if (args.pass === 1) {
    const articles = z.array(ArticleSchema).parse(obj.articles);
    return { articles };
  }

  const articles = z.array(ArticleSchema).parse(obj.articles);
  const dangling_refs = z.array(z.string()).parse(obj.dangling_refs ?? []);
  return { articles, dangling_refs };
}
