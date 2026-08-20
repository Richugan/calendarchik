import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js 16 blocks JS/HMR from LAN IPs unless listed here. Without this,
  // a phone on http://192.168.1.157:3000 loads a JS-less login form that
  // "submits" as a GET and looks like nothing happened.
  allowedDevOrigins: ["192.168.1.157"],
};

export default nextConfig;
