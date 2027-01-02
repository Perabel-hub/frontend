import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  deploymentId: process.env.DEPLOYMENT_VERSION || undefined,
  output: "standalone",
  experimental: {
    agentFeedback: true,
  },
  // Earlier addresses of the game, which may be in bookmarks and shared links.
  async redirects() { return ["/solo/blocks", "/solo/tetris"].map(source => ({ source, destination: "/solo/petris", permanent: true })); },
  // Without this the browser asks about every picture again each time it is shown. An older copy is shown at once and renewed behind the scenes.
  async headers() { return ["textures", "petris", "audio"].map(folder => ({ source: `/${folder}/:path*`, headers: [{ key: "Cache-Control", value: "public, max-age=600, stale-while-revalidate=2592000" }] })); },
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
