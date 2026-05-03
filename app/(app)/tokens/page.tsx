import { requireUserAndKey } from '@/lib/session';
import { getUserWiki, listShareTokens } from '@/lib/queries';
import { TokensClient } from './tokens-client';

export default async function TokensPage() {
  const { user } = await requireUserAndKey();
  const wiki = await getUserWiki(user.id);
  if (!wiki) throw new Error('No wiki');

  const tokens = await listShareTokens(wiki.id);
  return (
    <TokensClient
      tokens={tokens.map((t) => ({
        id: t.id,
        token: t.token,
        scope: (t.scope as { label?: string })?.label ?? 'full wiki',
        createdAt: t.createdAt.toISOString(),
        expiresAt: t.expiresAt.toISOString(),
      }))}
    />
  );
}
