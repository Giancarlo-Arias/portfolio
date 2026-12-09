import type { APIRoute } from "astro";
import { indexablePages, pageUrl } from "../i18n/routes";

export const prerender = false;

export const GET: APIRoute = ({ site, url }) => {
  const base = site ?? new URL(url.origin);
  const entries = indexablePages.flatMap((page) => (["es", "en"] as const).map((locale) => `  <url><loc>${new URL(pageUrl(locale, page), base)}</loc></url>`));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
