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
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: appwriteHost },
      { protocol: "https", hostname: "cloud.appwrite.io" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  serverExternalPackages: ["node-appwrite", "firebase-admin", "razorpay", "sharp"],
};

export default nextConfig;
