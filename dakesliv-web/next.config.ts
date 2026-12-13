import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['172.27.80.1', 'localhost'],
  turbopack: { root: __dirname },
  /* config options here */
};

export default nextConfig;
