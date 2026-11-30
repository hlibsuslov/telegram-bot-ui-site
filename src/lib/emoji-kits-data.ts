// Reads the emoji kit folders in public/kits at build time (and at request time for a slug the build did not
// know): index.json for the catalog's order and copy, then each folder's kit.json, ids.json and screens.
// A folder the index does not list still shows, after the listed ones, with what kit.json says. Reads are
// synchronous, so Cache Components treats them as predictable and prerenders the pages with them. The reads are
// left out of output file tracing (turbopackIgnore): public/ ships next to the server as it is (Dockerfile).
import "server-only";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import {
  KITS_INDEX_SCHEMA, SLUG_RE, idsProblems, manifestProblems,
  type Kit, type KitIds, type KitManifest, type KitsIndex, type KitsIndexEntry, type Layout,
} from "./emoji-kits";

export interface ShowcaseScreens { label: string; screens: { path: string; kit: string; layout: Layout }[] }

export const KITS_DIR = path.join(process.cwd(), "public", "kits");
/** A path in the kits folder, left out of file tracing like the reads below. */
const join = (...parts: string[]) => path.join(/* turbopackIgnore: true */ ...parts);

function readJson<T>(file: string): T | null {
  if (!existsSync(/* turbopackIgnore: true */ file)) return null;
  // trimStart drops a byte order mark (U+FEFF is white space to JavaScript) if an editor added one.
  return JSON.parse(readFileSync(/* turbopackIgnore: true */ file, "utf8").trimStart()) as T;
}

export function readIndex(dir = KITS_DIR): KitsIndex {
  const index = readJson<KitsIndex>(join(dir, "index.json"));
  if (!index) return { schema: KITS_INDEX_SCHEMA, kits: [] };
  if (index.schema !== KITS_INDEX_SCHEMA || !Array.isArray(index.kits)) throw new Error(`public/kits/index.json is not a ${KITS_INDEX_SCHEMA} file`);
  return index;
}

/** Kit folders: a slug-shaped name with a kit.json in it. */
export function kitFolders(dir = KITS_DIR): string[] {
  if (!existsSync(/* turbopackIgnore: true */ dir)) return [];
  return readdirSync(/* turbopackIgnore: true */ dir).filter((name) => SLUG_RE.test(name)
    && statSync(/* turbopackIgnore: true */ join(dir, name)).isDirectory()
    && existsSync(/* turbopackIgnore: true */ join(dir, name, "kit.json")));
}

const versions = new Map<string, string>();

/** The first 10 hex digits of a file's SHA-1, read once per file and change (undefined when it is missing). */
function fileVersion(file: string): string | undefined {
  try {
    const st = statSync(/* turbopackIgnore: true */ file);
    const key = `${file}|${st.mtimeMs}|${st.size}`;
    let v = versions.get(key);
    if (!v) {
      v = createHash("sha1").update(readFileSync(/* turbopackIgnore: true */ file)).digest("hex").slice(0, 10);
      versions.set(key, v);
    }
    return v;
  } catch {
    return undefined;
  }
}

/** One kit, or null when the folder is missing or its kit.json is not one this site can show. */
export function readKit(slug: string, entry: KitsIndexEntry = { slug }, dir = KITS_DIR): Kit | null {
  if (!SLUG_RE.test(slug)) return null;
  const root = join(dir, slug);
  const manifest = readJson<KitManifest>(join(root, "kit.json"));
  if (!manifest || manifestProblems(manifest).length) return null;
  // A video tile with a still beside it (tiles/s1/010.webm and 010.still.png) shows the still first. Every
  // tile's URL carries a hash of its content, so browsers keep it until the picture changes.
  for (const s of manifest.sets) {
    for (const t of s.tiles) {
      if (typeof t.file === "string") t.v = fileVersion(join(root, t.file));
      const still = t.format === "video" && typeof t.file === "string" && /\.webm$/.test(t.file) ? t.file.replace(/\.webm$/, ".still.png") : "";
      if (still && existsSync(/* turbopackIgnore: true */ join(root, still))) {
        t.still = still;
        t.stillV = fileVersion(join(root, still));
      }
    }
  }
  let ids = readJson<KitIds>(join(root, "ids.json"));
  if (ids && idsProblems(ids, manifest).length) ids = null;
  const screens = screenFiles(root, entry).flatMap((file) => {
    const layout = readJson<Layout>(join(root, file));
    return layout ? [{ file, layout }] : [];
  });
  return { slug, manifest, ids, entry, screens };
}

const LAYOUT_FILE = /^[\w.-]+\.json$/;

/** The kit's screen files: the index's list, else every screen*.json in the folder, screen.json first. */
function screenFiles(root: string, entry: KitsIndexEntry): string[] {
  const ok = (f: unknown): f is string => typeof f === "string" && LAYOUT_FILE.test(f) && f !== "kit.json" && f !== "ids.json";
  if (Array.isArray(entry.screens) && entry.screens.length) return entry.screens.filter(ok);
  if (ok(entry.screen)) return [entry.screen];
  return readdirSync(/* turbopackIgnore: true */ root).filter((f) => /^screen[\w.-]*\.json$/.test(f))
    .sort((a, b) => Number(b === "screen.json") - Number(a === "screen.json") || a.localeCompare(b));
}

let cached: Kit[] | undefined;

/** Every kit, the index's order first, then unlisted folders by name. */
export function getKits(): Kit[] {
  if (cached) return cached;
  const index = readIndex();
  const folders = kitFolders();
  const listed = index.kits.filter((e) => e && SLUG_RE.test(e.slug));
  const seen = new Set(listed.map((e) => e.slug));
  const entries = [...listed, ...folders.filter((f) => !seen.has(f)).sort().map((slug) => ({ slug }))];
  const kits = entries.map((e) => readKit(e.slug, e)).filter((k): k is Kit => !!k);
  // New folders show up in development without a restart; a production server reads them once.
  if (process.env.NODE_ENV === "production") cached = kits;
  return kits;
}

export function getKit(slug: string): Kit | null {
  return getKits().find((k) => k.slug === slug) ?? null;
}

const SHOWCASE_PATH = /^(_showcase|[a-z0-9][a-z0-9-]{0,63})\/[\w.-]+\.json$/;

/** The screens the catalog opens with (index.json "showcase"). A layout in a kit folder belongs to that kit; one in
 *  _showcase/ names its kit. Entries whose files or kits are missing are left out. */
export function getShowcase(dir = KITS_DIR): ShowcaseScreens[] {
  const slugs = new Set(getKits().map((k) => k.slug));
  return (readIndex(dir).showcase ?? []).flatMap((entry) => {
    if (!entry || typeof entry.label !== "string" || !Array.isArray(entry.screens)) return [];
    const screens = entry.screens.flatMap((p) => {
      if (typeof p !== "string" || !SHOWCASE_PATH.test(p)) return [];
      const layout = readJson<Layout>(join(dir, ...p.split("/")));
      const folder = p.split("/")[0];
      const kit = folder === "_showcase" ? layout?.kit ?? "" : folder;
      return layout && slugs.has(kit) ? [{ path: p, kit, layout }] : [];
    });
    return screens.length === entry.screens.length ? [{ label: entry.label, screens }] : [];
  });
}
