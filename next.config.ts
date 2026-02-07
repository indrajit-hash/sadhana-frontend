import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Restore client-side router cache for dynamic pages (default was 0 since Next 15).
    // Back/forward navigation reuses the cached React tree for 30s, preserving
    // client component state, scroll position, and filters without re-mounting.
    staleTimes: {
      dynamic: 30,
    },
  },
  turbopack: {
    resolveAlias: {
      canvas: { browser: "" },
    },
  },
  webpack: (config) => {
    config.resolve.alias.canvas = false;
    return config;
  },
};

export default nextConfig;
