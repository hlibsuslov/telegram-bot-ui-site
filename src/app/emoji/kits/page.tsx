import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { JsonLd } from "@/components/emoji/json-ld";
import { KitCatalog } from "@/components/emoji/kit-catalog";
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

/** How a kit is used, in three steps. */
const STEPS = [
  { title: "Pick a kit", text: "Icons, bars, controls, charts or digits, shown at chat size." },
  { title: "Add it to Telegram", text: "One tap per emoji set, like any emoji pack." },
  { title: "Send it from your bot", text: "Copy a part's custom emoji ids or message HTML." },
];

export default function EmojiKitsPage() {
  const kits = getKits();
  const bySlug = Object.fromEntries(kits.map((k) => [k.slug, k]));
  const cards = kits.map((k) => kitCard(k, bySlug));
  const showcase = showcaseView(getShowcase(), bySlug);
  return (
    <>
      <JsonLd value={emojiBreadcrumbs({ name: "Emoji Library", path: EMOJI_LIBRARY_PATH }, { name: "Emoji kits", path: EMOJI_KITS_PATH })} />
      <JsonLd value={{
        "@context": "https://schema.org", "@type": "CollectionPage", name: "Emoji kits", description: DESCRIPTION, url: `${siteUrl()}${EMOJI_KITS_PATH}`,
        hasPart: cards.map((k) => ({ "@type": "CreativeWork", name: k.title, url: `${siteUrl()}${EMOJI_KITS_PATH}/${k.slug}` })),
      }} />

      {/* What a kit is and how it is used; the kits follow at once, the screens they make after them. */}
      <header className="max-w-3xl px-1 pt-2 lg:pt-6">
        <p className="tg-accent text-[13px] font-semibold">Emoji kits</p>
        <h1 className="mt-1.5 text-[28px] leading-tight font-semibold tracking-tight text-balance sm:text-[36px]">
          Interface parts for Telegram bot messages
        </h1>
        <p className="tg-hint mt-3 max-w-2xl text-[15px] leading-relaxed text-pretty sm:text-[16px]">
          A kit is a set of premium emoji drawn as UI: icons that stand beside two lines of text, bars that count in quarters, stars,
          switches, mini-charts and big digits. They sit in an ordinary message, so every Telegram app shows them, in light and dark themes.
        </p>
      </header>

      <ol className="kit-panel mt-6 grid divide-y divide-[var(--kit-edge)] rounded-2xl sm:grid-cols-3 sm:divide-x sm:divide-y-0" aria-label="How a kit is used">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-3 px-4 py-3 sm:py-4">
            <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--tg-text)] text-[13px] font-semibold text-[var(--tg-card)] tabular-nums">{i + 1}</span>
            <span className="min-w-0">
              <span className="block text-[15px] leading-snug font-semibold">{s.title}</span>
              <span className="tg-hint mt-0.5 block text-[13px] leading-snug">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>

      <section id="kits" aria-labelledby="kits-list" className="mt-10 scroll-mt-24">
        <div className="mb-3 flex items-baseline gap-2 px-1">
          <h2 id="kits-list" className="text-[22px] font-semibold tracking-tight">All kits</h2>
          <span className="tg-hint text-[15px] tabular-nums">{cards.length}</span>
        </div>
        <KitCatalog kits={cards} />
      </section>

      <section id="screens" aria-labelledby="kits-screens" className="mt-14 scroll-mt-24">
        <div className="mb-4 max-w-2xl px-1">
          <h2 id="kits-screens" className="text-[22px] font-semibold tracking-tight">In a real message</h2>
          <p className="tg-hint mt-1 text-[15px] leading-relaxed">
            Screens built from the kits, laid out as Telegram for Android draws them: the icons beside their two lines, the bars and the
            buttons under the message.
          </p>
        </div>
        <KitShowcase entries={showcase} />
      </section>

      <section aria-labelledby="kits-make" className="kit-panel mt-14 max-w-3xl rounded-2xl p-5">
        <h2 id="kits-make" className="text-lg font-semibold tracking-tight">Make your own kit</h2>
        <p className="tg-hint mt-1.5 text-[14px] leading-relaxed">
          Every kit here is drawn by the telegram-bot-ui skill (<code className="font-mono text-[13px]">tgui.py kit make</code>): pick an
          icon library and a plate, preview a screen as each Telegram app lays it out, then publish the sets with your own bot.
          Sending custom emoji in messages needs Telegram Premium or a bot with a Fragment username.
        </p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
          <Link className="tg-accent hover:underline" href="/#install">Install the skill</Link>
          <a className="tg-accent inline-flex items-center gap-1 hover:underline" href={EMOJI_KIT_DOCS_URL}>How kits work <ArrowUpRight aria-hidden="true" className="size-3.5" /></a>
          <Link className="tg-accent hover:underline" href={EMOJI_MOSAIC_PATH}>Make an emoji picture instead</Link>
          <Link className="tg-accent hover:underline" href={EMOJI_LIBRARY_PATH}>Browse the emoji library</Link>
        </div>
      </section>
    </>
  );
}
