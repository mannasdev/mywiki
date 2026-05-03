'use server';

import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { users, wikis } from '@/db/schema';
import { hashPassword, deriveUserKey, randomSalt, encrypt } from '@/lib/crypto';
import { rememberKey } from '@/lib/session-keys';
import { signIn, signOut } from '@/lib/auth';

const credSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function signUpAction(formData: FormData): Promise<ActionResult> {
  const parsed = credSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' };
  }
  const { email, password } = parsed.data;

  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing.length > 0) {
    return { ok: false, error: 'An account with that email already exists' };
  }

  const salt = randomSalt();
  const passwordHash = await hashPassword(password);
  const userKey = await deriveUserKey(password, salt);

  const [user] = await db
    .insert(users)
    .values({ email, passwordHash, encryptionSalt: salt })
    .returning({ id: users.id });

  await db.insert(wikis).values({ userId: user.id });

  rememberKey(user.id, userKey);

  await signIn('credentials', { email, password, redirect: false });
  redirect('/dashboard');
}

export async function signInAction(formData: FormData): Promise<ActionResult> {
  const parsed = credSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) {
    return { ok: false, error: 'Invalid email or password' };
  }
  try {
    await signIn('credentials', {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });
  } catch {
    return { ok: false, error: 'Invalid email or password' };
  }
  redirect('/dashboard');
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirect: false });
  redirect('/');
}

// Encrypted-blob round-trip helper used by tests + by the encrypt() side of
// raw_dumps. Re-exported here so server components can call it without pulling
// node:crypto into a client bundle.
export async function encryptForUser(userKey: Buffer, plaintext: string): Promise<Buffer> {
  return encrypt(userKey, plaintext);
}
