import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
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
