import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // English and French each have a root layout, so the page for unknown addresses needs a document of its own.
  experimental: { globalNotFound: true },
  redirects: async () => [{ source: "/en", destination: "/", permanent: false }],
  headers: async () => [
    { source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }] },
    // The catalogue is data for anybody: other sites may read it from a page.
    { source: "/:file(catalogue|catalogue.schema).json", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }] },
  ],
};
export default config;
