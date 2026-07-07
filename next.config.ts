import type { NextConfig } from "next";

const appwriteHost = (() => {
  try {
    return process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT
      ? new URL(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT).hostname
      : "cloud.appwrite.io";
  } catch {
    return "cloud.appwrite.io";
  }
})();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Origins allowed to reach the dev server's dev-only assets. Without this,
  // opening the dev server from a phone on the same Wi-Fi (via the machine's LAN
  // IP) is blocked, so the page never hydrates and nothing interactive works.
  // Update or extend this list if your machine's LAN IP changes. A dev server
  // restart is required after changing it.
  allowedDevOrigins: ["10.71.185.222", "10.71.185.*"],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: appwriteHost },
      { protocol: "https", hostname: "cloud.appwrite.io" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  serverExternalPackages: ["mongoose", "node-appwrite", "sharp"],
};

export default nextConfig;
