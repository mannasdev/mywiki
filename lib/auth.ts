import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { users } from '@/db/schema';
import { verifyPassword, deriveUserKey } from '@/lib/crypto';
import { rememberKey } from '@/lib/session-keys';

// Email + password only in v1. OAuth deferred.
//
// Session strategy is JWT (stateless). The JWT carries `userId`. The per-user
// AES-GCM encryption key is derived from the password at signin and held in
// `lib/session-keys.ts` (an in-memory map keyed by JWT id). Server restart
// invalidates the key — users must sign in again to decrypt their wiki.

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const { auth, handlers, signIn, signOut } = NextAuth({
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/signin',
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

        // Derive and stash the encryption key. The token id is created next in
        // the jwt callback; we re-key by userId here and look up by userId
        // server-side via getEncryptionKey(userId).
        const key = await deriveUserKey(password, Buffer.from(user.encryptionSalt));
        rememberKey(user.id, key);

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
