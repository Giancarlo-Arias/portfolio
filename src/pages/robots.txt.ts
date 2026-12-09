import type { APIRoute } from "astro";

export const prerender = false;

export const GET: APIRoute = ({ site, url }) =>
  new Response(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${new URL("/sitemap.xml", site ?? url.origin)}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
