/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  typescript: {
    // Don't let Next.js modify tsconfig.json
    ignoreBuildErrors: false,
    tsconfigPath: 'tsconfig.json'
  }
}

module.exports = nextConfig