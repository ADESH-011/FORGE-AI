import path from "node:path";

/** @type {import('next').NextConfig} */
const config = {
  outputFileTracingRoot: path.dirname(import.meta.dirname),
  devIndicators: false,
  poweredByHeader: false,
  reactStrictMode: true,
};

export default config;
