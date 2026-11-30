import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { LOCALES, languages, libraryPath, mosaicPath } from "@/content/emoji-seo";
import { VERIFIED_ON } from "@/content/site";
import { catalogVersion } from "@/lib/emoji-facets";
import { EMOJI_API_DOCS_PATH, EMOJI_GUIDE_PATH, EMOJI_KITS_PATH, EMOJI_MOSAIC_PATH, emojiPackPath } from "@/lib/emoji-links";
import { kitPath } from "@/lib/emoji-kits";
import { getKits } from "@/lib/emoji-kits-data";
import { getLibrary } from "@/lib/emoji-library";
import { siteUrl } from "@/lib/site-url";

/** The day each page's own content last changed in a way a reader would notice. Bump it with such a change. */
const PAGE_UPDATED = {
  "": "2026-11-27",
  [EMOJI_MOSAIC_PATH]: "2026-11-27",
  "/emoji": "2026-11-27",
  [EMOJI_KITS_PATH]: "2026-11-30",
  [EMOJI_GUIDE_PATH]: "2026-11-23",
  [EMOJI_API_DOCS_PATH]: "2026-11-25",
  "/studio": "2026-11-25",
  "/agents": "2026-11-25",
  "/privacy": "2026-11-30",
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Read the cached catalog on request so the build does not resolve it in a second worker.
  await connection();
  const { packs } = await getLibrary();
  const origin = siteUrl();
  const abs = (langs: Record<string, string>) => Object.fromEntries(Object.entries(langs).map(([l, p]) => [l, `${origin}${p}`]));
  // Dates engines can trust: when a page's own text last changed (PAGE_UPDATED), or the skill's verified
  // release when that is later; the library pages also change with the catalog.
  const catalog = catalogVersion.generated;
  const latest = (...dates: string[]) => new Date(dates.reduce((a, b) => (a > b ? a : b)));
  const page = (path: string, priority: number, lastModified: Date) => ({ url: `${origin}${path}`, priority, lastModified });
  const sitePage = (path: keyof typeof PAGE_UPDATED, priority: number) => page(path, priority, latest(PAGE_UPDATED[path], VERIFIED_ON));
  // The emoji landings exist in English, Russian and Ukrainian; each lists the others as alternates.
  const localized = (pathFor: typeof mosaicPath, priority: number, lastModified: Date) =>
    LOCALES.map((l) => ({ ...page(pathFor(l), priority, lastModified), changeFrequency: "weekly" as const, alternates: { languages: abs(languages(pathFor)) } }));
  return [
    sitePage("", 1),
    ...localized(mosaicPath, 0.9, latest(PAGE_UPDATED[EMOJI_MOSAIC_PATH], VERIFIED_ON)),
    ...localized(libraryPath, 0.9, latest(PAGE_UPDATED["/emoji"], catalog)),
    sitePage(EMOJI_KITS_PATH, 0.7),
    ...getKits().map((kit) => page(kitPath(kit.slug), 0.5, latest(PAGE_UPDATED[EMOJI_KITS_PATH], VERIFIED_ON))),
    sitePage(EMOJI_GUIDE_PATH, 0.7),
    sitePage(EMOJI_API_DOCS_PATH, 0.6),
    sitePage("/studio", 0.6),
    sitePage("/agents", 0.5),
    sitePage("/privacy", 0.2),
    ...packs.map((pack) => page(emojiPackPath(pack.name), 0.5, new Date(catalog))),
  ];
}
