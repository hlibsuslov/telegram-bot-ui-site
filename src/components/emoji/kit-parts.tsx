"use client";

// The parts of a kit page: icons drawn whole, sample bars assembled from their pieces, dividers, inline glyphs
// and animated parts, each on a light and a dark bubble. A tap on a part opens it large with its tiles, their
// fallback emoji and, once the kit is published, their custom emoji ids.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy, X } from "lucide-react";
import { BUBBLES } from "@/lib/emoji-kits";
import type { DigitsView, KitView, PartView, PiecesView } from "@/lib/emoji-kits-view";
import { cn } from "@/lib/utils";
import { useTone } from "./kit-screen";
import { KitLines, KitTile, KitWhole } from "./kit-tiles";
import { copy } from "./saved";

type Tone = "light" | "dark";
type Show = "both" | Tone;
const LINK = "#3390EC";
/** A phone's text size: the part grids draw every emoji as a chat at default size does. */
const PHONE = { emoji: 22, line: 20, font: 15 };

/** The parts on a light bubble, a dark one, or both side by side (wide screens only). */
function Bubbles({ show, children, className }: { show: Show; children: (tone: Tone) => ReactNode; className?: string }) {
  const tones: Tone[] = show === "both" ? ["light", "dark"] : [show];
  return (
    <div className={cn("grid grid-cols-1 gap-3", show === "both" && "lg:grid-cols-2")}>
      {tones.map((tone, i) => (
        <div key={tone} data-tone={tone} className={cn("kit-bubble min-w-0 p-2.5", show === "both" && i > 0 && "max-lg:hidden", className)} style={{ background: BUBBLES[tone].bg, color: BUBBLES[tone].fg }}>
          <p className="sr-only">{tone === "light" ? "Light theme" : "Dark theme"}</p>
          {children(tone)}
        </div>
      ))}
    </div>
  );
}

function Section({ id, title, hint, count, children }: { id: string; title: string; hint: string; count?: number; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24">
      <div className="mb-3 max-w-3xl px-1">
        <h3 id={`${id}-title`} className="text-[17px] font-semibold">{title}{count ? <span className="tg-hint ml-2 text-[14px] font-normal tabular-nums">{count}</span> : null}</h3>
        <p className="tg-hint mt-0.5 text-[14px] leading-snug">{hint}</p>
      </div>
      {children}
    </section>
  );
}

/** One part in a grid: the part whole above its name, a 44 px tap target at least. */
function PartButton({ part, seam, onOpen, size = PHONE.emoji }: { part: PartView; seam: number; onOpen: (p: PartView) => void; size?: number }) {
  return (
    <li>
      <button type="button" onClick={() => onOpen(part)} aria-label={`${part.label}${part.plate ? `, ${part.plate} plate` : ""}: open`}
        className="flex min-h-11 w-full flex-col items-center gap-1.5 rounded-xl px-1 pt-2 pb-1.5 transition-colors hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)]">
        <KitWhole tiles={part.tiles} cells={part.cells} size={size} seam={seam} motion={part.motion} />
        <span className="line-clamp-2 w-full text-center text-[12px] leading-tight opacity-75">{part.label}</span>
      </button>
    </li>
  );
}

function PartGrid({ parts, seam, show, onOpen, size }: { parts: PartView[]; seam: number; show: Show; onOpen: (p: PartView) => void; size?: number }) {
  return (
    <Bubbles show={show}>
      {() => (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-0.5">
          {parts.map((p) => <PartButton key={p.key} part={p} seam={seam} onOpen={onOpen} size={size} />)}
        </ul>
      )}
    </Bubbles>
  );
}

/** A part made of pieces (bar, divider, control, chart, digits): sample messages built from it, on both bubbles.
 *  The "pieces" button opens every piece with its fallback and id. */
function PiecesBlock({ view, show, onOpen, extra }: { view: PiecesView; show: Show; onOpen: (p: PartView) => void; extra?: (tone: Tone) => ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-2 px-1">
        <h3 className="text-[15px] font-medium">{view.label}</h3>
        <button type="button" onClick={() => onOpen(view.part)} aria-label={`${view.label}: open its ${view.part.tiles.length} pieces`}
          className="tg-accent ml-auto inline-flex min-h-9 items-center rounded px-1 text-[13px] hover:underline">
          {view.part.tiles.length} {view.part.tiles.length === 1 ? "piece" : "pieces"}
        </button>
      </div>
      <Bubbles show={show}>
        {(tone) => (
          <div className="grid gap-2.5 overflow-x-auto px-1" style={{ fontSize: PHONE.font }}>
            {view.samples.map((s, i) => (
              <div key={i}>
                <KitLines lines={s.lines} m={PHONE} link={LINK} />
                <p className="mt-0.5 text-[11px] opacity-60">{s.caption}</p>
              </div>
            ))}
            {extra?.(tone)}
          </div>
        )}
      </Bubbles>
    </div>
  );
}

function DigitsBlock({ view, seam, show, onOpen }: { view: DigitsView; seam: number; show: Show; onOpen: (p: PartView) => void }) {
  return (
    <PiecesBlock view={view} show={show} onOpen={onOpen} extra={() => (
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-0.5" aria-label="Characters">
        {view.chars.map((c) => (
          <li key={c.key}>
            <button type="button" onClick={() => onOpen(c)} aria-label={`${c.label}: open`}
              className="flex min-h-11 w-full flex-col items-center gap-1 rounded-xl py-1.5 transition-colors hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)]">
              <KitWhole tiles={c.tiles} cells={1} size={PHONE.emoji} seam={seam} />
              <span className="text-[11px] opacity-70">{c.label}</span>
            </button>
          </li>
        ))}
      </ul>
    )} />
  );
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-label={`Copy ${label}`}
      onClick={async () => { if (await copy(value)) { setDone(true); setTimeout(() => setDone(false), 1500); } }}
      className="tg-cell inline-flex size-9 shrink-0 items-center justify-center rounded-xl">
      {done ? <Check aria-hidden="true" className="size-4 text-[#00A63E]" /> : <Copy aria-hidden="true" className="tg-hint size-4" />}
    </button>
  );
}

/** The message HTML of a part: a 2x2 icon is two rows, so its two halves stand on two lines. */
function partHtml(part: PartView): string | null {
  if (!part.tiles.every((t) => t.id)) return null;
  const tag = (i: number) => `<tg-emoji emoji-id="${part.tiles[i].id}">${part.tiles[i].emoji}</tg-emoji>`;
  const rows: string[] = [];
  for (let r = 0; r * part.cells < part.tiles.length; r++) {
    rows.push(part.tiles.slice(r * part.cells, (r + 1) * part.cells).map((_, c) => tag(r * part.cells + c)).join(""));
  }
  return rows.join("\n");
}

function PartDialog({ part, seam, published, onClose }: { part: PartView | null; seam: number; published: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (part && !d.open) d.showModal();
    if (!part && d.open) d.close();
  }, [part]);
  const html = part ? partHtml(part) : null;
  // Pieces stand in a row; one character of big digits is drawn whole, top tile above the bottom one.
  const strip = part ? ["bar", "divider", "control", "chart", "digits"].includes(part.kind) && !(part.pieceNames?.length === 2 && part.pieceNames[0].endsWith(".t")) : false;
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} aria-labelledby="kit-part-title"
      className="kit-panel m-auto max-h-[min(40rem,90svh)] w-[min(32rem,calc(100vw-1.5rem))] rounded-3xl p-0 text-[var(--tg-text)] backdrop:bg-black/50">
      {part ? (
        <div className="p-4">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <h2 id="kit-part-title" className="text-lg font-semibold">{part.label}</h2>
              <p className="tg-hint text-[13px]">
                {[part.kind, part.plate ? `${part.plate} plate` : "", part.motion ? `motion: ${part.motion}` : "", `set ${part.set}`].filter(Boolean).join(" · ")}
              </p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="tg-cell -mt-1 -mr-1 inline-flex size-10 items-center justify-center rounded-full">
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(["light", "dark"] as const).map((tone) => (
              <div key={tone} data-tone={tone} className="kit-bubble flex min-h-28 items-center justify-center overflow-x-auto p-3" style={{ background: BUBBLES[tone].bg, color: BUBBLES[tone].fg }}>
                {strip
                  ? <span className="flex flex-wrap justify-center gap-1">{part.tiles.map((t, i) => <KitTile key={i} tile={t} size={28} motion={part.motion} />)}</span>
                  : <KitWhole tiles={part.tiles} cells={part.cells} size={part.cells > 1 ? 48 : 64} seam={seam} motion={part.motion} />}
              </div>
            ))}
          </div>
          <h3 className="mt-4 mb-1 text-[13px] font-medium">Tiles</h3>
          <ol className="tg-sep max-h-60 overflow-y-auto rounded-xl text-[13px]">
            {part.tiles.map((t, i) => (
              <li key={i} className="flex min-h-11 items-center gap-2.5 py-1">
                <span className="tg-hint w-14 shrink-0 truncate tabular-nums">{part.pieceNames?.[i] ?? `#${i + 1}`}</span>
                <span className="w-6 shrink-0 text-center">{t.emoji}</span>
                {t.id ? (
                  <>
                    <code className="min-w-0 flex-1 truncate font-mono">{t.id}</code>
                    <CopyButton value={t.id} label={`custom emoji ID ${t.id}`} />
                  </>
                ) : <span className="tg-hint flex-1">{t.video ? "video tile" : t.adaptive ? "text colour" : "fixed colour"}</span>}
              </li>
            ))}
          </ol>
          {html ? (
            <div className="mt-3 flex items-center gap-2">
              <p className="tg-hint min-w-0 flex-1 text-[13px]">Message HTML ({part.cells > 1 ? "two lines, the icon's two rows" : "one line"})</p>
              <CopyButton value={html} label="message HTML" />
            </div>
          ) : (
            <p className="tg-hint mt-3 text-[13px]">{published ? "Some tiles have no id yet." : "Custom emoji ids appear here once the kit is published."} The fallback emoji is what notifications show.</p>
          )}
        </div>
      ) : null}
    </dialog>
  );
}

export function KitParts({ view }: { view: KitView }) {
  const [siteTone] = useTone();
  const [picked, setShow] = useState<Show | null>(null);
  const show = picked ?? siteTone;
  const [open, setOpen] = useState<PartView | null>(null);
  const brand = view.brand;
  const sections = [
    ...view.icons.map((g, i) => ({ id: `icons-${g.plate || i}`, label: view.icons.length > 1 ? g.label : brand ? "Logos" : "Icons" })),
    view.animated.length ? { id: "animated", label: "Animated" } : null,
    view.bars.length ? { id: "bars", label: "Bars" } : null,
    view.dividers.length ? { id: "dividers", label: "Dividers" } : null,
    view.controls.length ? { id: "controls", label: "Controls" } : null,
    view.charts.length ? { id: "charts", label: "Charts" } : null,
    view.digits.length ? { id: "digits", label: "Digits" } : null,
    view.inline.length ? { id: "inline", label: "Inline" } : null,
    view.pieces.length ? { id: "pieces", label: "Pieces" } : null,
  ].filter((s): s is { id: string; label: string } => !!s);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {sections.length > 1 ? (
          <nav aria-label="Parts" className="tg-scroll-x -mx-3 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:px-0">
            {sections.map((s) => <a key={s.id} href={`#${s.id}`} className="inline-flex h-9 shrink-0 items-center rounded-full border border-[var(--kit-edge)] bg-[var(--tg-card)] px-3.5 text-sm hover:border-[var(--tg-hint)]">{s.label}</a>)}
          </nav>
        ) : <div className="flex-1" />}
        <div role="radiogroup" aria-label="Bubbles" className="kit-seg inline-flex shrink-0 self-start rounded-xl p-0.5 text-sm">
          {(["light", "dark", "both"] as const).map((s) => (
            <button key={s} type="button" role="radio" aria-checked={show === s} onClick={() => setShow(s)}
              className={cn("h-8 rounded-[10px] px-3 font-medium transition-colors", s === "both" && "max-lg:hidden")}>
              {{ light: "Light", dark: "Dark", both: "Side by side" }[s]}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-10">
        {view.icons.map((g, i) => (
          <Section key={g.plate || i} id={`icons-${g.plate || i}`} count={g.parts.length}
            title={view.icons.length > 1 ? `${brand ? "Logos" : "Icons"} · ${g.label}` : brand ? "Logos" : "Icons"}
            hint={`Four emoji each: the top half starts a line, the bottom half the next, so the ${brand ? "logo" : "icon"} stands beside two lines of text. Drawn whole here.`}>
            <PartGrid parts={g.parts} seam={view.seam} show={show} onOpen={setOpen} />
          </Section>
        ))}
        {view.animated.length ? (
          <Section id="animated" title="Animated" count={view.animated.length}
            hint="Video tiles cut together, so they share one frame rate and start in step. One per screen, for a live state; edit the message to a still icon when it ends.">
            <PartGrid parts={view.animated} seam={view.seam} show={show} onOpen={setOpen} size={28} />
          </Section>
        ) : null}
        {view.bars.length ? (
          <Section id="bars" title="Bars" count={view.bars.length}
            hint="A row of pieces that counts in quarters of an emoji. Each bar here is assembled from the kit's pieces as a message lays it out.">
            <div className="space-y-5">{view.bars.map((b) => <PiecesBlock key={b.key} view={b} show={show} onOpen={setOpen} />)}</div>
          </Section>
        ) : null}
        {view.dividers.length ? (
          <Section id="dividers" title="Dividers" hint="One thin piece repeated: a line between blocks of a message.">
            <div className="space-y-5">{view.dividers.map((b) => <PiecesBlock key={b.key} view={b} show={show} onOpen={setOpen} />)}</div>
          </Section>
        ) : null}
        {view.controls.length ? (
          <Section id="controls" title="Controls" count={view.controls.length}
            hint="Ratings in half stars, checkboxes, radio buttons and toggles two emoji wide. They only show a state: each still needs a keyboard button to change it.">
            <div className="space-y-5">{view.controls.map((b) => <PiecesBlock key={b.key} view={b} show={show} onOpen={setOpen} />)}</div>
          </Section>
        ) : null}
        {view.charts.length ? (
          <Section id="charts" title="Charts" count={view.charts.length}
            hint="Columns in eight heights, a sparkline whose pieces join into one line, a ring filled in eighths and a change arrow, scaled from the values a message gives.">
            <div className="space-y-5">{view.charts.map((b) => <PiecesBlock key={b.key} view={b} show={show} onOpen={setOpen} />)}</div>
          </Section>
        ) : null}
        {view.digits.length ? (
          <Section id="digits" title="Big digits" count={view.digits.length}
            hint="Each character is two emoji stacked: its top half on one line, its bottom half on the next, like a 2x2 icon. Tap a character for its tiles.">
            <div className="space-y-5">{view.digits.map((d) => <DigitsBlock key={d.key} view={d} seam={view.seam} show={show} onOpen={setOpen} />)}</div>
          </Section>
        ) : null}
        {view.inline.length ? (
          <Section id="inline" title="Inline glyphs" count={view.inline.length}
            hint="One emoji in the text colour, drawn white and repainted by Telegram: it reads in light and dark themes.">
            <Bubbles show={show}>
              {(tone) => (
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-0.5" style={{ fontSize: PHONE.font }}>
                  {view.inline.map((p) => (
                    <li key={p.key}>
                      <button type="button" onClick={() => setOpen(p)} aria-label={`${p.label}: open`}
                        className="flex min-h-11 w-full items-center gap-1.5 rounded-xl px-2 text-left transition-colors hover:bg-[color-mix(in_srgb,currentColor_8%,transparent)]">
                        {p.tiles[0] ? <KitTile tile={p.tiles[0]} size={PHONE.emoji} group={`${tone}-${p.key}`} /> : null}
                        <span className="truncate">{p.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Bubbles>
          </Section>
        ) : null}
        {view.pieces.length ? (
          <Section id="pieces" title="Pieces" count={view.pieces.length} hint="Single emoji of the set, in its order.">
            <PartGrid parts={view.pieces} seam={view.seam} show={show} onOpen={setOpen} />
          </Section>
        ) : null}
      </div>
      <PartDialog part={open} seam={view.seam} published={view.facets.published} onClose={() => setOpen(null)} />
    </div>
  );
}
