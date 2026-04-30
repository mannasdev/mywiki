import { randomBytes, createCipheriv, createDecipheriv, hkdfSync, timingSafeEqual } from 'node:crypto';
import argon2 from 'argon2';

// Two key paths:
//
//   1. User-key path: argon2id(password + per-user salt) -> 32-byte key.
//      Used for articles, raw_dumps, corrections. Held only in server memory
//      for the duration of a request, never persisted.
//
//   2. Share-token-key path: HKDF(share_token, info='mybrain-share-v1') -> 32-byte key.
//      Used for share_snapshots. Server has the key whenever the token is in
//      the URL. Snapshots are CASCADE-dropped on token expiry/revoke.
//
// AES-256-GCM for both paths. Output format: nonce(12) || tag(16) || ciphertext.

const KEY_LEN = 32;
const NONCE_LEN = 12;
const TAG_LEN = 16;
const ALGO = 'aes-256-gcm';

// OWASP 2026 guidance for argon2id
const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 64 * 1024, // 64 MB
  timeCost: 3,
  parallelism: 4,
  hashLength: KEY_LEN,
} as const;

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  return argon2.verify(hash, password);
}

/**
 * Derive the per-user encryption key from a password and the user's salt.
 * Returns a 32-byte Buffer suitable for AES-256-GCM. Hold in memory only;
 * never persist this value.
 */
export async function deriveUserKey(password: string, salt: Buffer): Promise<Buffer> {
  const raw = await argon2.hash(password, {
    ...ARGON2_OPTIONS,
    salt,
    raw: true,
  });
  return Buffer.from(raw);
}

/**
 * Derive a snapshot encryption key from a share token via HKDF.
 * Deterministic: same token always yields the same key.
 */
export function deriveSnapshotKey(token: string): Buffer {
  // HKDF with empty salt is fine here because the token itself is high-entropy
  // (generated via randomToken() below).
  const key = hkdfSync('sha256', Buffer.from(token, 'utf-8'), Buffer.alloc(0), Buffer.from('mybrain-share-v1'), KEY_LEN);
  return Buffer.from(key);
}

export function randomSalt(): Buffer {
  return randomBytes(16);
}

/**
 * Cryptographically random URL-safe token. Use for share tokens.
 * 32 bytes of entropy, base64url-encoded.
 */
export function randomToken(): string {
  return randomBytes(32).toString('base64url');
}

export function encrypt(key: Buffer, plaintext: Buffer | string): Buffer {
  if (key.length !== KEY_LEN) throw new Error('encrypt: key must be 32 bytes');
  const nonce = randomBytes(NONCE_LEN);
  const cipher = createCipheriv(ALGO, key, nonce);
  const data = typeof plaintext === 'string' ? Buffer.from(plaintext, 'utf-8') : plaintext;
  const ct = Buffer.concat([cipher.update(data), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([nonce, tag, ct]);
}

export function decrypt(key: Buffer, blob: Buffer): Buffer {
  if (key.length !== KEY_LEN) throw new Error('decrypt: key must be 32 bytes');
  if (blob.length < NONCE_LEN + TAG_LEN) throw new Error('decrypt: blob too short');
  const nonce = blob.subarray(0, NONCE_LEN);
  const tag = blob.subarray(NONCE_LEN, NONCE_LEN + TAG_LEN);
  const ct = blob.subarray(NONCE_LEN + TAG_LEN);
  const decipher = createDecipheriv(ALGO, key, nonce);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]);
}

export function decryptToString(key: Buffer, blob: Buffer): string {
  return decrypt(key, blob).toString('utf-8');
}

/**
 * Constant-time string compare. Use for token validation.
 */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}
