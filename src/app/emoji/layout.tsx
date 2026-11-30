import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Disclaimer } from "@/components/emoji/disclaimer";
import { SectionTabs } from "@/components/emoji/section-tabs";
import { ThemeToggle } from "@/components/site/theme-toggle";
import "./emoji.css";

// The emoji library has its own shell: Telegram's palette and system font on a plain page, so it
// reads as a tool next to the landing rather than another landing section. Wide screens get the
// width: the content grows to 1760 px and the grids add columns.
export default function EmojiLayout({ children }: { children: ReactNode }) {
  return (
    <div className="tg relative min-h-svh">
      <div className="tg-wallpaper" aria-hidden="true" />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:text-black">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5 2xl:px-8">
        <div className="tg-bar mx-auto flex h-14 max-w-[1760px] items-center gap-2 rounded-2xl px-2 sm:gap-3 sm:px-3">
          <Link href="/" aria-label="Back to telegram-bot-ui" className="tg-cell inline-flex size-10 shrink-0 items-center justify-center gap-1.5 rounded-xl text-sm font-medium sm:w-auto sm:pr-3 sm:pl-2">
            <ArrowLeft aria-hidden="true" className="tg-accent size-[18px]" />
            <span className="hidden sm:inline">telegram-bot-ui</span>
          </Link>
          <span className="hidden h-6 w-px bg-[var(--tg-sep)] sm:block" aria-hidden="true" />
          <Link href="/emoji" className="hidden min-w-0 items-center gap-2.5 rounded-lg font-semibold sm:flex">
            <Image src="/icon.svg" alt="" width={26} height={26} className="rounded-lg" />
            <span className="truncate">Emoji library</span>
          </Link>
          <SectionTabs className="min-w-0 flex-1 sm:hidden" />
          <nav aria-label="Site" className="flex items-center gap-1 text-sm sm:ml-auto">
            <Link href="/emoji/kits" className="tg-cell tg-hint hidden rounded-lg px-2.5 py-1.5 sm:inline">Kits</Link>
            <Link href="/emoji/mosaic" className="tg-cell tg-hint hidden rounded-lg px-2.5 py-1.5 sm:inline">Mosaic maker</Link>
            <Link href="/studio" className="tg-cell tg-hint hidden rounded-lg px-2.5 py-1.5 md:inline">Studio</Link>
            <Link href="/#install" className="tg-cell tg-hint hidden rounded-lg px-2.5 py-1.5 md:inline">Install the skill</Link>
            <ThemeToggle />
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-[1760px] px-3 pt-4 pb-10 sm:px-5 2xl:px-8">{children}</main>
      <footer className="mx-auto max-w-[1760px] px-3 pb-8 sm:px-5 2xl:px-8">
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border-t border-[var(--tg-sep)] px-1 pt-5">
          <Disclaimer className="tg-hint max-w-3xl min-w-0 flex-1 basis-80 opacity-90" />
          <Link href="/" className="tg-cell tg-accent inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full pr-3.5 pl-2.5 text-sm font-medium">
            <ArrowLeft aria-hidden="true" className="size-4" /> Back to telegram-bot-ui
          </Link>
        </div>
      </footer>
    </div>
  );
}
