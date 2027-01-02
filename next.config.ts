import type { NextConfig } from "next";

const noIndex = [{ key: "X-Robots-Tag", value: "noindex" }];

const nextConfig: NextConfig = {
  deploymentId: process.env.DEPLOYMENT_VERSION || undefined,
  output: "standalone",
  experimental: {
    agentFeedback: true,
  },
  // Earlier addresses of the game, which may be in bookmarks and shared links.
  async redirects() { return ["/solo/blocks", "/solo/tetris"].map(source => ({ source, destination: "/solo/petris", permanent: true })); },
  async headers() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "develop\\.perabel\\.net" }],
        headers: noIndex,
      },
      ...["/login", "/admin/:path*", "/rooms/:path*"].map((source) => ({
        source,
        headers: noIndex,
      })),
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        // CSS Modules must retain their .module.css identity for scoped exports.
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
