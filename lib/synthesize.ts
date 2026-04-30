import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// synthesize() interface
//
// Two passes. Pass 1 produces flat candidate articles. Pass 2 reads the pass-1 index
// and adds wikilinks. If a single call cannot fit all three dumps + instructions,
// chunk by category. Pass-2 may also add `dangling_refs` for unresolved [[Title]]
// references the renderer should style as missing-article links.
//
// Uses Anthropic tool-use API to force structured Article[] output. Do NOT parse
// markdown blocks back out of model responses.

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

const MODEL = 'claude-sonnet-4-6';

const SYSTEM_PROMPT = readFileSync(resolve(process.cwd(), 'prompts/synthesize.md'), 'utf-8')
  .split('## System prompt (both passes)')[1]
  ?.split('---')[0]
  ?.replace(/^```|```$/g, '')
  ?.trim() ?? '';

const PASS_1_TEMPLATE = readFileSync(resolve(process.cwd(), 'prompts/synthesize.md'), 'utf-8')
  .split('## Pass 1 user prompt')[1]
  ?.split('---')[0]
  ?.replace(/^```|```$/g, '')
  ?.trim() ?? '';

const PASS_2_TEMPLATE = readFileSync(resolve(process.cwd(), 'prompts/synthesize.md'), 'utf-8')
  .split('## Pass 2 user prompt')[1]
  ?.split('---')[0]
  ?.replace(/^```|```$/g, '')
  ?.trim() ?? '';

const SUBMIT_TOOL_PASS_1 = {
  name: 'submit_articles',
  description: 'Submit the candidate articles produced in pass 1.',
  input_schema: {
    type: 'object' as const,
    properties: {
      articles: {
        type: 'array',
        items: {
          type: 'object',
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
              minItems: 1,
            },
            contradictions: {
              type: 'array',
              items: {
                type: 'object',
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
          required: ['slug', 'title', 'type', 'content_md', 'sources'],
        },
      },
    },
    required: ['articles'],
  },
};

const SUBMIT_TOOL_PASS_2 = {
  ...SUBMIT_TOOL_PASS_1,
  description: 'Submit the wikilink-resolved articles plus any dangling references.',
  input_schema: {
    ...SUBMIT_TOOL_PASS_1.input_schema,
    properties: {
      ...SUBMIT_TOOL_PASS_1.input_schema.properties,
      dangling_refs: {
        type: 'array',
        items: { type: 'string' },
        description: 'Wikilink targets that did not resolve to any article.',
      },
    },
    required: ['articles', 'dangling_refs'],
  },
};

export async function synthesize(args: SynthesizeArgs): Promise<Pass1Output | Pass2Output> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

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

  const tool = args.pass === 1 ? SUBMIT_TOOL_PASS_1 : SUBMIT_TOOL_PASS_2;

  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: 30_000,
    system: SYSTEM_PROMPT,
    tools: [tool],
    tool_choice: { type: 'tool', name: 'submit_articles' },
    messages: [{ role: 'user', content: userPrompt }],
  });

  const toolUse = resp.content.find((c) => c.type === 'tool_use');
  if (!toolUse || toolUse.type !== 'tool_use') {
    throw new Error('synthesize: model did not return tool_use response');
  }

  const input = toolUse.input as Record<string, unknown>;

  if (args.pass === 1) {
    const articles = z.array(ArticleSchema).parse(input.articles);
    return { articles };
  }

  const articles = z.array(ArticleSchema).parse(input.articles);
  const dangling_refs = z.array(z.string()).parse(input.dangling_refs ?? []);
  return { articles, dangling_refs };
}
