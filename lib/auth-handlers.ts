// Re-export the Auth.js handlers separately so the route file can import them
// without pulling crypto/db modules at edge if Next routes them differently.
import { handlers } from '@/lib/auth';

export const { GET, POST } = handlers;
