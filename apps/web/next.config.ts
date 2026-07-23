import type { NextConfig } from "next";

const workspacePackages = [
  "@agrovest/config",
  "@agrovest/database",
  "@agrovest/documents",
  "@agrovest/domain",
  "@agrovest/finance",
  "@agrovest/notifications",
  "@agrovest/permissions",
  "@agrovest/providers",
  "@agrovest/reports",
  "@agrovest/storage",
  "@agrovest/ui",
  "@agrovest/validation",
];

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: ["127.0.0.1"],
  transpilePackages: workspacePackages,
  experimental: {
    optimizePackageImports: ["recharts"],
  },
  serverExternalPackages: ["pg", "bullmq", "ioredis"],
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        ...(process.env.NODE_ENV === "production"
          ? [
              {
                key: "Strict-Transport-Security",
                value: "max-age=31536000; includeSubDomains",
              },
            ]
          : []),
        {
          key: "Permissions-Policy",
          value: "camera=(self), geolocation=(self), microphone=(self)",
        },
      ],
    },
  ],
};

export default nextConfig;
