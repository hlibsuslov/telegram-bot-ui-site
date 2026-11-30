import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { ChevronDown, ChevronLeft, Plus } from "lucide-react";
import { CopyRow } from "@/components/emoji/copy-row";
import { JsonLd } from "@/components/emoji/json-ld";
import { KitParts } from "@/components/emoji/kit-parts";
import { KitScreens } from "@/components/emoji/kit-screen";
import { KitTile } from "@/components/emoji/kit-tiles";
import { getKit, getKits } from "@/lib/emoji-kits-data";
import { industryLabel, KIND_LABEL, kitPath, PLATE_FILL, plateLabel } from "@/lib/emoji-kits";
import { kitView } from "@/lib/emoji-kits-view";
import { EMOJI_KIT_DOCS_URL, EMOJI_KITS_PATH, EMOJI_LIBRARY_PATH } from "@/lib/emoji-links";
import { emojiBreadcrumbs, emojiMetadata } from "@/lib/emoji-metadata";

// Every kit folder is known at build time; a slug the build did not see is read on request (and 404s when no
// such folder exists). Cache Components needs at least one parameter.
//
// The page reads `params` at the top, so a navigation waits for it: each kit is a prerendered page, so that is
// one fetch of static data, and an unknown slug answers with a real 404 instead of a streamed 200.
export const instant = false;

export function generateStaticParams() {
  const slugs = getKits().map((k) => ({ slug: k.slug }));
  return slugs.length ? slugs : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/emoji/kits/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const kit = getKit(slug);
  if (!kit) return { title: "Emoji kit not found | Telegram Emoji Library", alternates: { canonical: null }, robots: { index: false } };
  const view = kitView(kit);
  return emojiMetadata(kitPath(kit.slug), `${view.title} | Telegram Emoji Kit`, `${view.summary} See every part in light and dark chats.`);
}

type View = ReturnType<typeof kitView>;

/** Library, plates, parts, seam: the facts a bot developer needs, folded away below the pictures. */
function Facts({ view }: { view: View }) {
  const f = view.facets;
  const c = f.counts;
  const plates = (
    <span className="inline-flex flex-wrap gap-x-3 gap-y-1">
      {f.plates.map((p) => (
        <span key={p} className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className={PLATE_FILL[p] ? "inline-block size-3.5 rounded-[5px] border border-[#62748E]/50" : "inline-block size-3.5 rounded-[5px] border border-dashed border-[var(--tg-hint)]"} style={PLATE_FILL[p] ? { background: PLATE_FILL[p] } : undefined} />
          {plateLabel(p)}
        </span>
      ))}
    </span>
  );
  const rows: [string, ReactNode][] = [
    ["For", f.kinds.map((k) => KIND_LABEL[k]).join(", ")],
    ...(f.industries.length ? [["Industries", f.industries.map(industryLabel).join(", ")] as [string, ReactNode]] : []),
    ["Library", `${f.libraryTitle}${f.license ? ` (${f.license})` : ""}`],
    ...(f.plates.length ? [["Plates", plates] as [string, ReactNode]] : []),
    ["Parts", [
      c.icons ? `${c.icons} ${view.brand ? "logos" : "icons"}` : "", c.animated ? `${c.animated} animated` : "", c.bars ? `${c.bars} bars` : "",
      c.dividers ? `${c.dividers} divider${c.dividers > 1 ? "s" : ""}` : "", c.inline ? `${c.inline} inline ${view.brand ? "logos" : "glyphs"}` : "",
      c.controls ? `${c.controls} controls` : "", c.charts ? `${c.charts} charts` : "", c.digits ? `digits on ${c.digits} plates` : "",
      c.pieces ? `${c.pieces} pieces` : "",
    ].filter(Boolean).join(" · ")],
    ["Emoji", `${c.tiles} in ${c.sets} set${c.sets > 1 ? "s" : ""}`],
    ["Seam", `the rows of a 2x2 part overlap by ${Math.round(view.seam * 100)}% of an emoji`],
    ...(view.made ? [["Made", view.made] as [string, ReactNode]] : []),
  ];
  return (
    <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-[14px] sm:grid-cols-[7rem_minmax(0,1fr)]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="tg-hint">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The kit's sets, each with its own Add button: what a visitor came to do. */
function AddPanel({ view }: { view: View }) {
  const published = view.packs.filter((p) => p.link);
  return (
    <section aria-labelledby="add-title" className="kit-panel rounded-2xl p-4 sm:p-5">
      <h2 id="add-title" className="text-[17px] font-semibold">Add to Telegram</h2>
      <p className="tg-hint mt-1 text-[14px] leading-snug">
        {published.length
          ? view.packs.length > 1
            ? `This kit is ${view.packs.length} emoji sets. Each opens in Telegram; add the ones you need.`
            : "The kit is one emoji set; it opens in Telegram."
          : "This kit is not on Telegram yet. Make it with the telegram-bot-ui skill and publish it with your own bot."}
      </p>
      <ul className="tg-sep mt-3">
        {view.packs.map((p) => (
          <li key={p.key} className="flex min-h-14 items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="text-[14px] leading-snug font-medium break-words">{p.adaptive ? "Text-colour set" : view.packs.length > 1 ? `Set ${p.key.replace(/^s/, "")}` : "Emoji set"}</p>
              <p className="tg-hint text-[13px] leading-snug">{p.count} emoji · {p.adaptive ? "takes the text colour, light or dark" : "fixed colours"}</p>
            </div>
            {p.link ? (
              <a href={p.link} target="_blank" rel="noopener noreferrer" aria-label={`Add ${p.title} to Telegram`}
                className="tg-button inline-flex h-9 shrink-0 items-center gap-1 rounded-full pr-4 pl-3 text-sm font-medium">
                <Plus aria-hidden="true" className="size-4" /> Add
              </a>
            ) : null}
          </li>
        ))}
      </ul>
      {!published.length && view.makeCommand ? <a href="#make" className="tg-accent mt-2 inline-block rounded text-[13px] font-medium hover:underline">The make command</a> : null}
    </section>
  );
}

export default async function EmojiKitPage({ params }: PageProps<"/emoji/kits/[slug]">) {
  const { slug } = await params;
  const kit = getKit(slug);
  if (!kit) notFound();
  const kits = Object.fromEntries(getKits().map((k) => [k.slug, k]));
  const view = kitView(kit, kits);
  const published = view.packs.filter((p) => p.link);
  const c = view.facets.counts;
  const what = [
    c.icons ? `${c.icons} ${view.brand ? "logos" : "icons"}` : "", c.animated ? `${c.animated} animated` : "", c.bars ? `${c.bars} bars` : "",
    c.controls ? `${c.controls} controls` : "", c.charts ? `${c.charts} charts` : "", c.digits ? "big digits" : "",
  ].filter(Boolean);
  return (
    <>
      <JsonLd value={emojiBreadcrumbs({ name: "Emoji Library", path: EMOJI_LIBRARY_PATH }, { name: "Emoji kits", path: EMOJI_KITS_PATH }, { name: view.title, path: kitPath(view.slug) })} />
      <Link href={EMOJI_KITS_PATH} className="tg-accent mb-3 inline-flex min-h-9 items-center gap-0.5 rounded px-1 text-[15px]">
        <ChevronLeft aria-hidden="true" className="size-5" /> All kits
      </Link>

      {/* What the kit is, and beside it on a wide screen (below it on a phone) how to add it. */}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
        <header className="min-w-0 px-1">
          <div className="flex items-center gap-3">
            {view.cover ? <KitTile tile={view.cover} size={44} className="rounded-xl" /> : null}
            <h1 className="min-w-0 text-[26px] leading-tight font-semibold tracking-tight text-balance sm:text-[32px]">{view.title}</h1>
          </div>
          <p className="tg-hint mt-3 max-w-2xl text-[15px] leading-relaxed text-pretty sm:text-[16px]">{view.summary}</p>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px]">
            <span>{c.tiles} emoji</span>
            {what.map((w) => <span key={w} className="contents"><span className="tg-hint" aria-hidden="true">·</span><span>{w}</span></span>)}
            <span className="tg-hint" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: published.length ? "#00A63E" : "var(--tg-hint)" }}>
              <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
              {published.length ? "On Telegram" : "Not published"}
            </span>
          </p>
          {view.brand ? (
            <p className="tg-hint mt-4 max-w-2xl border-l-2 border-[#E17100] pl-3 text-[13px] leading-snug">
              The logos in this kit are trademarks of their owners, shown to name those companies&apos; services; no endorsement by, or
              affiliation with, any of them is implied. Use a logo to name the service a line is about (pay with, deployed to, find us on),
              never as your bot&apos;s own identity, and follow each owner&apos;s brand guidelines.
            </p>
          ) : null}
        </header>
        <AddPanel view={view} />
      </div>

      <section id="screen" aria-labelledby="screen-title" className="mt-12 scroll-mt-24">
        <div className="mb-4 max-w-2xl px-1">
          <h2 id="screen-title" className="text-[22px] font-semibold tracking-tight">In a chat</h2>
          <p className="tg-hint mt-1 text-[15px] leading-relaxed">A message built from this kit, drawn as each Telegram app lays out text with custom emoji.</p>
        </div>
        <KitScreens screens={view.screens} />
      </section>

      <section id="parts" aria-labelledby="parts-title" className="mt-14 scroll-mt-24">
        <div className="mb-4 max-w-2xl px-1">
          <h2 id="parts-title" className="text-[22px] font-semibold tracking-tight">Parts</h2>
          <p className="tg-hint mt-1 text-[15px] leading-relaxed">Every part of the kit. Tap one for its emoji, their custom emoji ids and the message HTML.</p>
        </div>
        <KitParts view={view} />
      </section>

      <details id="details" className="group mt-12 scroll-mt-24 border-t border-[var(--tg-sep)] pt-4">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-1 text-lg font-semibold tracking-tight [&::-webkit-details-marker]:hidden">
          Technical details
          <ChevronDown aria-hidden="true" className="tg-hint size-5 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
        </summary>
        <div className="mt-3 grid gap-8 px-1 lg:grid-cols-2">
          <div className="space-y-6">
            <Facts view={view} />
            {view.makeCommand ? (
              <div id="make" className="scroll-mt-24"><CopyRow label={published.length ? "Make it again with the telegram-bot-ui skill" : "Make this kit with the telegram-bot-ui skill, then publish it with your bot"}
                value={view.makeCommand} accessibleLabel="the make command" /></div>
            ) : null}
          </div>
          <div>
            <h3 className="text-[15px] font-semibold">Telegram sets</h3>
            <p className="tg-hint mt-0.5 text-[13px] leading-snug">
              {published.length ? "Each set is a pack of its own; add the ones you need." : "These sets are not published yet, so there is nothing to add for now."}
            </p>
            <ul className="tg-sep mt-2 text-[14px]">
              {view.packs.map((p) => (
                <li key={p.key} className="flex min-h-12 items-center gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] break-words">{p.title}</p>
                    <p className="tg-hint text-[12px]">{p.count} emoji · {p.adaptive ? "repainted in the text colour" : "fixed colours"}</p>
                  </div>
                  {p.link ? <a href={p.link} target="_blank" rel="noopener noreferrer" className="tg-accent shrink-0 rounded text-[13px] font-medium hover:underline">Add</a> : null}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
              <a className="tg-accent underline" href={EMOJI_KIT_DOCS_URL}>How kits work</a>
              <a className="tg-accent underline" href={`/kits/${view.slug}/kit.json`}>kit.json</a>
              <Link className="tg-accent underline" href={EMOJI_KITS_PATH}>All emoji kits</Link>
            </div>
          </div>
        </div>
      </details>
    </>
  );
}
