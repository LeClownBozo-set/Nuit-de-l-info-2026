import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Cache Components désactivé : rendu classique (pages dynamiques via `export const dynamic = 'force-dynamic'`).
  cacheComponents: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
