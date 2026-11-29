import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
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
