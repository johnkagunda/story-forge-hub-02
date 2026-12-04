import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

// Set your production domain here (no trailing slash).
// Also add SITE_URL to your .env:  SITE_URL=https://www.yourdomain.com
const BASE_URL =
  (typeof process !== "undefined" && process.env.SITE_URL) ||
  "https://www.kagundaflash.co.ke";

function toW3CDate(dateStr: string | null): string {
  if (!dateStr) return new Date().toISOString().split("T")[0];
  return new Date(dateStr).toISOString().split("T")[0];
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        // Static pages
        const staticEntries = [
          { path: "/", changefreq: "daily", priority: "1.0", lastmod: toW3CDate(new Date().toISOString()) },
          { path: "/explore", changefreq: "daily", priority: "0.8", lastmod: toW3CDate(new Date().toISOString()) },
          { path: "/auth", changefreq: "yearly", priority: "0.3", lastmod: null },
        ];

        // Dynamic post entries from Supabase
        const dynamicEntries: Array<{ path: string; changefreq: string; priority: string; lastmod: string | null }> = [];
        try {
          const supabaseUrl =
            (typeof process !== "undefined" && (process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL)) || "";
          const supabaseKey =
            (typeof process !== "undefined" &&
              (process.env.SUPABASE_SERVICE_ROLE_KEY ||
                process.env.SUPABASE_ANON_KEY ||
                process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY)) ||
            "";

          if (supabaseUrl && supabaseKey) {
            const client = createClient(supabaseUrl, supabaseKey);
            const { data: posts } = await client
              .from("posts")
              .select("slug, updated_at, created_at")
              .eq("published", true)
              .order("created_at", { ascending: false });

            if (posts) {
              for (const post of posts) {
                dynamicEntries.push({
                  path: `/posts/${post.slug}`,
                  changefreq: "monthly",
                  priority: "0.7",
                  lastmod: toW3CDate(post.updated_at || post.created_at),
                });
              }
            }
          }
        } catch {
          // Silently continue with static entries only
        }

        const allEntries = [...staticEntries, ...dynamicEntries];

        const urls = allEntries.map((e) => {
          const lastmodTag = e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : "";
          return `  <url><loc>${BASE_URL}${e.path}</loc>${lastmodTag}<changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority></url>`;
        });

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
