// Next.js 設定檔
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 開發模式下，允許用這些位址開啟網站（localhost 以外預設會被擋）
  allowedDevOrigins: ["127.0.0.1", "192.168.8.177"],
  cacheComponents: true,
  partialPrefetching: true,
  // 讓 CSS 經過 Tailwind 處理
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
