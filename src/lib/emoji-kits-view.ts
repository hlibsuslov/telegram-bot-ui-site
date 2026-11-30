// What the kit pages send to the browser: small, serializable views of a kit built on the server from its
// files (emoji-kits.ts), so the client components never see a whole kit.json.
import {
  defaultLayout, fallbackText, countTiles, humanize, isBrandKit, kitFacets, kitParts, kitSummary, kitTitle,
  KitLayoutError, layoutLines, messageProblems, packLinks, partTiles, plateLabel, tileView,
  type Kit, type KitFacets, type KitPart, type Layout, type LayoutBlock, type Line, type TileView,
} from "./emoji-kits";
import brandTitles from "@/content/emoji-brand-titles.json";

/** Simple Icons titles by slug (the skill's data/emoji/kit-brands.json): "Google Gemini", not "Googlegemini". */
const BRAND_TITLES: Record<string, string> = brandTitles;

export interface PartView {
  key: string; name: string; label: string; kind: string; plate?: string; motion?: string; cells: number;
  set: string; setTitle: string; tiles: TileView[];
  /** bars, controls, charts and digits: each tile's piece name */
  pieceNames?: string[];
}
/** A part made of pieces (bar, divider, control, chart, digits) and a few messages built from it. */
export interface PiecesView { key: string; label: string; style: string; color: string; part: PartView; samples: { caption: string; lines: Line[] }[] }
export interface DigitsView extends PiecesView { chars: PartView[] }
export interface ButtonView { label: string; style: string; url: string | null; icon: TileView | null }
export interface ScreenView {
  file: string; title: string; about: string; custom: boolean; error: string | null;
  lines: Line[]; buttons: ButtonView[][]; problems: { code: string; detail: string }[]; fallback: string; count: number;
}
export interface KitView {
  slug: string; title: string; summary: string; facets: KitFacets; seam: number; brand: boolean; adopted: boolean; made: string;
  cover: TileView | null; packs: ReturnType<typeof packLinks>; makeCommand: string | null;
  icons: { plate: string; label: string; parts: PartView[] }[];
  animated: PartView[]; bars: PiecesView[]; dividers: PiecesView[]; controls: PiecesView[]; charts: PiecesView[]; digits: DigitsView[];
  inline: PartView[]; pieces: PartView[];
  screens: ScreenView[];
}
export interface KitCard {
  slug: string; title: string; tagline: string; facets: KitFacets; brand: boolean; seam: number;
  /** whole icons at real size, then up to three assembled lines (a bar, stars and switches, a number) */
  preview: { icons: TileView[][]; lines: Line[] };
  published: boolean;
}

const COLOR_LABEL: Record<string, string> = { blue: "blue", green: "green", amber: "amber", red: "red", adaptive: "text colour", none: "text colour" };
const STYLE_LABEL: Record<string, string> = {
  value: "Value bar", progress: "Progress bar", "progress-live": "Live progress bar", segments: "Segments", "segments-live": "Live segments",
  stripes: "Busy stripes", divider: "Divider", stars: "Rating stars", checks: "Checkboxes", radios: "Radio buttons", toggles: "Toggles",
  columns: "Columns", spark: "Sparkline", ring: "Ring", delta: "Change arrow", digits: "Big digits",
};
const PIECE_KINDS = ["bar", "divider", "control", "chart", "digits"];

export const isMoving = (kit: Kit, p: KitPart) => !!p.motion || partTiles(kit, p).some((t) => t.video);

function partView(kit: Kit, p: KitPart): PartView {
  const set = kit.manifest.sets.find((s) => s.key === p.set);
  const pieces = p.pieces ? Object.keys(p.pieces) : undefined;
  const label = PIECE_KINDS.includes(p.kind)
    ? `${STYLE_LABEL[p.style ?? ""] ?? humanize(p.style ?? p.name)} · ${p.kind === "digits" ? (p.color === "none" ? "text colour" : `${p.color} cards`) : COLOR_LABEL[p.color ?? ""] ?? p.color ?? ""}`
    : p.title ?? (p.source === "simple-icons" ? BRAND_TITLES[p.name] : undefined) ?? humanize(p.name);
  return {
    key: `${p.set}/${p.kind}/${p.name}/${p.plate ?? ""}`, name: p.name, label, kind: p.kind, plate: p.plate, motion: p.motion,
    cells: p.kind === "icon" || p.kind === "cover" ? Math.max(1, p.cells ?? 1) : 1, set: p.set, setTitle: set?.title ?? p.set,
    tiles: partTiles(kit, p), pieceNames: pieces,
  };
}

/** Lines of a few blocks laid out with this kit alone; a block the kit cannot lay out is left out. */
function sample(kit: Kit, caption: string, blocks: LayoutBlock[]): { caption: string; lines: Line[] }[] {
  try {
    const lines = layoutLines({ blocks: blocks.map((b, i) => (i ? { gap: false, ...b } : b)) }, kit);
    return lines.length ? [{ caption, lines }] : [];
  } catch {
    return [];
  }
}

/** Sample messages for a part made of pieces: a few values a message would show, with the number beside them. */
function samples(kit: Kit, p: KitPart): { caption: string; lines: Line[] }[] {
  const c = p.color;
  const s = p.style ?? "";
  const bar = (b: LayoutBlock) => ({ type: "bar", style: s, color: c, ...b });
  switch (s) {
    case "value":
      return [[500, "500"], [1500, "1 500"], [2000, "2 000"]].flatMap(([v, l]) =>
        sample(kit, `${l} of 2 000, 6 emoji at the most`, [bar({ value: v, max: 2000, width: 6, label: String(l) })]));
    case "progress": case "progress-live":
      return [0.25, 0.62, 1].flatMap((v) => sample(kit, `${Math.round(v * 100)}% over 8 emoji`, [bar({ value: v, width: 8, label: `${Math.round(v * 100)}%` })]));
    case "segments":
      return [[0.4, "2 of 5"], [0.7, "3½ of 5"]].flatMap(([v, l]) => sample(kit, `${l} segments`, [bar({ value: v as number, width: 5, label: String(l) })]));
    case "segments-live":
      return sample(kit, "3 of 5 done, the next one pulses", [bar({ value: 0.6, width: 5, label: "step 4 of 5" })]);
    case "stripes":
      return sample(kit, "work with no known share", [bar({ width: 6, label: "working" })]);
    case "divider":
      return sample(kit, "8 emoji wide, between two lines", [{ type: "text", text: "Above the line" }, { type: "divider", width: 8 }, { type: "text", text: "Below the line" }]);
    case "stars":
      return [[4.5, "4.5 · 1 240 reviews"], [3, "3 of 5"]].flatMap(([v, l]) => sample(kit, `${v} of 5 in half stars`, [bar({ value: v as number, label: String(l) })]));
    case "checks":
      return sample(kit, "on, part done (mixed), off; done items can be struck through", [{ type: "checklist", color: c, strike_done: true, items: [
        { text: "Domain and HTTPS", done: true }, { text: "Tested on phones", state: "mixed", note: "iOS done" }, { text: "Launch post" }] }]);
    case "radios":
      return sample(kit, "one choice of several", [{ type: "checklist", style: "radios", color: c, items: [{ text: "Right away" }, { text: "Once a day", on: true }, { text: "Once a week" }] }]);
    case "toggles":
      return sample(kit, "a switch two emoji wide before each setting", [{ type: "toggles", color: c, items: [
        { text: "New orders", on: true }, { text: "Buyer messages", on: true }, { text: "Sound at night" }] }]);
    case "columns":
      return sample(kit, "a column per value, eight heights", [{ type: "chart", style: s, color: c, values: [21, 24, 19, 31, 28, 36, 25], label: "Mon – Sun" }]);
    case "spark":
      return sample(kit, "8 values, 7 pieces joined into one line", [{ type: "chart", style: s, color: c, values: [40, 52, 47, 66, 71, 63, 58, 86], label: "memory, 8 h" }]);
    case "ring":
      return sample(kit, "filled in eighths", [0.25, 0.62, 1].map((v) => bar({ value: v, label: `${Math.round(v * 100)}%` })));
    case "delta":
      return sample(kit, "up, down, flat", [bar({ value: 12, label: "+12%" }), bar({ value: -3, label: "−3%" }), bar({ value: 0, label: "0%" })]);
    case "digits":
      return [
        ...sample(kit, "a number two lines tall", [{ type: "number", plate: c, value: "$184 520", title: "revenue", subtitle: "this week" }]),
        ...sample(kit, "a time", [{ type: "number", plate: c, value: "03:14:27", title: "until launch" }]),
      ];
    default:
      return [];
  }
}

function piecesView(kit: Kit, p: KitPart): PiecesView {
  const part = partView(kit, p);
  return { key: part.key, label: part.label, style: p.style ?? "", color: p.color ?? "", part, samples: samples(kit, p) };
}

/** Big digits: every character as a column of its two tiles (top above bottom), and sample numbers. */
function digitsView(kit: Kit, p: KitPart): DigitsView {
  const base = piecesView(kit, p);
  const names = [...new Set(Object.keys(p.pieces ?? {}).map((n) => n.replace(/\.[tb]$/, "")))];
  const chars = names.flatMap((name) => {
    const t = p.pieces?.[`${name}.t`];
    const b = p.pieces?.[`${name}.b`];
    if (t === undefined || b === undefined) return [];
    return [{ ...base.part, key: `${base.part.key}/${name}`, name, label: name.length === 1 ? name : humanize(name), cells: 1,
      tiles: [tileView(kit, p.set, t), tileView(kit, p.set, b)], pieceNames: [`${name}.t`, `${name}.b`] }];
  });
  return { ...base, chars };
}

function makeCommand(kit: Kit, f: KitFacets): string | null {
  const m = kit.manifest;
  if (m.adopted) return null;
  const plates = f.plates.filter((p) => p !== "none");
  if (isBrandKit(kit)) {
    return f.industries.length ? `tgui.py kit make --collection ${f.industries.join(",")}${plates.length && !plates.every((p) => p === "brand") ? ` --plate ${plates.join(",")}` : ""} --out kit/` : null;
  }
  if (!m.preset || !m.library?.name) return null;
  const iconPlates = kitParts(kit).some((p) => p.kind === "icon") ? plates : [];
  return `tgui.py kit make --preset ${m.preset} --library ${m.library.name}${iconPlates.length ? ` --plate ${iconPlates.join(",")}` : ""} --out kit/`;
}

/** Each screen of the kit as the demo shows it; a kit without one gets a sample screen. */
function screenViews(kit: Kit, kits: Record<string, Kit>): ScreenView[] {
  const sources = kit.screens.length ? kit.screens : [{ file: "", layout: defaultLayout(kit) }];
  return sources.map(({ file, layout }) => screenView(file, layout, kit, kits));
}

/** The catalog's opening screens, each laid out with the kit it belongs to. */
export function showcaseView(entries: { label: string; screens: { path: string; kit: string; layout: Layout }[] }[], kits: Record<string, Kit>) {
  return entries.map((e) => ({ label: e.label, screens: e.screens.map((s) => screenView(s.path, s.layout, kits[s.kit], kits)) }));
}

/** One screen as the demo shows it; a screen the site cannot lay out falls back to the kit's sample screen. */
export function screenView(file: string, source: Layout, kit: Kit, kits: Record<string, Kit>): ScreenView {
  let layout: Layout = source;
  let error: string | null = null;
  let lines: Line[];
  try {
    lines = layoutLines(layout, kit, kits);
  } catch (err) {
    // A screen the site cannot lay out: say why, and show the sample screen instead.
    error = err instanceof KitLayoutError ? err.message : "the layout could not be read";
    layout = defaultLayout(kit);
    lines = layoutLines(layout, kit, kits);
  }
  const icon = (name: string | undefined, kitName: string | undefined) => {
    if (!name) return null;
    const k = (kitName && kits[kitName]) || (layout.kit && kits[layout.kit]) || kit;
    try {
      if (name.includes(":")) { // a piece, e.g. "stars/amber:full"
        const [partName, piece] = [name.slice(0, name.indexOf(":")), name.slice(name.indexOf(":") + 1)];
        const part = kitParts(k).find((p) => p.name === partName);
        const i = part?.pieces?.[piece];
        return part && i !== undefined ? tileView(k, part.set, i) : null;
      }
      const part = kitParts(k, "inline").find((p) => p.name === name);
      return part?.tiles?.length ? tileView(k, part.set, part.tiles[0]) : null;
    } catch {
      return null;
    }
  };
  const buttons = (Array.isArray(layout.buttons) ? layout.buttons : []).filter(Array.isArray).map((row) => row.filter((b) => b && typeof b.label === "string" && !b.inline).map((b) => ({
    label: b.label.slice(0, 64), style: typeof b.style === "string" ? b.style : "",
    url: typeof b.url === "string" && /^(https?:\/\/|tg:\/\/)/.test(b.url) ? b.url : null, icon: icon(b.icon, b.kit),
  }))).filter((row) => row.length);
  return {
    file, title: typeof layout.title === "string" ? layout.title : "Sample screen", about: typeof layout.about === "string" ? layout.about : "",
    custom: !!file && !error, error, lines, buttons, problems: messageProblems(lines), fallback: fallbackText(lines), count: countTiles(lines),
  };
}

export function kitView(kit: Kit, kits: Record<string, Kit> = {}): KitView {
  const f = kitFacets(kit);
  const parts = kitParts(kit);
  const plateOrder = [...Object.keys(kit.manifest.plates ?? {}), ...parts.map((p) => p.plate ?? "")];
  const still = parts.filter((p) => p.kind === "icon" && !isMoving(kit, p));
  const plates = [...new Set(plateOrder.filter((pl) => still.some((p) => (p.plate ?? "") === pl)))];
  const cover = parts.find((p) => p.kind === "cover");
  const brand = isBrandKit(kit);
  const of = (kind: string) => parts.filter((p) => p.kind === kind);
  return {
    slug: kit.slug, title: kitTitle(kit), summary: kitSummary(kit, f), facets: f, seam: kit.manifest.seam ?? 0.11, brand,
    adopted: !!kit.manifest.adopted, made: typeof kit.manifest.made === "string" ? kit.manifest.made : "",
    cover: cover?.tiles?.length ? tileView(kit, cover.set, cover.tiles[0]) : null,
    packs: packLinks(kit), makeCommand: makeCommand(kit, f),
    icons: plates.map((plate) => ({
      plate, label: plate ? (plate === "brand" ? "Brand colours" : `${plateLabel(plate)} plate`) : brand ? "Logos" : "Icons",
      parts: still.filter((p) => (p.plate ?? "") === plate).map((p) => partView(kit, p)),
    })),
    animated: parts.filter((p) => !PIECE_KINDS.includes(p.kind) && isMoving(kit, p)).map((p) => partView(kit, p)),
    bars: of("bar").map((p) => piecesView(kit, p)),
    dividers: of("divider").map((p) => piecesView(kit, p)),
    controls: of("control").map((p) => piecesView(kit, p)),
    charts: of("chart").map((p) => piecesView(kit, p)),
    digits: of("digits").map((p) => digitsView(kit, p)),
    inline: of("inline").map((p) => partView(kit, p)),
    pieces: of("piece").map((p) => partView(kit, p)),
    screens: screenViews(kit, kits),
  };
}

const PREVIEW_ICONS = 4;
const PREVIEW_LOGOS = 5;
const PREVIEW_LINES = 3;

/** Lines that show a kit without icons: a big number, stars and a switch, a chart, else a bar. */
function previewLines(kit: Kit): Line[] {
  const parts = kitParts(kit);
  const first = (kind: string, styles: string[]) => {
    const all = parts.filter((p) => p.kind === kind && styles.includes(p.style ?? ""));
    return all.find((p) => p.color !== "adaptive" && p.color !== "none") ?? all[0];
  };
  const tries: LayoutBlock[][] = [];
  const digits = first("digits", ["digits"]);
  if (digits) tries.push([{ type: "number", plate: digits.color, value: "12:30" }]);
  const stars = first("control", ["stars"]);
  const toggles = first("control", ["toggles"]);
  if (stars || toggles) {
    tries.push([
      ...(stars ? [{ type: "bar", style: "stars", color: stars.color, value: 4.5 }] : []),
      ...(toggles ? [{ type: "toggles", color: toggles.color, gap: false, items: [{ text: "", on: true }] }] : []),
    ]);
  }
  const chart = first("chart", ["columns"]) ?? first("chart", ["spark"]);
  if (chart) tries.push([{ type: "chart", style: chart.style, color: chart.color, values: [21, 24, 19, 31, 28, 36, 25] }]);
  const bar = first("bar", ["progress-live", "progress"]) ?? parts.find((p) => p.kind === "bar") ?? parts.find((p) => p.kind === "divider");
  if (bar) tries.push([{ type: "bar", style: bar.style, color: bar.color, value: bar.style === "value" ? 1500 : 0.62, max: 2000, width: 6 }]);
  for (const blocks of tries) {
    try {
      const lines = layoutLines({ blocks }, kit).filter((l) => l.length);
      if (lines.length) return lines;
    } catch { /* try the next part */ }
  }
  return [];
}

/** Whole icons for a card: the index's "name@plate" list, else different glyphs taking the plates in turn. */
function previewIcons(kit: Kit, wanted: string[] | undefined, max: number): TileView[][] {
  const whole = kitParts(kit, "icon").filter((p) => p.tiles?.length === 4);
  if (wanted?.length) {
    return wanted.flatMap((w) => {
      const [name, plate] = w.split("@");
      const p = whole.find((x) => x.name === name && (!plate || x.plate === plate));
      return p ? [partTiles(kit, p)] : [];
    }).slice(0, max);
  }
  const still = whole.filter((p) => !isMoving(kit, p));
  const pool = still.length ? still : whole;
  const plates = [...new Set(pool.map((p) => p.plate ?? ""))];
  const used = new Set<string>();
  const out: KitPart[] = [];
  for (let i = 0; out.length < max && i < pool.length * plates.length; i++) {
    const plate = plates[out.length % plates.length];
    const next = pool.find((p) => (p.plate ?? "") === plate && !used.has(p.name)) ?? pool.find((p) => !used.has(p.name));
    if (!next) break;
    used.add(next.name);
    out.push(next);
  }
  return out.map((p) => partTiles(kit, p));
}

export function kitCard(kit: Kit, kits: Record<string, Kit> = {}): KitCard {
  const f = kitFacets(kit);
  const brand = isBrandKit(kit);
  const card = kit.entry.card;
  const icons = previewIcons(kit, card?.icons, brand ? PREVIEW_LOGOS : PREVIEW_ICONS);
  let lines: Line[] = [];
  if (Array.isArray(card?.blocks) && card.blocks.length) {
    try {
      lines = layoutLines({ blocks: card.blocks }, kit, kits).filter((l) => l.length);
    } catch {
      lines = [];
    }
  } else if (!icons.length) {
    lines = previewLines(kit);
  }
  return {
    slug: kit.slug, title: kitTitle(kit), tagline: kit.entry.tagline || kitSummary(kit, f), facets: f, brand, seam: kit.manifest.seam ?? 0.11,
    preview: { icons, lines: lines.slice(0, PREVIEW_LINES) }, published: f.published,
  };
}
