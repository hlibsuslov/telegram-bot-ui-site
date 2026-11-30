"use client";

// How a kit's custom emoji are drawn on the site. A part of several tiles (a 2x2 icon, a big digit) and a run of
// neighbouring tiles in a line are drawn into one canvas at the device's resolution, each tile on whole device
// pixels: no hairline of the background between two pictures, no tile covering a pixel of its neighbour, and the
// rows of a part meet at the kit's own seam, the join the tiles were cut for. An adaptive tile (needs_repainting)
// is painted in the text colour, as Telegram repaints it, video tiles included. Video tiles play in step inside
// their canvas, only near the screen; with reduced motion they hold one still frame. Lines follow the skill's
// preview (emoji_kit.py _lines_html): each line `line` px tall, every emoji `emoji` px and centred on it, so the
// rows of a 2x2 icon overlap where the client overlaps them, later rows on top.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { Line, TileView } from "@/lib/emoji-kits";
import { cn } from "@/lib/utils";

/** A tile placed in a canvas, in tile units from the top left. */
interface Placed { tile: TileView; x: number; y: number }

const REDUCED = "(prefers-reduced-motion: reduce)";
/** The share of a loop a still frame shows, per motion (emoji_kit.py _motion): the glyph whole and at rest. */
const STILL_AT: Record<string, number> = { spin: 0, pulse: 0, blink: 0, draw: 0.7, pop: 0.7, beat: 0.7, wiggle: 0.7 };
const STILL_DEFAULT = 0.7;

const images = new Map<string, Promise<HTMLImageElement | null>>();
function loadImage(src: string): Promise<HTMLImageElement | null> {
  let p = images.get(src);
  if (!p) {
    p = new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    images.set(src, p);
  }
  return p;
}

/** One animation frame for every playing canvas. */
const painters = new Set<() => void>();
let frame = 0;
function tick() {
  painters.forEach((paint) => paint());
  frame = painters.size ? requestAnimationFrame(tick) : 0;
}
function startPainting(paint: () => void) {
  painters.add(paint);
  if (!frame) frame = requestAnimationFrame(tick);
}
function stopPainting(paint: () => void) {
  painters.delete(paint);
}

let scratch: HTMLCanvasElement | null = null;

/** Tiles drawn into one canvas `cols` x `rows` tiles of `size` px (rows may be fractional: a 2x2 icon is
 *  2 - seam tall), at the device's pixel ratio. Adaptive tiles take the canvas's text colour. */
function TileCanvas({ placed, cols, rows, size, motion, className, style }: {
  placed: Placed[]; cols: number; rows: number; size: number; motion?: string; className?: string; style?: CSSProperties;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const repaint = useRef<() => void>(() => {});
  const key = `${cols}|${rows}|${size}|${motion ?? ""}|${placed.map((p) => `${p.x},${p.y},${p.tile.src ?? p.tile.emoji},${p.tile.adaptive ? 1 : 0}`).join(";")}`;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let alive = true;
    let near = false;
    let visible = false;
    let color = getComputedStyle(canvas).color;
    let pictures: (HTMLImageElement | null)[] | null = null;
    const media = window.matchMedia(REDUCED);
    const videos = placed.map((p) => {
      if (!p.tile.video || !p.tile.src) return null;
      const v = document.createElement("video");
      v.muted = true;
      v.playsInline = true;
      v.preload = "none";
      return v;
    });
    const moving = videos.filter((v): v is HTMLVideoElement => !!v);
    let loading = false;

    const paint = () => {
      if (!alive || !pictures) return;
      const dpr = window.devicePixelRatio || 1;
      const width = Math.round(cols * size * dpr);
      const height = Math.round(rows * size * dpr);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      placed.forEach((p, i) => {
        const x = Math.round(p.x * size * dpr);
        const y = Math.round(p.y * size * dpr);
        const w = Math.round((p.x + 1) * size * dpr) - x;
        const h = Math.round((p.y + 1) * size * dpr) - y;
        const video = videos[i];
        const source: CanvasImageSource | null = video && video.readyState >= 2 ? video : pictures![i];
        if (!source) {
          if (!p.tile.src) {
            ctx.font = `${Math.round(h * 0.75)}px system-ui, sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = color;
            ctx.fillText(p.tile.emoji, x + w / 2, y + h / 2);
          }
          return;
        }
        if (!p.tile.adaptive) {
          ctx.drawImage(source, x, y, w, h);
          return;
        }
        scratch ??= document.createElement("canvas");
        scratch.width = w;
        scratch.height = h;
        const tc = scratch.getContext("2d");
        if (!tc) return;
        tc.clearRect(0, 0, w, h);
        tc.globalCompositeOperation = "source-over";
        tc.drawImage(source, 0, 0, w, h);
        tc.globalCompositeOperation = "source-in";
        tc.fillStyle = color;
        tc.fillRect(0, 0, w, h);
        ctx.drawImage(scratch, x, y);
      });
    };
    repaint.current = () => {
      color = getComputedStyle(canvas).color;
      paint();
    };

    // Every video has had a frame once. A seek (the loop's restart) drops readyState for a moment, so it is not
    // asked again: paint skips a tile until its frame is back.
    let loaded = false;
    const ready = () => loaded || (loaded = moving.every((v) => v.readyState >= 2));
    const still = () => {
      stopPainting(paint);
      moving.forEach((v) => v.pause());
      const at = STILL_AT[motion ?? ""] ?? STILL_DEFAULT;
      let pending = moving.length;
      moving.forEach((v) => {
        const done = () => { v.removeEventListener("seeked", done); if (--pending <= 0) paint(); };
        v.addEventListener("seeked", done);
        v.currentTime = Math.max(0, (v.duration || 0) * at - 0.001);
      });
    };
    const run = () => {
      loadVideos();
      if (!ready()) return;
      if (media.matches) return still();
      if (!visible) {
        moving.forEach((v) => v.pause());
        stopPainting(paint);
        paint();
        return;
      }
      moving.forEach((v) => { v.play().catch(() => {}); });
      startPainting(paint);
    };
    const restart = () => {
      moving.forEach((v) => { v.currentTime = 0; });
      run();
    };
    const listeners: (() => void)[] = [];
    if (moving.length) {
      const onData = () => { if (!loaded && ready()) restart(); };
      moving.forEach((v) => v.addEventListener("loadeddata", onData));
      moving[0].addEventListener("ended", restart);
      media.addEventListener("change", run);
      listeners.push(() => {
        moving.forEach((v) => v.removeEventListener("loadeddata", onData));
        moving[0].removeEventListener("ended", restart);
        media.removeEventListener("change", run);
      });
    }

    const wake = async () => {
      if (!near) return;
      // A video tile shows its still until the video has a frame; with reduced motion the stills are all it needs.
      pictures ??= await Promise.all(placed.map((p) => {
        const src = p.tile.video ? p.tile.still : p.tile.src;
        return src ? loadImage(src) : Promise.resolve(null);
      }));
      if (!alive) return;
      paint();
      loadVideos();
    };
    const loadVideos = () => {
      if (!moving.length || loading || !near) return;
      if (media.matches && placed.every((p) => !p.tile.video || p.tile.still)) return;
      loading = true;
      videos.forEach((v, i) => {
        if (!v) return;
        v.preload = "auto";
        v.src = placed[i].tile.src!;
        v.load();
      });
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !near) {
        near = true;
        void wake();
      } else if (pictures) {
        run();
      }
    }, { rootMargin: "600px 0px" });
    io.observe(canvas);
    const onResize = () => paint();
    window.addEventListener("resize", onResize);
    return () => {
      alive = false;
      io.disconnect();
      window.removeEventListener("resize", onResize);
      stopPainting(paint);
      listeners.forEach((off) => off());
      moving.forEach((v) => { v.pause(); v.removeAttribute("src"); v.load(); });
    };
    // `key` stands for `placed`, `cols`, `rows`, `size` and `motion`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // The text colour changes with the bubble or the site's theme: adaptive tiles follow it.
  useEffect(() => {
    repaint.current();
  });
  useEffect(() => {
    const theme = new MutationObserver(() => repaint.current());
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => theme.disconnect();
  }, []);

  return <canvas ref={ref} className={cn("kit-tile", className)} style={{ width: cols * size, height: rows * size, ...style }} aria-hidden="true" />;
}

/** One emoji on its own. */
export function KitTile({ tile, size, className, style, motion }: { tile: TileView; size: number; group?: string; className?: string; style?: CSSProperties; motion?: string }) {
  const box: CSSProperties = { width: size, height: size, ...style };
  if (!tile.src) {
    return <span className={cn("kit-fb kit-tile", className)} style={{ ...box, fontSize: size * 0.8 }} aria-hidden="true">{tile.emoji}</span>;
  }
  if (tile.video) return <TileCanvas placed={[{ tile, x: 0, y: 0 }]} cols={1} rows={1} size={size} motion={motion} className={className} style={style} />;
  if (tile.adaptive) {
    const url = `url("${tile.src}")`;
    return <span className={cn("kit-ad kit-tile", className)} style={{ ...box, WebkitMaskImage: url, maskImage: url }} aria-hidden="true" />;
  }
  // eslint-disable-next-line @next/next/no-img-element -- 100x100 tiles from public/kits, drawn at text size
  return <img className={cn("kit-tile", className)} style={box} src={tile.src} alt="" loading="lazy" decoding="async" draggable={false} />;
}

/** A part of several tiles drawn whole, `cells` tiles wide: its rows meet at the kit's seam, the join the tiles
 *  were cut for (a negative seam leaves the web's gap). A big digit is one column of two rows. */
export function KitWhole({ tiles, cells, size, seam, motion, className }: { tiles: TileView[]; cells: number; size: number; seam: number; group?: string; motion?: string; className?: string }) {
  const rows = Math.ceil(tiles.length / cells);
  const step = 1 - seam;
  const placed = tiles.map((tile, i) => ({ tile, x: i % cells, y: Math.floor(i / cells) * step }));
  return <TileCanvas placed={placed} cols={cells} rows={(rows - 1) * step + 1} size={size} motion={motion} className={cn("shrink-0", className)} />;
}

export interface TextMetrics { emoji: number; line: number; font: number; dx?: number }

/** Message lines in text mode: each line `line` px tall, every emoji `emoji` px and centred on it, so the rows of a
 *  2x2 icon overlap where the client overlaps them (later rows on top). Neighbouring tiles are one canvas; the
 *  clients' own sub-pixel overlap, Android's dx, is below what a screen shows. `link` colours text links. */
export function KitLines({ lines, m, link }: { lines: Line[]; m: TextMetrics; link: string; group?: string }) {
  return (
    <>
      {lines.map((line, n) => {
        const hasTile = line.some((r) => r.kind === "tile");
        const cells: ReactNode[] = [];
        let run: TileView[] = [];
        const flush = () => {
          if (run.length) {
            cells.push(<TileCanvas key={`r${cells.length}`} placed={run.map((tile, x) => ({ tile, x, y: 0 }))} cols={run.length} rows={1} size={m.emoji} />);
          }
          run = [];
        };
        line.forEach((r, i) => {
          if (r.kind === "tile") {
            run.push(r);
            return;
          }
          flush();
          let piece: ReactNode = r.t;
          if (r.b) piece = <b>{piece}</b>;
          if (r.i) piece = <i>{piece}</i>;
          if (r.s) piece = <s>{piece}</s>;
          if (r.u) piece = <span style={{ color: link }}>{piece}</span>;
          cells.push(<span key={i} className="kit-t">{piece}</span>);
        });
        flush();
        return hasTile
          ? <div key={n} className="kit-ln" style={{ height: m.line }}>{cells}</div>
          : <div key={n} className="kit-tx" style={{ lineHeight: `${m.line}px` }}>{cells.length ? cells : <>&nbsp;</>}</div>;
      })}
    </>
  );
}

/** A wrapper kept for the pages that group moving parts; the canvases play their own video tiles. */
export function KitMotion({ children, className, "aria-hidden": hidden }: { children: ReactNode; version?: string; className?: string; "aria-hidden"?: boolean }) {
  return <div className={className} aria-hidden={hidden || undefined}>{children}</div>;
}
