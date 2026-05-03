import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getEncryptionKey } from '@/lib/session-keys';

export type SessionUser = { id: string; email: string };

export async function requireUser(): Promise<SessionUser> {
  const session = await auth();
  const u = session?.user as { id?: string; email?: string | null } | undefined;
  if (!u?.id || !u.email) redirect('/signin');
  return { id: u.id, email: u.email };
}

export async function requireUserAndKey(): Promise<{ user: SessionUser; key: Buffer }> {
  const user = await requireUser();
  const key = getEncryptionKey(user.id);
  if (!key) redirect('/signin?reauth=1');
  return { user, key };
}

export async function getOptionalUser(): Promise<SessionUser | null> {
  const session = await auth();
  const u = session?.user as { id?: string; email?: string | null } | undefined;
  if (!u?.id || !u.email) return null;
  return { id: u.id, email: u.email };
}
