import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep production builds separate so `next build` cannot invalidate a
  // running development server's CSS and route manifests.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
