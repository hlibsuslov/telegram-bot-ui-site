"use client";

// /emoji/kits: every kit as a card that shows its parts at the size a chat draws them, filtered by what the kit
// is for (Status & progress, Controls, Charts & numbers, Brand logos, Animated) and, under "More filters", by icon
// library, plate and industry. Filters live in the query string (?kind=brands&industry=pay), so a list can be shared.
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ChevronDown, ChevronRight, SlidersHorizontal } from "lucide-react";
import { KIND_LABEL, KINDS, industryLabel, kitPath, plateLabel, type KitKind } from "@/lib/emoji-kits";
import type { KitCard } from "@/lib/emoji-kits-view";
import { cn } from "@/lib/utils";
import { KitLines, KitWhole } from "./kit-tiles";

type Filters = { kind: KitKind | ""; industry: string; library: string; plate: string };
const EMPTY: Filters = { kind: "", industry: "", library: "", plate: "" };
const KEYS = Object.keys(EMPTY) as (keyof Filters)[];
/** A chat at its default text size: whole parts at the size people see them. */
const CHAT = { emoji: 24, line: 22, font: 15 };

const noSubscribe = () => () => {};
let lastSearch = "";
let lastFilters = EMPTY;
function filtersFromUrl(): Filters {
  const search = window.location.search;
  if (search === lastSearch) return lastFilters;
  const q = new URLSearchParams(search);
  const kind = q.get("kind") ?? "";
  lastSearch = search;
  lastFilters = {
    kind: (KINDS as string[]).includes(kind) ? (kind as KitKind) : "",
    industry: (q.get("industry") ?? "").slice(0, 40), library: (q.get("library") ?? "").slice(0, 40), plate: (q.get("plate") ?? "").slice(0, 40),
  };
  return lastFilters;
}

function matches(k: KitCard, f: Filters, skip?: keyof Filters) {
  return (skip === "kind" || !f.kind || k.facets.kinds.includes(f.kind))
    && (skip === "industry" || !f.industry || k.facets.industries.includes(f.industry))
    && (skip === "library" || !f.library || k.facets.library === f.library)
    && (skip === "plate" || !f.plate || k.facets.plates.includes(f.plate));
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string; count: number }[] }) {
  return (
    <label className="kit-panel relative flex h-10 min-w-0 flex-1 basis-40 items-center rounded-xl pl-3 text-sm sm:flex-none sm:basis-auto">
      <span className="tg-hint shrink-0">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-full min-w-0 flex-1 cursor-pointer appearance-none bg-transparent pr-8 pl-1.5 font-medium outline-none sm:w-auto">
        <option value="">All</option>
        {options.filter((o) => o.count || o.value === value).map((o) => <option key={o.value} value={o.value}>{o.label} ({o.count})</option>)}
      </select>
      <ChevronDown aria-hidden="true" className="tg-hint pointer-events-none absolute right-2.5 size-4" />
    </label>
  );
}

/** The kit's parts on a chat-coloured panel: whole icons, then the lines a message would carry. */
function Preview({ kit }: { kit: KitCard }) {
  const { icons, lines } = kit.preview;
  return (
    <div aria-hidden="true" className="kit-chat flex h-36 flex-col justify-center gap-3 overflow-hidden px-5">
      {icons.length ? (
        <div className="flex items-center gap-3">
          {icons.map((tiles, i) => <KitWhole key={i} tiles={tiles} cells={2} size={CHAT.emoji} seam={kit.seam} />)}
        </div>
      ) : null}
      {lines.length ? (
        <div className="min-w-0" style={{ fontSize: CHAT.font }}>
          <KitLines lines={lines} m={CHAT} link="#3390EC" />
        </div>
      ) : null}
    </div>
  );
}

function Card({ kit }: { kit: KitCard }) {
  const href = kitPath(kit.slug);
  const c = kit.facets.counts;
  const what = c.icons ? `${c.icons} ${kit.brand ? "logos" : "icons"}` : c.animated ? `${c.animated} animated` : `${c.tiles} emoji`;
  return (
    <article className="kit-panel group relative flex flex-col overflow-hidden rounded-2xl transition-colors hover:border-[var(--tg-accent)]">
      <Preview kit={kit} />
      <div className="flex flex-1 flex-col gap-1 border-t border-[var(--kit-edge)] p-4">
        <h3 className="flex items-start gap-2 text-[16px] leading-snug font-semibold">
          <Link href={href} className="min-w-0 flex-1 rounded after:absolute after:inset-0 after:rounded-2xl after:content-['']">{kit.title}</Link>
          <ChevronRight aria-hidden="true" className="tg-hint mt-0.5 size-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
        </h3>
        <p className="tg-hint line-clamp-2 text-[14px] leading-snug">{kit.tagline}</p>
        <p className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-3 text-[13px]">
          <span>{what}</span>
          <span className="tg-hint" aria-hidden="true">·</span>
          <span className="tg-hint">{c.sets} {c.sets === 1 ? "set" : "sets"}</span>
          <span className="ml-auto inline-flex items-center gap-1.5 font-medium" style={{ color: kit.published ? "#00A63E" : "var(--tg-hint)" }}>
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
            {kit.published ? "On Telegram" : "Not published"}
          </span>
        </p>
      </div>
    </article>
  );
}

export function KitCatalog({ kits }: { kits: KitCard[] }) {
  const fromUrl = useSyncExternalStore(noSubscribe, filtersFromUrl, () => EMPTY);
  const [picked, setPicked] = useState<Filters | null>(null);
  const f = picked ?? fromUrl;
  const [more, setMore] = useState(false);
  const setAll = (next: Filters) => {
    setPicked(next);
    const q = new URLSearchParams();
    for (const k of KEYS) if (next[k]) q.set(k, next[k]);
    const search = q.toString();
    window.history.replaceState(window.history.state, "", search ? `?${search}` : window.location.pathname);
  };
  const set = (key: keyof Filters, value: string) => {
    const next = { ...f, [key]: value } as Filters;
    if (key === "kind" && value && value !== "brands") next.industry = "";
    setAll(next);
  };

  const options = useMemo(() => {
    const count = (skip: keyof Filters, test: (k: KitCard) => boolean) => kits.filter((k) => matches(k, f, skip) && test(k)).length;
    const uniq = (pick: (k: KitCard) => string[]) => [...new Set(kits.flatMap(pick))];
    return {
      kinds: KINDS.map((k) => ({ value: k, label: KIND_LABEL[k], count: count("kind", (x) => x.facets.kinds.includes(k)) })),
      industries: uniq((k) => k.facets.industries).map((v) => ({ value: v, label: industryLabel(v), count: count("industry", (x) => x.facets.industries.includes(v)) })),
      libraries: uniq((k) => [k.facets.library]).map((v) => ({ value: v, label: kits.find((k) => k.facets.library === v)?.facets.libraryTitle ?? v, count: count("library", (x) => x.facets.library === v) })),
      plates: uniq((k) => k.facets.plates).map((v) => ({ value: v, label: plateLabel(v), count: count("plate", (x) => x.facets.plates.includes(v)) })),
    };
  }, [kits, f]);
  const shown = kits.filter((k) => matches(k, f));
  const all = kits.filter((k) => matches(k, f, "kind")).length;
  const secondary = !!(f.industry || f.library || f.plate);
  const open = more || secondary;
  const chips = [{ value: "", label: "All", count: all }, ...options.kinds.filter((o) => o.count || o.value === f.kind)];

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div role="radiogroup" aria-label="What the kit is for" className="tg-scroll-x -ml-3 flex min-w-0 flex-1 gap-1.5 overflow-x-auto pl-3">
            {chips.map((o) => (
              <button key={o.value || "all"} type="button" role="radio" aria-checked={f.kind === o.value} onClick={() => set("kind", o.value)}
                className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors",
                  f.kind === o.value ? "border-transparent bg-[var(--tg-text)] font-medium text-[var(--tg-card)]" : "border-[var(--kit-edge)] bg-[var(--tg-card)] hover:border-[var(--tg-hint)]")}>
                {o.label} <span className={cn("tabular-nums", f.kind === o.value ? "opacity-70" : "tg-hint")}>{o.count}</span>
              </button>
            ))}
          </div>
          <button type="button" aria-expanded={open} aria-controls="kit-more-filters" onClick={() => setMore(!open)}
            className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--kit-edge)] bg-[var(--tg-card)] px-3 text-sm", secondary && "tg-accent font-medium")}>
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            <span className="max-sm:sr-only">Filters</span>
          </button>
        </div>
        {open ? (
          <div id="kit-more-filters" className="flex flex-wrap gap-2">
            {options.industries.length && (!f.kind || f.kind === "brands") ? (
              <Select label="Industry" value={f.industry} onChange={(v) => set("industry", v)} options={options.industries} />
            ) : null}
            <Select label="Library" value={f.library} onChange={(v) => set("library", v)} options={options.libraries} />
            <Select label="Plate" value={f.plate} onChange={(v) => set("plate", v)} options={options.plates} />
            {secondary ? (
              <button type="button" onClick={() => setAll({ ...f, industry: "", library: "", plate: "" })} className="tg-cell tg-accent h-10 rounded-xl px-3 text-sm font-medium">Clear</button>
            ) : null}
          </div>
        ) : null}
      </div>

      <p aria-live="polite" className="sr-only">{shown.length === 1 ? "1 kit" : `${shown.length} kits`} shown</p>
      {shown.length ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
          {shown.map((k) => <Card key={k.slug} kit={k} />)}
        </div>
      ) : (
        <div className="kit-panel rounded-2xl px-4 py-10 text-center text-sm">
          <p className="tg-hint">{kits.length ? "No kit matches these filters." : "No kits yet."}</p>
          {kits.length ? <button type="button" onClick={() => setAll(EMPTY)} className="tg-accent mt-2 rounded text-sm font-medium hover:underline">Show all kits</button> : null}
        </div>
      )}
    </div>
  );
}
