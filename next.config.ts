import type { NextConfig } from 'next';

const config: NextConfig = {
  experimental: {
    // Server actions need a higher body limit for paste-large-dump UX
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
  // argon2 is a native module; mark it as external on the server
  serverExternalPackages: ['argon2', 'node-gyp-build', 'postgres'],
};

export default config;
