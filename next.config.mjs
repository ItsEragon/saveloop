/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep the repository-owned AGENTS.md unchanged.
  agentRules: false,
  // OAuth callback query strings contain single-use codes.
  logging: { incomingRequests: { ignore: [/\/auth\/callback/] } },
  experimental: { agentUpgrade: false },
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      { source: "/app/setup", destination: "/setup", permanent: false },
      { source: "/app/history", destination: "/history", permanent: false },
      { source: "/app", destination: "/", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
