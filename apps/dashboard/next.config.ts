import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  transpilePackages: ['@pulseguard/shared-types'],
  experimental: { useTypeScriptCli: false },
};
export default nextConfig;
