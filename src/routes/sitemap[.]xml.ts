import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

const SITE_DOMAIN = "https://www.kagundaflash.co.ke";

function toW3CDate(dateStr: string | null | undefined): string {
  if (!dateStr) return new Date().toISOString().split("T")[0];
  return new Date(dateStr).toISOString().split("T")[0];
}

function makeUrl(path: string, lastmod: string | null, changefreq: string, priority: string): string {
  const loc = `${SITE_DOMAIN}${path}`;
  const lastmodTag = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : "";
  return [
    `  <url>`,
    `    <loc>${loc}</loc>${lastmodTag}`,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    `  </url>`,
  ].join("\n");
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const today = toW3CDate(new Date().toISOString());

        const urlBlocks: string[] = [
          makeUrl("/", today, "daily", "1.0"),
          makeUrl("/explore", today, "daily", "0.8"),
          makeUrl("/auth", null, "yearly", "0.3"),
        ];

        // Fetch published post slugs from Supabase
        try {
          const supabaseUrl =
            (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_SUPABASE_URL) ||
            (typeof process !== "undefined" && (process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL)) ||
            "";
          const supabaseKey =
            (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_SUPABASE_ANON_KEY) ||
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
                urlBlocks.push(
                  makeUrl(
                    `/posts/${post.slug}`,
                    toW3CDate(post.updated_at || post.created_at),
                    "monthly",
                    "0.7",
                  ),
                );
              }
            }
          }
        } catch {
          // Continue with static entries only if Supabase is unreachable
        }

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urlBlocks,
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
