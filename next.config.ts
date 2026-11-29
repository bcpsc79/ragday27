import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // The deploy workflow sets this to get a self-contained server build.
  output: process.env.STANDALONE ? "standalone" : undefined,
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
