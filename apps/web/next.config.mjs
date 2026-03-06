/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@pays/domain", "@pays/api-contracts", "@pays/api-client", "@pays/ui"],
  webpack: (config, { dev }) => {
    // Windows + Next dev can occasionally keep stale server chunk references.
    // Disabling persistent webpack cache in dev avoids random MODULE_NOT_FOUND
    // errors like missing numeric chunks in `.next/server/chunks`.
    if (dev) {
      config.cache = false;
    }

    return config;
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.diplomatie.gouv.fr",
        pathname: "/IMG/**"
      }
    ]
  }
};

export default nextConfig;
