import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://blzxjxkbffnxpynbedeq.supabase.co'
const supabaseWs = supabaseUrl.replace(/^https:/, 'wss:')

// Next.js lägger in inline-skript för hydrering, så script-src behöver 'unsafe-inline'
// (alternativet är nonces, som kräver dynamisk rendering av varje sida). Dev-servern
// använder eval för hot reload, så 'unsafe-eval' tillåts bara utanför produktion.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'production' ? '' : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  // Arbetsförmedlingen: arbetsgivarnas logotyper i jobbkorten (employer-logo-api)
  `img-src 'self' data: blob: ${supabaseUrl} https://images.unsplash.com https://arbetsformedlingen.se`,
  "font-src 'self'",
  `connect-src 'self' ${supabaseUrl} ${supabaseWs}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ')

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'blzxjxkbffnxpynbedeq.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  turbopack: {},
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          { key: 'Content-Security-Policy', value: contentSecurityPolicy },
        ],
      },
    ]
  },
};

export default nextConfig;
