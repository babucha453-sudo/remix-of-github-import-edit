import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  
  // Remove trailing slashes to avoid duplicate content issues
  // trailingSlash: true,
  
  // Enable image optimization for better LCP
  images: {
    // Serve images straight from Supabase/Unsplash instead of through Vercel's
    // /_next/image optimizer (was ~32K uncached requests in 12h on Hobby).
    unoptimized: true,
    formats: ['image/webp'],
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [32, 64, 128, 256],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "*.supabase.co" },
      { protocol: "https", hostname: "*.cloudfront.net" },
      { protocol: "https", hostname: "www.gstatic.com" },
    ],
  },
  
  async rewrites() {
    return [{ source: "/sitemap.xml", destination: "/api/sitemap.xml?type=index" }];
  },

  // Private and one-off screens stay out of search results
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      "admin", "auth", "dashboard", "dashboard-v2", "gmb-select", "onboarding", "unsubscribe",
      "claim-profile", "appointment", "book", "form", "review", "rq",
    ].map((path) => ({ source: `/${path}/:rest*`, headers: noindex }));
  },

  // Removed pages keep working links
  async redirects() {
    return [
      { source: "/home-old", destination: "/", permanent: true },
      { source: "/search", destination: "/find-a-dentist", permanent: true },
      { source: "/find-dentist", destination: "/find-a-dentist", permanent: true },
      { source: "/garments", destination: "/", permanent: true },
      { source: "/cookie-policy", destination: "/privacy", permanent: true },
      { source: "/list-your-practice/success", destination: "/list-your-practice", permanent: false },
      // Google sign-in is off, so the Google-only set-up screens lead to claiming instead
      { source: "/onboarding", destination: "/claim-profile", permanent: false },
      { source: "/signup/dentist", destination: "/claim-profile", permanent: false },
      { source: "/gmb-select", destination: "/claim-profile", permanent: false },
    ];
  },

  // Enable compression
  compress: true,
  
  // Production optimizations
  poweredByHeader: false,
  generateEtags: false,
  
  // Optimize package imports
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      '@tanstack/react-query',
      'recharts',
      'framer-motion',
      'date-fns',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-tabs',
      '@radix-ui/react-select',
      '@radix-ui/react-accordion',
      '@radix-ui/react-tooltip',
      'clsx',
      'tailwind-merge',
    ],
  },
  
  env: {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_DOMAIN: process.env.NEXT_PUBLIC_DOMAIN,
    NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL,
    NEXT_PUBLIC_DEFAULT_COUNTRY: process.env.NEXT_PUBLIC_DEFAULT_COUNTRY || 'us',
    NEXT_PUBLIC_DEFAULT_CITY: process.env.NEXT_PUBLIC_DEFAULT_CITY,
  },
  
  webpack: (config, { isServer }) => {
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      "react-router-dom": path.resolve(__dirname, "src/compat/react-router-dom.tsx"),
    };
    
    // NOTE: custom splitChunks removed. It created one JS file per npm package
    // (~70 requests per page view), which exhausted Vercel's request quota.
    // Next.js default chunking ships far fewer, well-cached files.

    return config;
  },
};

export default nextConfig;
