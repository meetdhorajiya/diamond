import type { NextConfig } from "next";

const s3Host = (() => {
  try {
    if (process.env.NEXT_PUBLIC_S3_PUBLIC_URL) {
      return new URL(process.env.NEXT_PUBLIC_S3_PUBLIC_URL).hostname;
    }
    if (process.env.AWS_S3_BUCKET) {
      const region = process.env.AWS_REGION ?? "ap-south-1";
      return `${process.env.AWS_S3_BUCKET}.s3.${region}.amazonaws.com`;
    }
    return undefined;
  } catch {
    return undefined;
  }
})();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ["10.71.185.222", "10.71.185.*"],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      ...(s3Host ? [{ protocol: "https" as const, hostname: s3Host }] : []),
      { protocol: "https", hostname: "*.amazonaws.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  serverExternalPackages: ["mongoose", "sharp", "@aws-sdk/client-s3"],
};

export default nextConfig;
