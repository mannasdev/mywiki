// In-memory store: userId -> AES-GCM key (32 bytes).
//
// Pinned to globalThis so Next.js dev hot-reload doesn't drop the map between
// the signin action and the next page render. In production this is just a
// per-process Map.
//
// Trade-offs:
//   - Process-local. Server restart drops every key; users must sign in again
//     to decrypt their wiki. Acceptable for v1 self-host. Horizontal scale
//     would need a shared store (Redis with short TTLs).
//   - Never log, never persist, never serialize.

declare global {
  // eslint-disable-next-line no-var
  var __mybrain_keys: Map<string, Buffer> | undefined;
}

const KEYS: Map<string, Buffer> = globalThis.__mybrain_keys ?? new Map();
if (!globalThis.__mybrain_keys) globalThis.__mybrain_keys = KEYS;

export function rememberKey(userId: string, key: Buffer): void {
  KEYS.set(userId, key);
}

export function getEncryptionKey(userId: string): Buffer | undefined {
  return KEYS.get(userId);
}

export function forgetKey(userId: string): void {
  KEYS.delete(userId);
}
