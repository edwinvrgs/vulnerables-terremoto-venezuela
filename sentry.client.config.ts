import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Capture 100% of errors in production; adjust for high-traffic later.
  tracesSampleRate: 0,

  // Only run in production so dev noise doesn't fill the dashboard.
  enabled: process.env.NODE_ENV === "production",
});
