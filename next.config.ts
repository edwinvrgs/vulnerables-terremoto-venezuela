import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  /* config options here */
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  // Suppresses Sentry CLI output during builds.
  silent: !process.env.CI,
  // Upload source maps to Sentry for readable stack traces.
  widenClientFileUpload: true,
  // Automatically tree-shake Sentry logger in production.
  disableLogger: true,
});
