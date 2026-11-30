"use client";

// The emoji section's three tools as one segmented control: on a phone it takes the header's middle, where the
// desktop shows the title and the text links, so every page can reach the others in one tap.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { EMOJI_KITS_PATH, EMOJI_LIBRARY_PATH, EMOJI_MOSAIC_PATH } from "@/lib/emoji-links";

type Tab = "library" | "kits" | "mosaic";

const LABELS: Record<string, Record<Tab, string>> = {
  "": { library: "Library", kits: "Kits", mosaic: "Mosaic" },
  ru: { library: "Эмодзи", kits: "Наборы", mosaic: "Мозаика" },
  uk: { library: "Емодзі", kits: "Набори", mosaic: "Мозаїка" },
};

function current(path: string): { tab: Tab | null; locale: string } {
  const locale = path.match(/^\/emoji\/(ru|uk)(?=\/|$)/)?.[1] ?? "";
  if (path.startsWith(EMOJI_KITS_PATH)) return { tab: "kits", locale };
  if (/\/mosaic(\/|$)/.test(path)) return { tab: "mosaic", locale };
  if (/^\/emoji(\/(ru|uk))?\/?$/.test(path) || /^\/emoji\/(?!kits|mosaic|custom-emoji-guide|api-docs|ru|uk)[^/]+$/.test(path)) return { tab: "library", locale };
  return { tab: null, locale };
}

export function SectionTabs({ className }: { className?: string }) {
  const { tab, locale } = current(usePathname() ?? "");
  const prefix = locale ? `${EMOJI_LIBRARY_PATH}/${locale}` : EMOJI_LIBRARY_PATH;
  const tabs: { id: Tab; label: string; href: string }[] = [
    { id: "library", label: LABELS[locale].library, href: prefix },
    { id: "kits", label: LABELS[locale].kits, href: EMOJI_KITS_PATH },
    { id: "mosaic", label: LABELS[locale].mosaic, href: locale ? `${prefix}/mosaic` : EMOJI_MOSAIC_PATH },
  ];
  return (
    <nav aria-label="Emoji tools" className={cn("kit-seg flex rounded-xl p-0.5 text-[13px] font-medium", className)}>
      {tabs.map((t) => (
        <Link key={t.id} href={t.href} aria-current={t.id === tab ? "page" : undefined}
          className={cn("flex h-9 min-w-0 flex-1 items-center justify-center rounded-[10px] px-1.5 transition-colors",
            t.id === tab ? "bg-[var(--tg-card)] text-[var(--tg-text)] shadow-[0_0_0_1px_var(--kit-edge)]" : "tg-hint")}>
          <span className="truncate">{t.label}</span>
        </Link>
      ))}
    </nav>
  );
}
