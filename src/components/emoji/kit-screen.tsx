"use client";

// Kit screens in a Telegram-like chat: a tg-emoji-layout/v1 file laid out as each client draws text mode (the
// skill's `kit preview`) inside a flat phone frame, with the layout's keyboard under the message. The catalog shows
// a few of them (KitShowcase); each kit page shows its own (KitScreens).
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { ArrowLeftRight, Bot, MessageSquareText, Moon, Rocket, SlidersHorizontal, Star, Sun, TrendingUp, type LucideIcon } from "lucide-react";
import { CLIENTS, kitPath, seamNote, type ClientMetrics } from "@/lib/emoji-kits";
import type { ButtonView, ScreenView } from "@/lib/emoji-kits-view";
import { cn } from "@/lib/utils";
import { KitLines, KitTile } from "./kit-tiles";

export type Tone = "light" | "dark";
const LINK = "#3390EC";
/** The chat around the message: wallpaper, top bar and input bar per theme (flat, no pattern). */
const CHAT = {
  light: { wall: "#DFE6EE", bar: "#FFFFFF", edge: "#CAD5E2", hint: "#62748E", field: "#F1F4F8", button: "rgb(15 23 42 / 0.07)", buttonInk: "#0F172A" },
  dark: { wall: "#0E1621", bar: "#17212B", edge: "rgb(255 255 255 / 0.1)", hint: "#8B9BAB", field: "#0E1621", button: "rgb(255 255 255 / 0.1)", buttonInk: "#FFFFFF" },
} as const;
const STYLED: Record<string, string> = { primary: "#155DFC", success: "#00A63E", danger: "#E7000B" };
const ANDROID = CLIENTS.find((c) => c.key === "android") ?? CLIENTS[0];

function siteDark() {
  return document.documentElement.classList.contains("dark");
}
function onSiteTheme(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/** The site's theme until the visitor picks one. */
export function useTone(): [Tone, (t: Tone) => void] {
  const dark = useSyncExternalStore(onSiteTheme, siteDark, () => false);
  const [picked, setPicked] = useState<Tone | null>(null);
  return [picked ?? (dark ? "dark" : "light"), setPicked];
}

function Keyboard({ rows, tone }: { rows: ButtonView[][]; tone: Tone }) {
  if (!rows.length) return null;
  const c = CHAT[tone];
  return (
    <div className="mt-1 grid gap-1" aria-label="Buttons under the message">
      {rows.map((row, r) => (
        <div key={r} className="grid gap-1" style={{ gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))` }}>
          {row.map((b, i) => {
            const fill = STYLED[b.style];
            return (
              <span key={i} className="flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-[10px] px-2 text-[13px] font-medium"
                style={fill ? { background: fill, color: "#FFFFFF" } : { background: c.button, color: c.buttonInk }}>
                {b.icon ? <KitTile tile={b.icon} size={18} /> : null}
                <span className="truncate">{b.label}</span>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** One message in a flat phone frame: the bot's top bar, the bubble, its keyboard and an input bar. */
export function ChatPhone({ screen, tone, client = ANDROID, caption, className }: {
  screen: ScreenView; tone: Tone; client?: ClientMetrics; caption?: string; className?: string;
}) {
  const c = CHAT[tone];
  const [bg, fg] = client[tone];
  return (
    <figure className={cn("w-full max-w-[380px]", className)}>
      <div className="overflow-hidden rounded-[28px] border" style={{ background: c.wall, borderColor: c.edge, color: fg }}>
        <div className="flex items-center gap-2.5 border-b px-4 py-2.5" style={{ background: c.bar, borderColor: c.edge }}>
          <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full bg-[#155DFC] text-sm font-semibold text-white">B</span>
          <span className="min-w-0 leading-tight">
            <span className="block text-[14px] font-semibold">Your bot</span>
            <span className="block text-[12px]" style={{ color: c.hint }}>bot</span>
          </span>
        </div>
        <div className="flex min-h-[14rem] flex-col justify-end px-2.5 pt-5 pb-2.5">
          <div data-tone={tone} className="kit-bubble max-w-full self-start overflow-x-auto px-3 py-2" style={{ background: bg, color: fg, fontSize: client.font }}>
            <KitLines lines={screen.lines} m={client} link={LINK} />
          </div>
          <Keyboard rows={screen.buttons} tone={tone} />
        </div>
        <div className="border-t px-3 py-2" style={{ background: c.bar, borderColor: c.edge }}>
          <span className="block rounded-full px-3 py-1.5 text-[13px]" style={{ background: c.field, color: c.hint }}>Message</span>
        </div>
      </div>
      {caption ? <figcaption className="tg-hint mt-2 px-2 text-[13px] leading-snug">{caption}</figcaption> : null}
    </figure>
  );
}

export function ToneSwitch({ tone, onChange, label = "Chat theme" }: { tone: Tone; onChange: (t: Tone) => void; label?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="kit-seg inline-flex shrink-0 rounded-xl p-0.5 text-sm">
      {(["light", "dark"] as const).map((t) => (
        <button key={t} type="button" role="radio" aria-checked={tone === t} onClick={() => onChange(t)}
          className="inline-flex h-8 items-center gap-1.5 rounded-[10px] px-3 font-medium transition-colors">
          {t === "light" ? <Sun aria-hidden="true" className="size-4" /> : <Moon aria-hidden="true" className="size-4" />}
          {t === "light" ? "Light" : "Dark"}
        </button>
      ))}
    </div>
  );
}

function Tabs({ labels, value, onChange, label }: { labels: string[]; value: number; onChange: (i: number) => void; label: string }) {
  if (labels.length < 2) return null;
  return (
    <div role="tablist" aria-label={label} className="tg-scroll-x -mx-1 flex min-w-0 gap-1.5 overflow-x-auto px-1">
      {labels.map((l, i) => (
        <button key={`${l}-${i}`} type="button" role="tab" aria-selected={i === value} onClick={() => onChange(i)}
          className={cn("inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm transition-colors",
            i === value ? "border-transparent bg-[var(--tg-text)] font-medium text-[var(--tg-card)]" : "border-[var(--kit-edge)] bg-[var(--tg-card)] hover:border-[var(--tg-hint)]")}>
          {l}
        </button>
      ))}
    </div>
  );
}

/** An icon per showcase scenario, matched on its label; anything else gets a generic one. */
const SCENE_ICONS: [RegExp, LucideIcon][] = [
  [/agent|plan/i, Bot], [/before|after/i, ArrowLeftRight], [/deploy|release|ship/i, Rocket],
  [/review|rating/i, Star], [/setting/i, SlidersHorizontal], [/revenue|sales|chart/i, TrendingUp],
];
function sceneIcon(label: string): LucideIcon {
  return SCENE_ICONS.find(([re]) => re.test(label))?.[1] ?? MessageSquareText;
}
/** The part of a screen title after its colon ("Agent plan: what the credits buy" → "what the credits buy"). */
function sceneHint(screens: ScreenView[]) {
  const t = screens.length === 2 ? "the same message, plain and with kit parts" : screens[0]?.title ?? "";
  const i = t.indexOf(":");
  return i >= 0 ? t.slice(i + 1).trim() : t;
}

export type ShowcaseEntry = { label: string; screens: ScreenView[]; kits: { slug: string; title: string }[] };

/** The catalog's screens: scenarios to pick on the left (a sideways strip on a phone), and the chosen message on a
 *  stage in the chat's wallpaper, with what it shows and the kits it is built from. A before/after pair stands side
 *  by side on wide screens and switches on a phone. */
export function KitShowcase({ entries }: { entries: ShowcaseEntry[] }) {
  const [n, setN] = useState(0);
  const [side, setSide] = useState(1);
  const [tone, setTone] = useTone();
  const entry = entries[n] ?? entries[0];
  if (!entry) return null;
  const pair = entry.screens.length === 2;
  const shown = pair ? entry.screens[side] : entry.screens[0];
  const count = entry.screens.reduce((m, s) => Math.max(m, s.count), 0);
  return (
    <div className="grid min-w-0 gap-3 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-5">
      <div role="tablist" aria-label="Example messages" aria-orientation="vertical"
        className="tg-scroll-x -mx-3 flex gap-2 overflow-x-auto px-3 pb-1 lg:mx-0 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:px-0 lg:pb-0">
        {entries.map((e, i) => {
          const Icon = sceneIcon(e.label);
          const on = i === n;
          return (
            <button key={`${e.label}-${i}`} type="button" role="tab" aria-selected={on} onClick={() => { setN(i); setSide(1); }}
              className={cn("flex shrink-0 items-center gap-2.5 rounded-2xl border py-1.5 pr-3.5 pl-1.5 text-left transition-colors lg:py-2 lg:pr-3 lg:pl-2",
                on ? "border-[var(--tg-accent)] bg-[var(--tg-card)] shadow-[0_0_0_1px_var(--tg-accent)]" : "border-[var(--kit-edge)] bg-[var(--tg-card)] hover:border-[var(--tg-hint)]")}>
              <span aria-hidden="true" className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-[10px] transition-colors lg:size-9",
                on ? "bg-[var(--tg-accent)] text-[var(--tg-accent-ink)]" : "tg-accent bg-[color-mix(in_srgb,var(--tg-accent)_14%,transparent)]")}>
                <Icon className="size-[17px]" strokeWidth={2} />
              </span>
              <span className="min-w-0">
                <span className="block text-[14px] leading-tight font-semibold whitespace-nowrap">{e.label}</span>
                <span className="tg-hint mt-0.5 hidden truncate text-[12.5px] leading-snug lg:block">{sceneHint(e.screens)}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-label={entry.label} className="kit-stage relative min-w-0 overflow-hidden rounded-3xl" data-tone={tone}>
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-3 sm:px-5 sm:pt-4">
          {pair ? (
            <div role="radiogroup" aria-label="Before or after" className="kit-seg inline-flex rounded-xl p-0.5 text-sm xl:hidden">
              {["Before", "After"].map((l, i) => (
                <button key={l} type="button" role="radio" aria-checked={side === i} onClick={() => setSide(i)} className="h-8 rounded-[10px] px-4 font-medium">{l}</button>
              ))}
            </div>
          ) : <span />}
          <ToneSwitch tone={tone} onChange={setTone} />
        </div>

        <div className={cn("grid items-start gap-5 p-3 sm:p-5", pair ? "xl:grid-cols-2" : "xl:grid-cols-[380px_minmax(0,26rem)] xl:justify-center xl:gap-8")}>
          {pair ? entry.screens.map((s, i) => (
            <div key={s.file} className={cn(i !== side && "max-xl:hidden", "mx-auto w-full max-w-[380px]")}>
              <span className={cn("mb-2 inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold",
                i ? "bg-[var(--tg-accent)] text-[var(--tg-accent-ink)]" : "kit-seg tg-hint")}>{i ? "After" : "Before"}</span>
              <ChatPhone screen={s} tone={tone} className="shadow-[0_12px_32px_-16px_rgb(15_23_42/0.35)] rounded-[28px]" />
            </div>
          )) : <ChatPhone screen={shown} tone={tone} className="mx-auto shadow-[0_12px_32px_-16px_rgb(15_23_42/0.35)] rounded-[28px] xl:mx-0" />}

          <div className={cn("kit-panel min-w-0 rounded-2xl p-4", pair ? "xl:col-span-2" : "xl:mt-2")}>
            <h3 className="text-[17px] leading-snug font-semibold">{pair ? (side ? entry.screens[1].title : entry.screens[0].title) : shown.title}</h3>
            {shown.about ? <p className="tg-hint mt-1.5 text-[14px] leading-relaxed text-pretty">{shown.about}</p> : null}
            <p className="mt-3 text-[13px] font-medium tabular-nums">{count} custom emoji in one message</p>
            {entry.kits.length ? (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="tg-hint mr-0.5 text-[13px]">Built from</span>
                {entry.kits.map((k) => (
                  <Link key={k.slug} href={kitPath(k.slug)} className="tg-accent kit-seg inline-flex h-7 items-center rounded-full px-2.5 text-[13px] font-medium hover:underline">
                    {k.title}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

/** A kit page's screens: picker, chat theme, the client whose text mode is drawn, and what notifications show. */
export function KitScreens({ screens }: { screens: ScreenView[] }) {
  const [n, setN] = useState(0);
  const [key, setKey] = useState(ANDROID.key);
  const [tone, setTone] = useTone();
  const screen = screens[n] ?? screens[0];
  const client = CLIENTS.find((c) => c.key === key) ?? ANDROID;
  if (!screen) return null;
  return (
    // A phone sees the tabs, then the chat at once; what the screen shows and the switches follow it.
    <div className="flex min-w-0 flex-col gap-4">
      {screens.length > 1 ? <Tabs labels={screens.map((s) => s.title)} value={n} onChange={setN} label="Screens" /> : null}
      <div className="grid items-start gap-4 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-10">
        <ChatPhone screen={screen} tone={tone} client={client} className="mx-auto lg:mx-0" />
        <div className="flex min-w-0 flex-col gap-3 lg:pt-2">
          <div className="min-w-0 px-1">
            <h3 className="text-[17px] font-semibold">{screen.title}</h3>
            {screen.about ? <p className="tg-hint mt-1 text-[15px] leading-relaxed">{screen.about}</p> : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ToneSwitch tone={tone} onChange={setTone} />
            <div role="radiogroup" aria-label="Telegram app" className="kit-seg inline-grid grid-cols-4 rounded-xl p-0.5 text-sm">
              {CLIENTS.map((c) => (
                <button key={c.key} type="button" role="radio" aria-checked={c.key === key} onClick={() => setKey(c.key)}
                  className="h-8 min-w-0 rounded-[10px] px-2.5 font-medium transition-colors">
                  {c.short}
                </button>
              ))}
            </div>
          </div>
          <p className="tg-hint px-1 text-[13px] leading-snug">
            {screen.count} custom emoji · {client.label}: emoji {client.emoji} px on a {client.line} px line, {seamNote(client)}.
          </p>
          {screen.error ? (
            <p className="rounded-xl border border-[#E17100]/40 px-3 py-2 text-[13px]">This screen could not be laid out ({screen.error}); a sample screen is shown instead.</p>
          ) : null}
          {screen.problems.map((p) => <p key={p.code} className="rounded-xl border border-[#E17100]/40 px-3 py-2 text-[13px]">{p.code}: {p.detail}</p>)}
          <details className="px-1 text-[13px]">
            <summary className="tg-accent cursor-pointer rounded">What notifications and the chat list show</summary>
            <p className="tg-hint mt-1.5">Custom emoji never appear there, nor in a message whose sender may not use them: each tile becomes its fallback.</p>
            <pre className="tg-field mt-2 overflow-x-auto rounded-xl p-3 font-sans whitespace-pre-wrap">{screen.fallback}</pre>
          </details>
        </div>
      </div>
    </div>
  );
}
