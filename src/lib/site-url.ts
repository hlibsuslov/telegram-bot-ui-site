import { SITE_ORIGIN } from "@/content/site";

/** Absolute origin used for metadata, sitemap and robots: the canonical domain in production, a Vercel
 *  preview's own address there, localhost in development. NEXT_PUBLIC_SITE_URL wins. */
export function siteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  if (process.env.NODE_ENV === "production") return SITE_ORIGIN;
  return "http://localhost:3000";
}
