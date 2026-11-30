"use client";

// A row of buttons, each opening its explanation under the row; one is open at a time. The panels stay in the
// HTML while closed (`hidden`), so the text is still read by search engines and in-page search.
import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function InfoChips({ items, className }: { items: { label: string; content: ReactNode }[]; className?: string }) {
  const [open, setOpen] = useState(-1);
  const id = useId();
  return (
    <div className={className}>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item, i) => (
          <button key={item.label} type="button" aria-expanded={open === i} aria-controls={`${id}-${i}`} onClick={() => setOpen(open === i ? -1 : i)}
            className={cn("kit-panel inline-flex h-8 shrink-0 items-center gap-1 rounded-full pr-2.5 pl-3 text-[13px] font-medium transition-colors",
              open === i ? "tg-accent" : "hover:bg-[var(--tg-cell-hover)]")}>
            {item.label}
            <ChevronDown aria-hidden="true" className={cn("size-3.5 transition-transform motion-reduce:transition-none", open === i ? "rotate-180" : "tg-hint")} />
          </button>
        ))}
      </div>
      {items.map((item, i) => (
        <div key={item.label} id={`${id}-${i}`} role="region" aria-label={item.label} hidden={open !== i} className="kit-panel mt-3 max-w-3xl rounded-2xl p-4 sm:p-5">
          {item.content}
        </div>
      ))}
    </div>
  );
}
