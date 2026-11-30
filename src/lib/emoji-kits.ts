// Emoji kits (/emoji/kits): premium emoji packs made as interface parts by the skill's `tgui.py kit`
// (scripts/emoji_kit.py in telegram-bot-ui). Each kit is a folder in public/kits/ with the tool's kit.json
// (tg-emoji-kit/v1), its tiles, an optional ids.json (tg-emoji-kit-ids/v1) once the sets are published, and
// optional screens (tg-emoji-layout/v1 files). The format is documented in docs/emoji-kits.md.
//
// Nothing here reads files, so the browser and the tests use it as it is. The piece rules, the layout blocks and
// the client measurements are ports of emoji_kit.py (value_pieces, progress_pieces, segment_pieces, star_pieces,
// column_pieces, spark_pieces, number_pieces, _bar_tiles, layout_lines, CLIENTS); keep them in step with the skill.

import { EMOJI_KITS_PATH } from "./emoji-links";

export const KIT_SCHEMA = "tg-emoji-kit/v1";
export const KIT_IDS_SCHEMA = "tg-emoji-kit-ids/v1";
export const LAYOUT_SCHEMA = "tg-emoji-layout/v1";
export const KITS_INDEX_SCHEMA = "tg-emoji-kits-index/v1";
/** Where kit folders are served from (public/kits). */
export const KITS_PUBLIC = "/kits";
/** clients show at most this many custom emoji in one message (appConfig message_animated_emoji_max, 100 observed) */
export const MAX_MESSAGE_EMOJI = 100;
export const MAX_MESSAGE_TEXT = 4096;

export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
/** A tile file inside its kit folder: plain relative names only, never a way out of the folder. */
const FILE_RE = /^(?!.*\.\.)[A-Za-z0-9_][A-Za-z0-9_./-]*\.(png|webp|webm)$/;
/** Telegram sticker set names: letters, digits and underscores, 1-64. */
const SET_NAME_RE = /^[A-Za-z][A-Za-z0-9_]{0,63}$/;

export const kitPath = (slug: string) => `${EMOJI_KITS_PATH}/${slug}`;

// ---------------------------------------------------------------- the files

/** Set by the loader: `still` when a video tile has a still PNG beside it (scripts/kit_stills.py); `v` and
 *  `stillV`, short hashes of the files' content, so a tile's URL changes whenever its picture does. */
export interface KitTileFile { file?: string; emoji: string; format: "static" | "video" | string; still?: string; v?: string; stillV?: string }
export interface KitPart {
  name: string;
  /** icon (2x2), cover (the set's icon), bar, divider, inline (one text-coloured glyph), piece (adopted sets) */
  kind: string;
  set: string;
  plate?: string;
  cells?: number;
  /** icons, covers, inline glyphs and pieces: tile indexes in the set, row by row */
  tiles?: number[];
  /** bars and dividers: piece name to tile index */
  pieces?: Record<string, number>;
  style?: string;
  color?: string;
  motion?: string;
  source?: string;
  glyph?: string;
  /** a person-facing name (a brand's own spelling); else the name is humanized */
  title?: string;
}
export interface KitSet { key: string; adaptive: boolean; title: string; tiles: KitTileFile[]; parts: KitPart[] }
export interface KitManifest {
  schema: string;
  title: string;
  seam?: number;
  preset?: string;
  picker_columns?: number;
  library?: { name: string; title?: string; license?: string };
  plates?: Record<string, { fill?: string | null; glyph?: string | null; ring?: string | null }>;
  made?: string;
  made_by?: string;
  adopted?: boolean;
  /** brand kits: the skill's brand collections the logos come from (`kit make --collection`) */
  collections?: string[];
  sets: KitSet[];
}
export interface KitIds { schema: string; bot?: string; sets: Record<string, { name: string; link?: string; ids: (string | number | null)[] }> }

/** What a kit is for: the catalog's filters. */
export type KitKind = "status" | "controls" | "charts" | "brands" | "animated";
export interface KitsIndexEntry {
  slug: string;
  /** the kit's name by purpose ("Status plates"); never the Telegram set title */
  title?: string;
  /** one line of purpose for the catalog card */
  tagline?: string;
  /** two or three sentences for the kit page */
  summary?: string;
  /** what the catalog card draws: icons as "name@plate" (whole, up to four) and layout blocks under them */
  card?: { icons?: string[]; blocks?: LayoutBlock[] };
  /** what the catalog files the kit under; derived from kit.json when left out */
  kinds?: KitKind[];
  /** brand kits: the skill's brand collections (ai, dev, social, pay, crypto, work, platforms, media, shop); default
   *  kit.json's "collections" */
  industries?: string[];
  /** layout files in the kit folder for the screen demos, in order; default every screen*.json, screen.json first */
  screens?: string[];
  /** one layout file (older entries); `screens` wins */
  screen?: string;
}
/** Screens the catalog opens with: each a label and one layout (or a before/after pair), as "<kit>/<file>" or
 *  "_showcase/<file>" paths under public/kits. A layout outside a kit folder names its kit with "kit". */
export interface ShowcaseEntry { label: string; screens: string[] }
export interface KitsIndex { schema: string; kits: KitsIndexEntry[]; showcase?: ShowcaseEntry[] }

// ---------------------------------------------------------------- layouts (tg-emoji-layout/v1)

export interface LayoutBar { style?: string; color?: string; value?: number | string; max?: number; min?: number; values?: number[]; width?: number; label?: string; kit?: string }
export interface LayoutItem { text?: string; on?: boolean; done?: boolean; state?: string; bold?: boolean; note?: string }
export interface LayoutRun { tile?: string; part?: string; piece?: string; text?: string; bold?: boolean; italic?: boolean; url?: string }
export interface LayoutBlock {
  type?: string; gap?: boolean; kit?: string;
  icon?: string; plate?: string; title?: string; url?: string; bold?: boolean; italic?: boolean; subtitle?: string;
  bar?: LayoutBar; text?: string; html?: string; runs?: LayoutRun[]; path?: string;
  style?: string; color?: string; value?: number | string; max?: number; min?: number; values?: number[]; width?: number; label?: string;
  /** checklist and toggles blocks */
  items?: LayoutItem[]; strike_done?: boolean;
  /** number blocks: an icon from another kit beside the digits */
  icon_kit?: string; icon_plate?: string;
}
export interface LayoutButton { id?: string; label: string; style?: string; url?: string; icon?: string; kit?: string; inline?: boolean }
export interface Layout {
  schema?: string; title?: string; about?: string; kind?: string; kit?: string; format?: string;
  blocks?: LayoutBlock[]; buttons?: LayoutButton[][];
}

// ---------------------------------------------------------------- a kit as the site shows it

export interface Kit { slug: string; manifest: KitManifest; ids: KitIds | null; entry: KitsIndexEntry; screens: { file: string; layout: Layout }[] }

/** One custom emoji: its picture (null for an adopted set: the art stays on Telegram), fallback and id. */
/** `still`: a video tile's first view, shown until the video has a frame. */
export interface TileView { src: string | null; emoji: string; id: string | null; adaptive: boolean; video: boolean; still?: string | null }
export interface TileRun extends TileView { kind: "tile"; group: string }
export interface TextRun { kind: "text"; t: string; b?: boolean; i?: boolean; s?: boolean; u?: string }
export type Run = TileRun | TextRun;
export type Line = Run[];

export class KitLayoutError extends Error {}

const setOf = (kit: Kit, key: string) => kit.manifest.sets.find((s) => s.key === key);

/** A tile's URL; with the file's content hash `v` it may be cached for good (next.config.ts). */
export function tileSrc(slug: string, file: string | undefined, v?: string): string | null {
  if (!file || !SLUG_RE.test(slug) || !FILE_RE.test(file)) return null;
  return `${KITS_PUBLIC}/${slug}/${file}${v && /^[0-9a-f]{6,16}$/.test(v) ? `?v=${v}` : ""}`;
}

export function tileId(kit: Kit, setKey: string, index: number): string | null {
  const id = kit.ids?.sets?.[setKey]?.ids?.[index];
  return id === null || id === undefined || id === "" ? null : String(id);
}

export function tileView(kit: Kit, setKey: string, index: number): TileView {
  const s = setOf(kit, setKey);
  const t = s?.tiles[index];
  if (!s || !t) throw new KitLayoutError(`${kit.slug}: no tile ${setKey}:${index}`);
  const view: TileView = { src: tileSrc(kit.slug, t.file, t.v), emoji: t.emoji, id: tileId(kit, setKey, index), adaptive: !!s.adaptive, video: t.format === "video" };
  if (view.video && t.still) view.still = tileSrc(kit.slug, t.still, t.stillV);
  return view;
}

export function partTiles(kit: Kit, part: KitPart): TileView[] {
  const idx = part.tiles ?? Object.values(part.pieces ?? {});
  return idx.map((i) => tileView(kit, part.set, i));
}

export const kitParts = (kit: Kit, kind?: string): KitPart[] =>
  kit.manifest.sets.flatMap((s) => s.parts.map((p) => ({ ...p, set: p.set ?? s.key }))).filter((p) => !kind || p.kind === kind);

/** The published pack of each set: its add link, or null while the kit has no ids.json for it. */
export function packLinks(kit: Kit): { key: string; title: string; adaptive: boolean; count: number; name: string | null; link: string | null }[] {
  return kit.manifest.sets.map((s) => {
    const name = kit.ids?.sets?.[s.key]?.name;
    const ok = typeof name === "string" && SET_NAME_RE.test(name);
    return { key: s.key, title: s.title, adaptive: !!s.adaptive, count: s.tiles.length, name: ok ? name : null, link: ok ? `https://t.me/addemoji/${name}` : null };
  });
}

// ---------------------------------------------------------------- bars as piece lists (emoji_kit.py)

/** Python's round(): halves go to the even neighbour, so a bar here has the pieces the skill picks. */
export function pyRound(x: number): number {
  const f = Math.floor(x);
  const d = x - f;
  if (d > 0.5) return f + 1;
  if (d < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}
const clamp01 = (x: number) => Math.max(0, Math.min(x, 1));

/** A bar `width` emoji long at `max`, as long as value/max in quarters of an emoji. */
export function valuePieces(value: number, max: number, width: number): string[] {
  if (!(max > 0) || width < 1) throw new KitLayoutError("a value bar needs max > 0 and width >= 1");
  let quarters = pyRound(clamp01(value / max) * width * 4);
  if (value > 0 && quarters === 0) quarters = 1;
  if (quarters === 0) return [];
  if (quarters <= 4) return [`solo${quarters}`];
  const n = Math.ceil(quarters / 4);
  return ["start", ...Array<string>(n - 2).fill("mid"), `end${quarters - 4 * (n - 1)}`];
}

/** `width` pieces (2 or more), filled to `fraction` in quarters of an emoji. */
export function progressPieces(fraction: number, width: number): string[] {
  if (width < 2) throw new KitLayoutError("a progress bar is at least 2 emoji wide");
  const quarters = pyRound(clamp01(fraction) * width * 4);
  const edge = quarters ? Math.floor((quarters - 1) / 4) : -1;
  const out: string[] = [];
  for (let i = 0; i < width; i++) {
    const pos = i === 0 ? "start" : i === width - 1 ? "end" : "mid";
    let state = i < edge ? "full" : i === edge ? `q${quarters - 4 * i}` : "empty";
    if (pos === "end" && state === "full") state = "q4";
    out.push(`${pos}.${state}`);
  }
  return out;
}

export function segmentPieces(fraction: number, width: number): string[] {
  const halves = pyRound(clamp01(fraction) * width * 2);
  const on = Math.floor(halves / 2);
  const half = halves % 2;
  return [...Array<string>(on).fill("on"), ...(half ? ["half"] : []), ...Array<string>(Math.max(0, width - on - half)).fill("off")];
}

/** Levels 0..top for chart values between lo and hi (default their own range); halves round up. With `floorOne`
 *  a value above lo never drops to level 0. */
function levels(values: number[], top: number, lo?: number | null, hi?: number | null, floorOne = false): number[] {
  const vals = values.map(Number);
  if (!vals.length || vals.some((v) => !Number.isFinite(v))) throw new KitLayoutError("a chart needs values");
  const a = lo ?? Math.min(...vals);
  const b = hi ?? Math.max(...vals);
  if (b <= a) return vals.map(() => (floorOne ? top : Math.floor(top / 2)));
  return vals.map((v) => {
    const level = Math.floor(((Math.min(Math.max(v, a), b) - a) / (b - a)) * top + 0.5);
    return floorOne && v > a ? Math.max(1, level) : level;
  });
}

/** A column per value, eight heights, scaled to `max` (default the largest value); zero has none. */
export const columnPieces = (values: number[], max?: number | null) => levels(values, 8, 0, max, true).map((l) => `h${l}`);

/** A sparkline's heights at each piece edge. */
export const SPARK_LEVELS = 6;

/** A line through the values: one piece between each pair, so N values make N - 1 emoji. */
export function sparkPieces(values: number[], lo?: number | null, hi?: number | null): string[] {
  if (values.length < 2) throw new KitLayoutError("a sparkline needs two values or more");
  const lv = levels(values, SPARK_LEVELS - 1, lo, hi);
  return lv.slice(1).map((b, i) => `${lv[i]}-${b}`);
}

/** A rating in half stars: 4.4 of 5 is four full stars, a half and none empty. */
export function starPieces(value: number, max = 5): string[] {
  if (!(max >= 1 && max <= 10)) throw new KitLayoutError("a rating has 1-10 stars");
  const halves = pyRound(Math.max(0, Math.min(value, max)) * 2);
  const full = Math.floor(halves / 2);
  const half = halves % 2;
  return [...Array<string>(full).fill("full"), ...(half ? ["half"] : []), ...Array<string>(max - full - half).fill("empty")];
}

const DIGIT_NAMES: Record<string, string> = {
  "+": "plus", "-": "minus", "\u2212": "minus", "%": "percent", ".": "dot", ",": "comma", ":": "colon", $: "dollar", "\u20ac": "euro", "\u20bd": "rouble",
};
const SPACES = new Set([" ", "\u00a0", "\u202f"]);

/** The characters of a big number as digit names; a space stays a space (null), the same width on both lines. */
export function numberPieces(text: string): (string | null)[] {
  return [...String(text)].map((ch) => {
    if (SPACES.has(ch)) return null;
    if (/^[0-9]$/.test(ch)) return ch;
    const name = DIGIT_NAMES[ch];
    if (!name) throw new KitLayoutError(`a big number takes digits, spaces and + - % . , : $ \u20ac \u20bd, not ${JSON.stringify(ch)}`);
    return name;
  });
}

/** The piece names of a bar or chart block: value, progress (and progress-live), segments (and segments-live, whose
 *  next segment pulses), stripes (busy, no known share), stars, columns, spark, ring, delta or divider. */
export function barPieceNames(bar: LayoutBar): string[] {
  const style = bar.style ?? "progress";
  const num = (v: unknown, d: number) => {
    const n = typeof v === "string" && v.trim() ? Number(v) : v;
    return typeof n === "number" && Number.isFinite(n) ? n : d;
  };
  const list = (v: unknown) => (Array.isArray(v) ? v.map(Number) : []);
  if (style === "stars") return starPieces(num(bar.value, 0), Math.trunc(num(bar.max, 5)));
  if (style === "columns") return columnPieces(list(bar.values), bar.max ?? null);
  if (style === "spark") return sparkPieces(list(bar.values), bar.min ?? null, bar.max ?? null);
  if (style === "ring") return [`r${pyRound(clamp01(num(bar.value, 0)) * 8)}`];
  if (style === "delta") {
    const v = num(bar.value, 0);
    return [v > 0 ? "up" : v < 0 ? "down" : "flat"];
  }
  if (style === "checks" || style === "radios" || style === "toggles") throw new KitLayoutError(`${style} go in a checklist or toggles block, not in a bar`);
  const width = Math.min(Math.max(Math.trunc(num(bar.width, style === "value" ? 6 : 8)), 0), 40);
  if (style === "value") return valuePieces(num(bar.value, 0), num(bar.max, 1), width);
  if (style === "progress" || style === "progress-live") return progressPieces(num(bar.value, 0), width);
  if (style === "segments" || style === "segments-live") {
    const names = segmentPieces(num(bar.value, 0), width);
    const next = names.indexOf("off");
    if (style === "segments-live" && next >= 0) names[next] = "live";
    return names;
  }
  if (style === "stripes") {
    const w = Math.max(2, width);
    return ["start", ...Array<string>(w - 2).fill("mid"), "end"];
  }
  return Array<string>(width).fill("rule");
}

export function findBar(kit: Kit, style: string, color?: string): KitPart {
  const hit = kitParts(kit).find((p) => p.style === style && (!color || p.color === color));
  if (!hit) throw new KitLayoutError(`the kit has no ${style} bar${color ? ` in ${color}` : ""}`);
  return hit;
}

export function findIcon(kit: Kit, name: string, plate?: string, kind = "icon"): KitPart {
  const hits = kitParts(kit, kind).filter((p) => p.name === name && (!plate || p.plate === plate));
  if (!hits.length) throw new KitLayoutError(`the kit has no ${kind} ${JSON.stringify(name)}${plate ? ` on ${plate}` : ""}`);
  if (hits.length > 1 && !plate) throw new KitLayoutError(`${JSON.stringify(name)} exists on several plates (${hits.map((p) => p.plate).join(", ")}): name one`);
  return hits[0];
}

// ---------------------------------------------------------------- layouts -> lines (layout_lines)

function textRuns(value: unknown, style: { b?: unknown; i?: unknown; s?: unknown; u?: unknown } = {}): TextRun[] {
  if (value === undefined || value === null || value === "") return [];
  if (typeof value !== "string") throw new KitLayoutError("text in a layout is a string");
  const run: TextRun = { kind: "text", t: value };
  if (style.b) run.b = true;
  if (style.i) run.i = true;
  if (style.s) run.s = true;
  if (typeof style.u === "string" && /^(https?:\/\/|tg:\/\/)/.test(style.u)) run.u = style.u;
  return [run];
}
const space = (): TextRun => ({ kind: "text", t: " " });

/** Markup of an html block (HTML and Rich HTML only) as the plain text it reads as: the site never injects it. */
export function htmlText(html: string): string {
  return html.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

/** Blocks -> lines, as emoji_kit.py lays them out. A "kit" on the layout, a block or a bar names another kit of
 *  the catalog by its slug; any other name means the kit itself. Mosaic blocks point outside the kit folder and
 *  show as a note. */
export function layoutLines(layout: Layout, kit: Kit, kits: Record<string, Kit> = {}): Line[] {
  if (!layout || typeof layout !== "object" || (layout.schema ?? LAYOUT_SCHEMA) !== LAYOUT_SCHEMA || !Array.isArray(layout.blocks ?? [])) {
    throw new KitLayoutError(`a layout is a ${LAYOUT_SCHEMA} object with blocks`);
  }
  const pick = (name?: string) => (name && kits[name]) || kit;
  const tiles = (k: Kit, setKey: string, idx: number[], group: string): TileRun[] =>
    idx.map((i) => ({ kind: "tile", group, ...tileView(k, setKey, i) }));
  const bar = (k: Kit, b: LayoutBar, group: string): TileRun[] => {
    const part = findBar(k, b.style ?? "progress", b.color);
    return tiles(k, part.set, barPieceNames(b).map((n) => {
      const i = part.pieces?.[n];
      if (i === undefined) throw new KitLayoutError(`${part.name} has no piece ${n}`);
      return i;
    }), group);
  };
  const lines: Line[] = [];
  (layout.blocks ?? []).forEach((block, n) => {
    const kind = block.type ?? "item";
    const k = pick(block.kit ?? layout.kit);
    const g = `b${n}`;
    if (n && block.gap !== false) lines.push([]);
    if (kind === "item") {
      if (!block.icon) throw new KitLayoutError(`block ${n + 1}: an item needs an icon`);
      const part = findIcon(k, block.icon, block.plate);
      const icon = tiles(k, part.set, part.tiles ?? [], `${g}i`);
      const title = textRuns(block.title, { b: block.bold, u: block.url });
      const rest: Run[] = block.bar ? bar(pick(block.bar.kit ?? block.kit ?? layout.kit), block.bar, `${g}r`) : [];
      const sub = textRuns(block.subtitle, { i: block.italic });
      if (rest.length && sub.length) rest.push(space());
      rest.push(...sub);
      lines.push([...icon.slice(0, 2), ...(title.length ? [space(), ...title] : [])]);
      lines.push([...icon.slice(2), ...(rest.length ? [space(), ...rest] : [])]);
    } else if (kind === "text") {
      for (const chunk of String(block.text ?? "").split("\n")) lines.push(textRuns(chunk, { b: block.bold, i: block.italic }));
    } else if (kind === "bar" || kind === "chart") {
      const label = textRuns(block.label);
      lines.push([...bar(k, block, g), ...(label.length ? [space(), ...label] : [])]);
    } else if (kind === "divider") {
      lines.push(bar(k, { style: "divider", width: block.width ?? 8 }, g));
    } else if (kind === "inline") {
      if (!block.icon) throw new KitLayoutError(`block ${n + 1}: an inline block needs an icon`);
      const part = findIcon(k, block.icon, undefined, "inline");
      lines.push([...tiles(k, part.set, part.tiles ?? [], g), space(), ...textRuns(block.text, { b: block.bold })]);
    } else if (kind === "line") {
      const row: Run[] = [];
      for (const run of block.runs ?? []) {
        if (run.tile) {
          const [key, index] = String(run.tile).split(":");
          row.push(...tiles(k, key, [Number(index)], g));
        } else if (run.part) {
          const part = kitParts(k).find((p) => p.name === run.part);
          if (!part) throw new KitLayoutError(`no part ${JSON.stringify(run.part)}`);
          const idx = run.piece ? [part.pieces?.[run.piece]] : part.tiles ?? [];
          if (idx.some((i) => i === undefined)) throw new KitLayoutError(`${part.name} has no piece ${run.piece}`);
          row.push(...tiles(k, part.set, idx as number[], g));
        } else {
          row.push(...textRuns(run.text, { b: run.bold, i: run.italic, u: run.url }));
        }
      }
      lines.push(row);
    } else if (kind === "number") {
      // A big number two lines tall: each character's top tile on the first line, its bottom tile on the second.
      const part = findBar(k, "digits", block.plate);
      const rows: Run[][] = [[], []];
      for (const name of numberPieces(String(block.value ?? ""))) {
        if (name === null) {
          rows[0].push(space());
          rows[1].push(space());
          continue;
        }
        (["t", "b"] as const).forEach((half, r) => {
          const i = part.pieces?.[`${name}.${half}`];
          if (i === undefined) throw new KitLayoutError(`${part.name} has no ${name}.${half}`);
          rows[r].push(...tiles(k, part.set, [i], `${g}n`));
        });
      }
      if (block.icon) {
        const ik = pick(block.icon_kit);
        const ip = findIcon(ik, block.icon, block.icon_plate);
        const it = tiles(ik, ip.set, ip.tiles ?? [], `${g}i`);
        rows[0] = [...it.slice(0, 2), space(), ...rows[0]];
        rows[1] = [...it.slice(2), space(), ...rows[1]];
      }
      const title = textRuns(block.title, { b: block.bold ?? true });
      const sub = textRuns(block.subtitle, { i: block.italic });
      lines.push([...rows[0], ...(title.length ? [space(), ...title] : [])]);
      lines.push([...rows[1], ...(sub.length ? [space(), ...sub] : [])]);
    } else if (kind === "checklist" || kind === "toggles") {
      const style = kind === "toggles" ? "toggles" : block.style ?? "checks";
      if (!["checks", "radios", "toggles"].includes(style)) throw new KitLayoutError("a checklist's style is checks or radios");
      const part = findBar(k, style, block.color);
      for (const item of block.items ?? []) {
        const state = item.state || ((item.on ?? item.done) ? "on" : "off");
        const names = style === "toggles" ? [`${state}.l`, `${state}.r`] : [state];
        const idx = names.map((n) => part.pieces?.[n]);
        if (idx.some((i) => i === undefined)) throw new KitLayoutError(`${style} has no state ${JSON.stringify(state)}`);
        const strike = !!block.strike_done && state === "on" && style === "checks";
        lines.push([
          ...tiles(k, part.set, idx as number[], g), space(), ...textRuns(item.text, { b: item.bold, s: strike }),
          ...(item.note ? [space(), ...textRuns(item.note, { i: true })] : []),
        ]);
      }
    } else if (kind === "html") {
      lines.push(textRuns(htmlText(String(block.html ?? ""))));
    } else if (kind === "mosaic") {
      lines.push(textRuns("[an emoji mosaic: not shown here]", { i: true }));
    } else {
      throw new KitLayoutError(`unknown block type ${JSON.stringify(kind)}`);
    }
  });
  return lines;
}

/** What a notification, the chat list or a message stripped of its custom emoji shows. */
export function fallbackText(lines: Line[]): string {
  return lines.map((line) => line.map((r) => (r.kind === "tile" ? r.emoji : r.t)).join("")).join("\n");
}

export const countTiles = (lines: Line[]) => lines.reduce((n, line) => n + line.filter((r) => r.kind === "tile").length, 0);
const utf16 = (text: string) => text.length;

export function messageProblems(lines: Line[]): { code: string; detail: string }[] {
  const out: { code: string; detail: string }[] = [];
  const count = countTiles(lines);
  const text = fallbackText(lines);
  if (count > MAX_MESSAGE_EMOJI) out.push({ code: "TOO_MANY_EMOJI", detail: `${count} custom emoji in one message; clients show at most ${MAX_MESSAGE_EMOJI}: split the screen` });
  if (utf16(text) > MAX_MESSAGE_TEXT) out.push({ code: "MESSAGE_TOO_LONG", detail: `${utf16(text)} characters; sendMessage takes 1-${MAX_MESSAGE_TEXT}` });
  return out;
}

/** A screen for a kit that brings none: its first icons with a value bar, a progress bar, an animated icon, a
 *  divider and an inline glyph, whichever the kit has. */
export function defaultLayout(kit: Kit): Layout {
  const has = (style: string) => kitParts(kit).find((p) => p.style === style && p.color !== "adaptive") ?? kitParts(kit).find((p) => p.style === style);
  const icons = kitParts(kit, "icon").filter((p) => !p.motion && !hasVideo(kit, p));
  const moving = kitParts(kit, "icon").find((p) => p.motion || hasVideo(kit, p));
  const inline = kitParts(kit, "inline")[0];
  const value = has("value");
  const progress = has("progress") ?? has("progress-live");
  const segments = has("segments") ?? has("segments-live");
  const divider = has("divider");
  const blocks: LayoutBlock[] = [];
  const [first, second] = icons;
  if (first) {
    blocks.push({ type: "item", icon: first.name, plate: first.plate, title: humanize(first.name),
      ...(value ? { bar: { style: "value", color: value.color, value: 1500, max: 2000, width: 6 }, subtitle: "1 500" } : { subtitle: "The second line" }) });
  }
  if (second) blocks.push({ type: "item", icon: second.name, plate: second.plate, title: humanize(second.name), subtitle: "A subtitle in plain text" });
  if (moving) {
    blocks.push({ type: "item", icon: moving.name, plate: moving.plate, title: "Working",
      ...(segments ? { bar: { style: segments.style, color: segments.color, value: 0.6, width: 5 }, subtitle: "step 3 of 5" } : { subtitle: "step 3 of 5" }) });
  }
  if (progress) blocks.push({ type: "bar", style: progress.style, color: progress.color, value: 0.62, width: 8, label: "62%" });
  else if (value && !first) blocks.push({ type: "bar", style: "value", color: value.color, value: 1500, max: 2000, width: 6, label: "1 500" });
  if (divider) blocks.push({ type: "divider", width: 8 });
  if (inline) blocks.push({ type: "inline", icon: inline.name, text: `${humanize(inline.name)} in a line of text` });
  // Kits of controls, charts and digits have no icons: show what each part is for.
  const control = (style: string) => kitParts(kit, "control").find((p) => p.style === style && p.color !== "adaptive") ?? kitParts(kit, "control").find((p) => p.style === style);
  const chart = (style: string) => kitParts(kit, "chart").find((p) => p.style === style && p.color !== "adaptive") ?? kitParts(kit, "chart").find((p) => p.style === style);
  const digits = kitParts(kit, "digits").find((p) => p.color !== "none") ?? kitParts(kit, "digits")[0];
  if (digits) blocks.push({ type: "number", plate: digits.color, value: "12:30", title: "Kick-off", subtitle: "two lines tall" });
  const stars = control("stars");
  if (stars) blocks.push({ type: "bar", style: "stars", color: stars.color, value: 4.5, label: "4.5 · 1 240 reviews" });
  const checks = control("checks");
  if (checks) blocks.push({ type: "checklist", color: checks.color, items: [{ text: "Domain and HTTPS", done: true }, { text: "Tested on phones", state: "mixed" }, { text: "Launch post" }] });
  const toggles = control("toggles");
  if (toggles) blocks.push({ type: "toggles", color: toggles.color, items: [{ text: "New orders", on: true }, { text: "Sound at night" }] });
  const radios = control("radios");
  if (radios) blocks.push({ type: "checklist", style: "radios", color: radios.color, items: [{ text: "Daily" }, { text: "Weekly", on: true }] });
  const columns = chart("columns");
  if (columns) blocks.push({ type: "chart", style: "columns", color: columns.color, values: [21, 24, 19, 31, 28, 36, 25], label: "Mon – Sun" });
  const spark = chart("spark");
  if (spark) blocks.push({ type: "chart", style: "spark", color: spark.color, values: [40, 52, 47, 66, 71, 63, 58, 86], label: "last 8 hours" });
  const ring = chart("ring");
  if (ring) blocks.push({ type: "bar", style: "ring", color: ring.color, value: 0.62, label: "Disk · 62%" });
  const delta = chart("delta");
  if (delta) blocks.push({ type: "bar", style: "delta", color: delta.color, value: 12, label: "+12% on last week", gap: !ring });
  if (!blocks.length) blocks.push({ type: "text", text: "This kit has no parts a screen can show." });
  return { schema: LAYOUT_SCHEMA, title: "Sample screen", blocks };
}

export const humanize = (name: string) => {
  const s = name.replace(/[-_]+/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// ---------------------------------------------------------------- text mode per client (CLIENTS)

export interface ClientMetrics { key: string; label: string; short: string; emoji: number; line: number; font: number; dx: number; light: [string, string]; dark: [string, string] }

/** Text mode (a custom emoji beside text) per client, read from their source code in Nov 2026: each emoji
 *  `emoji` px, centred on a line `line` px tall, so on Desktop, Android and iOS the rows of a 2x2 icon overlap
 *  and the web leaves a pixel between them. Android overlaps neighbours by `dx`. Bubble colours are approximate. */
export const CLIENTS: ClientMetrics[] = [
  { key: "desktop", label: "Telegram Desktop, 135%", short: "Desktop", emoji: 27, line: 25, font: 17.5, dx: 0, light: ["#FFFFFF", "#000000"], dark: ["#182533", "#F5F5F5"] },
  { key: "android", label: "Android, 16 dp", short: "Android", emoji: 22.8, line: 19, font: 16, dx: -0.33, light: ["#FFFFFF", "#000000"], dark: ["#1F2936", "#FFFFFF"] },
  { key: "ios", label: "iOS, 17 pt", short: "iOS", emoji: 24, line: 22.7, font: 17, dx: 0, light: ["#FFFFFF", "#000000"], dark: ["#262628", "#FFFFFF"] },
  { key: "web", label: "Web A and Web K, 16 px", short: "Web", emoji: 20, line: 21, font: 16, dx: 0, light: ["#FFFFFF", "#000000"], dark: ["#212121", "#FFFFFF"] },
];

/** The light and dark bubbles the part grids are drawn on (the skill's sheet and compare colours). */
export const BUBBLES = { light: { bg: "#FFFFFF", fg: "#000000" }, dark: { bg: "#182533", fg: "#F5F5F5" } } as const;

export function seamNote(c: Pick<ClientMetrics, "emoji" | "line">): string {
  const lap = c.emoji - c.line;
  return lap > 0 ? `rows overlap ${lap.toFixed(1)} px (${Math.round((lap / c.emoji) * 100)}% of an emoji)` : `rows ${(-lap).toFixed(1)} px apart`;
}

// ---------------------------------------------------------------- catalog facets

export const KIND_LABEL: Record<KitKind, string> = {
  status: "Status & progress", controls: "Controls", charts: "Charts & numbers", brands: "Brand logos", animated: "Animated",
};
export const KINDS = Object.keys(KIND_LABEL) as KitKind[];

const LIBRARY_LABEL: Record<string, string> = {
  builtin: "Built-in", lucide: "Lucide", tabler: "Tabler", phosphor: "Phosphor", iconoir: "Iconoir", heroicons: "Heroicons", "simple-icons": "Simple Icons",
};
export const libraryLabel = (name: string, title?: string) => LIBRARY_LABEL[name] ?? title ?? humanize(name);

/** Plates of the house palette; `brand` takes each logo's colour, `none` is the glyph alone in the text colour. */
export const PLATE_LABEL: Record<string, string> = {
  black: "Black", white: "White", brand: "Brand colour", blue: "Blue", green: "Green", amber: "Amber", red: "Red", mist: "Mist", none: "Text colour",
};
export const PLATE_FILL: Record<string, string> = {
  black: "#0F172A", white: "#FFFFFF", blue: "#155DFC", green: "#00A63E", amber: "#E17100", red: "#E7000B", mist: "#CAD5E2",
};
export const plateLabel = (name: string) => PLATE_LABEL[name] ?? humanize(name);

/** The skill's brand collections (data/emoji/kit-brands.json). */
export const INDUSTRY_LABEL: Record<string, string> = {
  ai: "AI and models", dev: "Developer tools", social: "Messengers and social", pay: "Payments", crypto: "Crypto",
  work: "Work and productivity", platforms: "Platforms and browsers", media: "Music, video, games", shop: "Shopping and travel",
};
export const industryLabel = (key: string) => INDUSTRY_LABEL[key] ?? humanize(key);

const hasVideo = (kit: Kit, p: KitPart) => {
  const s = setOf(kit, p.set);
  return (p.tiles ?? Object.values(p.pieces ?? {})).some((i) => s?.tiles[i]?.format === "video");
};

export const isBrandKit = (kit: Kit) =>
  kit.entry.kinds?.includes("brands") || kit.manifest.library?.name === "simple-icons" || !!kit.manifest.plates?.brand || kitParts(kit).some((p) => p.plate === "brand");

export interface KitFacets {
  kinds: KitKind[]; library: string; libraryTitle: string; license: string; plates: string[]; industries: string[];
  counts: {
    icons: number; animated: number; bars: number; dividers: number; inline: number; pieces: number; controls: number; charts: number; digits: number;
    tiles: number; sets: number;
  };
  published: boolean;
}

export function kitFacets(kit: Kit): KitFacets {
  const parts = kitParts(kit);
  const moving = (p: KitPart) => !!p.motion || hasVideo(kit, p);
  const count = (kind: string) => parts.filter((p) => p.kind === kind).length;
  const icons = parts.filter((p) => p.kind === "icon" && !moving(p)).length;
  // Animated parts are icons (and other pictures) that move; a live bar counts as a bar.
  const animated = parts.filter((p) => !["bar", "divider", "control", "chart", "digits"].includes(p.kind) && moving(p)).length;
  const [bars, dividers, inline, pieces, controls, charts, digits] = ["bar", "divider", "inline", "piece", "control", "chart", "digits"].map(count);
  const brand = isBrandKit(kit);
  // Status & progress: bars, or icons on the status plates (green done, amber waiting, red failed).
  const statusPlates = parts.some((p) => p.kind === "icon" && ["green", "amber", "red"].includes(p.plate ?? ""));
  const derived: KitKind[] = [];
  if (!brand && (bars || dividers || statusPlates)) derived.push("status");
  if (controls) derived.push("controls");
  if (charts || digits) derived.push("charts");
  if (brand) derived.push("brands");
  if (parts.some(moving)) derived.push("animated");
  const kinds = (kit.entry.kinds?.length ? kit.entry.kinds.filter((k) => KINDS.includes(k)) : derived);
  // Plates the kit's pictures stand on: icons, the set icon and big digits ("none" is the text colour).
  const plates = [...new Set(parts.flatMap((p) => (p.kind === "icon" || p.kind === "cover") && p.plate ? [p.plate] : p.kind === "digits" && p.color ? [p.color] : []))];
  const lib = kit.manifest.library ?? { name: "unknown" };
  const links = packLinks(kit);
  return {
    kinds, library: lib.name, libraryTitle: libraryLabel(lib.name, lib.title), license: lib.license ?? "", plates,
    industries: kit.entry.industries ?? (Array.isArray(kit.manifest.collections) ? kit.manifest.collections.filter((c) => typeof c === "string") : []),
    counts: {
      icons, animated, bars, dividers, inline, pieces, controls, charts, digits,
      tiles: kit.manifest.sets.reduce((n, s) => n + s.tiles.length, 0), sets: kit.manifest.sets.length,
    },
    published: links.length > 0 && links.every((l) => l.link),
  };
}

/** The kit's name by purpose from the index; without one, the folder name (the Telegram set title is no name: several
 *  kits share "Brand logos via @hlixli"). */
export const kitTitle = (kit: Kit) => kit.entry.title || humanize(kit.slug);

export function kitSummary(kit: Kit, f: KitFacets = kitFacets(kit)): string {
  if (kit.entry.summary) return kit.entry.summary;
  const c = f.counts;
  const bits = [
    c.icons ? `${c.icons} ${isBrandKit(kit) ? "logos" : "icons"}` : "",
    c.animated ? `${c.animated} animated` : "",
    c.bars ? `${c.bars} bar${c.bars > 1 ? "s" : ""}` : "",
    c.dividers ? "a divider" : "",
    c.inline ? `${c.inline} inline ${isBrandKit(kit) ? "logos" : "glyphs"}` : "",
    c.controls ? `${c.controls} controls` : "",
    c.charts ? `${c.charts} charts` : "",
    c.digits ? `big digits on ${c.digits} plates` : "",
  ].filter(Boolean);
  return `${bits.join(", ")}. ${f.libraryTitle}${f.plates.length ? ` on ${f.plates.map(plateLabel).join(", ").toLowerCase()} plates` : ""}.`;
}

// ---------------------------------------------------------------- checks (the data test and the loader)

/** What is wrong with a kit.json for this site; an empty list means it shows as it should. `exists` checks files. */
export function manifestProblems(m: unknown, exists?: (file: string) => boolean): string[] {
  const out: string[] = [];
  const man = m as KitManifest;
  if (!man || typeof man !== "object" || man.schema !== KIT_SCHEMA) return [`not a ${KIT_SCHEMA} manifest`];
  if (!Array.isArray(man.sets) || !man.sets.length) return ["no sets"];
  const keys = new Set<string>();
  for (const s of man.sets) {
    if (!s || typeof s.key !== "string" || keys.has(s.key)) { out.push(`a set without a unique key`); continue; }
    keys.add(s.key);
    if (!Array.isArray(s.tiles) || !Array.isArray(s.parts)) { out.push(`${s.key}: tiles and parts are lists`); continue; }
    if (s.tiles.length > 200) out.push(`${s.key}: ${s.tiles.length} tiles; a set holds at most 200`);
    s.tiles.forEach((t, i) => {
      if (!t || typeof t.emoji !== "string" || !t.emoji) out.push(`${s.key}:${i} has no fallback emoji`);
      if (t?.file !== undefined) {
        if (!FILE_RE.test(t.file)) out.push(`${s.key}:${i}: ${JSON.stringify(t.file)} is not a tile file in the kit folder`);
        else if (exists && !exists(t.file)) out.push(`${s.key}:${i}: ${t.file} is missing`);
      }
    });
    for (const p of s.parts) {
      const idx = p.tiles ?? Object.values(p.pieces ?? {});
      if (!p.name || !p.kind) out.push(`${s.key}: a part without a name or kind`);
      if (!idx.length) out.push(`${s.key}/${p.name}: no tiles`);
      if (idx.some((i) => !Number.isInteger(i) || i < 0 || i >= s.tiles.length)) out.push(`${s.key}/${p.name}: a tile index outside the set`);
      if (p.set && p.set !== s.key) out.push(`${s.key}/${p.name}: says set ${p.set}`);
    }
  }
  return out;
}

export function idsProblems(ids: unknown, man: KitManifest): string[] {
  const d = ids as KitIds;
  if (!d || typeof d !== "object" || d.schema !== KIT_IDS_SCHEMA || !d.sets || typeof d.sets !== "object") return [`not a ${KIT_IDS_SCHEMA} file`];
  const out: string[] = [];
  for (const [key, entry] of Object.entries(d.sets)) {
    const s = man.sets.find((x) => x.key === key);
    if (!s) { out.push(`ids for ${key}, which kit.json does not have`); continue; }
    if (!SET_NAME_RE.test(entry?.name ?? "")) out.push(`${key}: ${JSON.stringify(entry?.name)} is not a sticker set name`);
    if (!Array.isArray(entry?.ids) || entry.ids.length !== s.tiles.length) out.push(`${key}: ${entry?.ids?.length ?? 0} ids for ${s.tiles.length} tiles`);
  }
  return out;
}
