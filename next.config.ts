import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Preview tags go in the page head for every visitor: chat apps that Next does
  // not know by name would otherwise miss the photo in a shared link.
  htmlLimitedBots: /.*/,
  // The deploy workflow sets this to get a self-contained server build.
  output: process.env.STANDALONE ? "standalone" : undefined,
  // Photos arrive through server actions. Kept above the 8 MB photo limit.
  experimental: { serverActions: { bodySizeLimit: "10mb" } },
  // Students register on the join page. Staff accounts are made by an admin.
  async redirects() {
    return ["/auth/sign-up", "/auth/sign-up-success"].map((source) => ({
      source,
      destination: "/join",
      permanent: false,
    }));
  },
};

export default nextConfig;
