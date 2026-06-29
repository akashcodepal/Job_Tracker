import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "@xenova/transformers",
    "onnxruntime-node",
    "playwright",
    "pdf-parse",
    "sharp",
  ],
};

export default nextConfig;
