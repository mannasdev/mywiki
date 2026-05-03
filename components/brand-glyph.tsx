export function BrandGlyph({ name = 'MyWiki' }: { name?: string }) {
  const map: Record<string, string> = {
    MyWiki: 'mw',
  };
  return <span className="glyph">{map[name] || 'mw'}</span>;
}
