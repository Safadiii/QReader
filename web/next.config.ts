import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";

// Lets a phone or iPad on the same Wi-Fi load the dev site. Next only reads this list when the dev server
// starts, so a changed Wi-Fi address used to leave the iPad on a blank, stuck page until a restart.
// The private network ranges below cover any address a home or office router hands out.
const lanAddresses = Object.values(networkInterfaces())
  .flat()
  .filter((n) => n && n.family === "IPv4" && !n.internal)
  .map((n) => n!.address);
const privateNetworks = [
  "192.168.*.*",
  "10.*.*.*",
  ...Array.from({ length: 16 }, (_, i) => `172.${16 + i}.*.*`),
  "*.local", // Mac hostnames such as my-mac.local
];

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: [...lanAddresses, ...privateNetworks],
  // Dev only: keeps the Next.js badge off the account avatar at the bottom of the rail.
  devIndicators: { position: "bottom-right" },
  // The service worker must never be cached, or phones keep an old one.
  async headers() {
    return [
      {
        // Apple fetches this to link the domain to the App Clip; it must be JSON.
        source: "/.well-known/apple-app-site-association",
        headers: [{ key: "Content-Type", value: "application/json" }],
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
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
