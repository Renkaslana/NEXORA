import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: {
    // 90 untuk render premium hero landing (gradasi kertas polos mudah berbanding di kualitas 75).
    qualities: [75, 90],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },
  partialPrefetching: true,
  // Gambar landing disimpan di perangkat pengunjung selama seminggu. Nama berkasnya tetap, jadi bila dirender ulang,
  // ganti nama foldernya supaya pengunjung lama tidak melihat campuran gambar lama dan baru.
  async headers() {
    const value = "public, max-age=604800, stale-while-revalidate=2592000";
    return ["/studio/film/:path*", "/studio/take/gambar/:path*"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value }],
    }));
  },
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
