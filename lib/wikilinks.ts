import type { Plugin } from 'unified';
import type { Root, Text, Link as MdLink, Parent } from 'mdast';
import { visit } from 'unist-util-visit';

// Resolves [[Title]] to a real article slug within a wiki.
//
// Rules (per design doc):
// - Case-insensitive title match within the same wiki.
// - On collision (multiple articles with same title up to case), resolve
//   alphabetically by slug (predictable from the user's perspective) and
//   emit a build warning consumed by the diff/log surface.
// - Dangling links render as a styled "missing-article" link, not a 404.
// - [[Title|Alt text]] preserves alt text in the rendered link body.

const WIKILINK_RE = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

export type WikiIndex = Map<string, { slug: string; titles: string[] }>; // key: lowercase title

export function buildIndex(articles: { slug: string; title: string }[]): WikiIndex {
  const map: WikiIndex = new Map();
  for (const a of articles) {
    const key = a.title.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.titles.push(a.title);
      // Alphabetical tiebreaker by slug
      if (a.slug < existing.slug) existing.slug = a.slug;
    } else {
      map.set(key, { slug: a.slug, titles: [a.title] });
    }
  }
  return map;
}

export type RemarkWikilinkOptions = {
  index: WikiIndex;
  /** Path prefix for resolved links. e.g. '/wiki' or '/share/{token}' */
  pathPrefix: string;
  /** Called when a [[Title]] does not resolve. */
  onDangling?: (title: string) => void;
};

/**
 * Remark plugin: turn [[Title]] and [[Title|Alt]] text nodes into proper Link nodes.
 *
 * In keeping with how remark plugins normally compose, this rewrites Text nodes
 * containing wikilinks into a sequence of Text + Link + Text nodes.
 */
export const remarkWikilinks: Plugin<[RemarkWikilinkOptions], Root> = (options) => {
  return (tree) => {
    visit(tree, 'text', (node: Text, index, parent) => {
      if (!parent || index === undefined) return;
      const text = node.value;
      if (!text.includes('[[')) return;

      const newChildren: (Text | MdLink)[] = [];
      let lastEnd = 0;
      let m: RegExpExecArray | null;
      WIKILINK_RE.lastIndex = 0;
      while ((m = WIKILINK_RE.exec(text)) !== null) {
        const [full, target, alt] = m;
        const start = m.index;
        if (start > lastEnd) {
          newChildren.push({ type: 'text', value: text.slice(lastEnd, start) });
        }
        const indexed = options.index.get(target.toLowerCase());
        const display = alt ?? target;
        if (indexed) {
          newChildren.push({
            type: 'link',
            url: `${options.pathPrefix}/${indexed.slug}`,
            children: [{ type: 'text', value: display }],
            data: { hProperties: { className: ['wikilink'] } },
          } as MdLink);
        } else {
          options.onDangling?.(target);
          newChildren.push({
            type: 'link',
            url: '#',
            title: 'Missing article',
            children: [{ type: 'text', value: display }],
            data: { hProperties: { className: ['wikilink', 'wikilink-missing'] } },
          } as MdLink);
        }
        lastEnd = start + full.length;
      }
      if (lastEnd < text.length) {
        newChildren.push({ type: 'text', value: text.slice(lastEnd) });
      }
      if (newChildren.length === 0) return;

      (parent as Parent).children.splice(index, 1, ...newChildren);
      return [visit.SKIP, index + newChildren.length];
    });
  };
};
