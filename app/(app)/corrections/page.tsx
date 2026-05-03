import { requireUserAndKey } from '@/lib/session';
import { getUserWiki, getCorrections } from '@/lib/queries';
import { CorrectionsClient } from './corrections-client';

export default async function CorrectionsPage() {
  const { user, key } = await requireUserAndKey();
  const wiki = await getUserWiki(user.id);
  if (!wiki) throw new Error('No wiki');

  const content = await getCorrections(wiki.id, key);
  return <CorrectionsClient initialContent={content} />;
}
