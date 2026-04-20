/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    // Keep builds resilient even if the repository lint rules evolve
    ignoreDuringBuilds: false,
  },
};

export default nextConfig;
