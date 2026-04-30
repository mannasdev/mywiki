import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { users } from '@/db/schema';
import { verifyPassword } from '@/lib/crypto';

// Email + password only in v1. OAuth deferred.
//
// Note on the encryption key: Auth.js gives us a session cookie and a session
// object, but it does NOT carry the user's plaintext password across requests.
// That's correct for security but means we can't derive the per-user encryption
// key from the JWT alone. The pattern: derive the key at /login and stash it in
// a short-lived signed server-side session store (e.g., redis or an in-memory
// LRU keyed by session token). For v1 self-host, an in-memory map per Next.js
// runtime works; horizontal scale is v2.
//
// `getEncryptionKey(sessionId)` lives in lib/session-keys.ts (TODO).

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const { auth, handlers, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db),
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/login',
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      authorize: async (raw) => {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
        if (!user) return null;

        const ok = await verifyPassword(user.passwordHash, password);
        if (!ok) return null;

        // After this point lib/session-keys.ts should derive the encryption key
        // and stash it keyed on the session token. Returning the user identity here.
        return { id: user.id, email: user.email };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.userId = user.id;
      return token;
    },
    async session({ session, token }) {
      if (token.userId && session.user) {
        (session.user as typeof session.user & { id?: string }).id = token.userId as string;
      }
      return session;
    },
  },
});
