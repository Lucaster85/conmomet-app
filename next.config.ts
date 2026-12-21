import type { NextConfig } from "next";
import packageJson from "./package.json";

const nextConfig: NextConfig = {
  output: "standalone",
  env: {
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
  },
  // Algunos buscadores y lectores piden /favicon.ico sin mirar el <link rel="icon">: se sirve el de la
  // marca activa (FLOWS.md §81), igual que el resto de los íconos.
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/brand/favicon.ico" }];
  },
};

export default nextConfig;
