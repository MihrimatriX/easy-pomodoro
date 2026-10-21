import type { NextConfig } from "next";
import path from "node:path";
import withSerwistInit from "@serwist/next";

const desktopShell = Boolean(process.env.TAURI || process.env.ELECTRON);
// GitHub Pages: static files under /<repo> (see .github/workflows/pages.yml).
const staticExport = desktopShell || Boolean(process.env.STATIC_EXPORT);

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development" || desktopShell,
});

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@easy-pomodoro/shared"],
  output: staticExport ? "export" : "standalone",
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  outputFileTracingRoot: path.join(__dirname, "../.."),
};

export default withSerwist(nextConfig);
