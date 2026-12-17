import { type NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  skipTrailingSlashRedirect: true,
  allowedDevOrigins: ["127.0.0.1", "192.168.56.1"],
};

export default nextConfig;
