import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  // This repository maintains its own instructions. Keep dev runs read-only here.
  agentRules: false,
  experimental: { agentUpgrade: false },
  async redirects() {
    return [{ source: "/", destination: "/ru", permanent: false }];
  },
  async headers() {
    return [
      {
        source: "/demo/:segment",
        headers: [{ key: "Content-Type", value: "video/mp2t" }],
      },
    ];
  },
};
export default config;
