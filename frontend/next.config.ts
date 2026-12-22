import type { NextConfig } from "next";

const backendOrigin = (process.env.BACKEND_ORIGIN || "http://localhost:4000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  async rewrites() {
    // Proxies /api/* through your Vercel domain to the Render backend so
    // httpOnly login cookies stay same-origin (reliable on Safari & mobile).
    return [
      {
        source: "/api/:path*",
        destination: `${backendOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
