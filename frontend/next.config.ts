import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: 'http://172.28.134.147:3001/api/v1/:path*',
      },
    ];
  },
};

export default nextConfig;
