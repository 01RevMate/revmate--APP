import { createFileRoute } from "@tanstack/react-router";
import { absoluteUrl } from "@/lib/seo";

// Pages that are only for signed-in members or are one-off links.
const PRIVATE_PATHS = [
  "/settings",
  "/messages",
  "/admin",
  "/analytics",
  "/reset-password",
  "/forgot-password",
];

// Served from a route (not public/) so the sitemap line always carries the
// site's real address.
export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(
          [
            // Search and AI answer engines are named so they never fall back to
            // a stricter default. Every group repeats the private paths.
            ...[
              "*",
              "Googlebot",
              "Bingbot",
              "OAI-SearchBot",
              "ChatGPT-User",
              "PerplexityBot",
              "Claude-SearchBot",
              "Applebot",
            ].flatMap((agent) => [
              `User-agent: ${agent}`,
              "Allow: /",
              ...PRIVATE_PATHS.map((path) => `Disallow: ${path}`),
              "",
            ]),
            `Sitemap: ${absoluteUrl("/sitemap.xml")}`,
            "",
          ].join("\n"),
          {
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "public, max-age=3600",
            },
          },
        ),
    },
  },
});
