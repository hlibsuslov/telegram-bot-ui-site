import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { JsonLd } from "@/components/emoji/json-ld";
import { KitCatalog } from "@/components/emoji/kit-catalog";
import { InfoChips } from "@/components/emoji/info-chips";
import { KitShowcase } from "@/components/emoji/kit-screen";
import { getKits, getShowcase } from "@/lib/emoji-kits-data";
import { kitCard, showcaseView } from "@/lib/emoji-kits-view";
import { EMOJI_KIT_DOCS_URL, EMOJI_KITS_PATH, EMOJI_LIBRARY_PATH, EMOJI_MOSAIC_PATH } from "@/lib/emoji-links";
import { emojiBreadcrumbs, emojiMetadata } from "@/lib/emoji-metadata";
import { siteUrl } from "@/lib/site-url";

const TITLE = "Telegram Emoji Kits: icons, bars, switches and charts for bot messages";
const DESCRIPTION =
  "Premium emoji packs made as interface parts: icons that stand beside two lines of text, progress bars, rating stars, switches, mini-charts and big digits. See them in a chat, light and dark, then add the pack to Telegram.";

export const metadata = emojiMetadata(EMOJI_KITS_PATH, TITLE, DESCRIPTION, "website", {
  keywords: ["telegram emoji kit", "premium emoji icons", "telegram progress bar emoji", "custom emoji ui", "telegram bot message design"],
});

/** How a kit is used, in three steps, each with its duck (public/kits-steps, 192 px WebP). */
const STEPS = [
  { title: "Pick a kit", text: "Icons, bars, controls, charts or digits, shown at chat size.", duck: "/kits-steps/pick.webp" },
  { title: "Add it to Telegram", text: "One tap per emoji set, like any emoji pack.", duck: "/kits-steps/add.webp" },
  { title: "Send it from your bot", text: "Copy a part's custom emoji ids or message HTML.", duck: "/kits-steps/send.webp" },
];

/** The kits a layout draws from: its own kit, then any a block or button borrows. */
function layoutKits(layout: { kit?: unknown; blocks?: unknown }): string[] {
  const blocks = Array.isArray(layout.blocks) ? layout.blocks : [];
  const named = [layout.kit, ...blocks.map((b) => (b && typeof b === "object" ? (b as { kit?: unknown }).kit : undefined))];
  return [...new Set(named.filter((k): k is string => typeof k === "string" && !!k))];
}

export default function EmojiKitsPage() {
  const kits = getKits();
  const bySlug = Object.fromEntries(kits.map((k) => [k.slug, k]));
  const cards = kits.map((k) => kitCard(k, bySlug));
  const source = getShowcase();
  const titles = Object.fromEntries(cards.map((k) => [k.slug, k.title]));
  const showcase = showcaseView(source, bySlug).map((entry, i) => ({
    ...entry,
    kits: [...new Set(source[i].screens.flatMap((s) => layoutKits(s.layout)))].filter((k) => titles[k]).map((slug) => ({ slug, title: titles[slug] })),
  }));
  return (
    <>
      <JsonLd value={emojiBreadcrumbs({ name: "Emoji Library", path: EMOJI_LIBRARY_PATH }, { name: "Emoji kits", path: EMOJI_KITS_PATH })} />
      <JsonLd value={{
        "@context": "https://schema.org", "@type": "CollectionPage", name: "Emoji kits", description: DESCRIPTION, url: `${siteUrl()}${EMOJI_KITS_PATH}`,
        hasPart: cards.map((k) => ({ "@type": "CreativeWork", name: k.title, url: `${siteUrl()}${EMOJI_KITS_PATH}/${k.slug}` })),
      }} />

      {/* A short title and the three steps, then the kits; what a kit is and how to make one open from the buttons. */}
      <header className="max-w-3xl px-1 pt-1 lg:pt-4">
        <h1 className="text-[24px] leading-tight font-semibold tracking-tight text-balance sm:text-[32px]">
          Interface parts for Telegram bot messages
        </h1>
        <p className="tg-hint mt-1.5 text-[15px] leading-snug text-pretty">
          Premium emoji packs drawn as UI: icons, progress bars, switches, charts and digits.
        </p>
      </header>

      {/* The three steps, each with its duck: a row on a wide screen, a strip that scrolls sideways on a phone. */}
      <ol aria-label="How a kit is used" className="tg-scroll-x -mx-3 mt-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
        {STEPS.map((s, i) => (
          <li key={s.title} className="kit-panel flex w-[78%] shrink-0 snap-start items-center gap-3 rounded-2xl py-2.5 pr-4 pl-2.5 sm:w-auto">
            <Image src={s.duck} alt="" width={80} height={80} unoptimized priority={i === 0} className="size-16 shrink-0 sm:size-20" />
            <span className="min-w-0">
              <span className="tg-accent block text-[12px] font-semibold tabular-nums">Step {i + 1}</span>
              <span className="block text-[15px] leading-snug font-semibold">{s.title}</span>
              <span className="tg-hint mt-0.5 block text-[13px] leading-snug">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>

      <InfoChips className="mt-3 px-1" items={[
        { label: "What it is", content: (
          <p className="text-[14px] leading-relaxed">
            A kit is a set of premium emoji drawn as UI: icons that stand beside two lines of text, bars that count in quarters, stars,
            switches, mini-charts and big digits. They sit in an ordinary message, so every Telegram app shows them, in light and dark themes.
          </p>
        ) },
        { label: "Make your own", content: (
          <>
            <p className="text-[14px] leading-relaxed">
              Every kit here is drawn by the telegram-bot-ui skill (<code className="font-mono text-[13px]">tgui.py kit make</code>): pick an
              icon library and a plate, preview a screen as each Telegram app lays it out, then publish the sets with your own bot.
              Sending custom emoji in messages needs Telegram Premium or a bot with a Fragment username.
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
              <Link className="tg-accent hover:underline" href="/#install">Install the skill</Link>
              <a className="tg-accent inline-flex items-center gap-1 hover:underline" href={EMOJI_KIT_DOCS_URL}>How kits work <ArrowUpRight aria-hidden="true" className="size-3.5" /></a>
              <Link className="tg-accent hover:underline" href={EMOJI_MOSAIC_PATH}>Make an emoji picture instead</Link>
            </div>
          </>
        ) },
      ]} />

      <section id="kits" aria-labelledby="kits-list" className="mt-6 scroll-mt-24">
        <div className="mb-3 flex items-baseline gap-2 px-1">
          <h2 id="kits-list" className="text-[22px] font-semibold tracking-tight">All kits</h2>
          <span className="tg-hint text-[15px] tabular-nums">{cards.length}</span>
        </div>
        <KitCatalog kits={cards} />
      </section>

      {showcase.length ? (
        <section id="screens" aria-labelledby="kits-screens" className="mt-14 scroll-mt-24">
          <div className="mb-4 max-w-2xl px-1">
            <h2 id="kits-screens" className="text-[22px] font-semibold tracking-tight">In a real message</h2>
            <p className="tg-hint mt-1 text-[15px] leading-relaxed">Whole bot messages built from the kits, as Telegram for Android draws them.</p>
          </div>
          <KitShowcase entries={showcase} />
        </section>
      ) : null}
    </>
  );
}
