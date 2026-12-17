/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['pg'],
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'tile.openstreetmap.org' }],
  },
}

module.exports = nextConfig
