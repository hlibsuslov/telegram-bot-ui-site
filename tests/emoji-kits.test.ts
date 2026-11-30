// Emoji kits: the site lays bars, charts, controls, digits and whole screens out as the skill's emoji_kit.py
// does, and every kit folder in public/kits is one the pages can show. The expected pieces below were printed by
// emoji_kit.py for the same input; tests/fixtures/emoji-kit-screens.json holds its layout of every kit screen
// (scripts/emoji_kits_fixture.py writes it).
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import {
  barPieceNames, columnPieces, defaultLayout, fallbackText, idsProblems, kitFacets, kitParts, layoutLines, manifestProblems, numberPieces,
  packLinks, progressPieces, pyRound, segmentPieces, sparkPieces, starPieces, tileSrc, tileView, valuePieces, KitLayoutError,
  type Kit, type KitManifest, type Line,
} from "@/lib/emoji-kits";
import { KITS_DIR, getKits, getShowcase, kitFolders, readIndex, readKit } from "@/lib/emoji-kits-data";
import { kitCard, kitView, showcaseView } from "@/lib/emoji-kits-view";

describe("pieces follow the skill's rules", () => {
  test("Python rounding: halves go to the even neighbour", () => {
    assert.deepEqual([0.5, 1.5, 2.5, 3.5, 2.4, 2.6].map(pyRound), [0, 2, 2, 4, 2, 3]);
  });
  test("value bars", () => {
    assert.deepEqual(valuePieces(1500, 2000, 6), ["start", "mid", "mid", "mid", "end2"]);
    assert.deepEqual(valuePieces(500, 2000, 6), ["start", "end2"]);
    assert.deepEqual(valuePieces(1, 2000, 6), ["solo1"]);
    assert.deepEqual(valuePieces(0, 2000, 6), []);
    assert.deepEqual(valuePieces(2000, 2000, 6), ["start", "mid", "mid", "mid", "mid", "end4"]);
    assert.throws(() => valuePieces(1, 0, 6), KitLayoutError);
  });
  test("progress bars", () => {
    assert.deepEqual(progressPieces(0.62, 8), ["start.full", "mid.full", "mid.full", "mid.full", "mid.q4", "mid.empty", "mid.empty", "end.empty"]);
    assert.deepEqual(progressPieces(0, 4), ["start.empty", "mid.empty", "mid.empty", "end.empty"]);
    assert.deepEqual(progressPieces(1, 3), ["start.full", "mid.full", "end.q4"]);
    assert.deepEqual(progressPieces(0.3125, 4), ["start.full", "mid.q1", "mid.empty", "end.empty"]);
    assert.throws(() => progressPieces(0.5, 1), KitLayoutError);
  });
  test("segments, live segments and stripes", () => {
    assert.deepEqual(segmentPieces(0.6, 5), ["on", "on", "on", "off", "off"]);
    assert.deepEqual(segmentPieces(0.7, 5), ["on", "on", "on", "half", "off"]);
    assert.deepEqual(segmentPieces(0.25, 2), ["half", "off"]);
    assert.deepEqual(segmentPieces(0.25, 5), ["on", "off", "off", "off", "off"]);
    assert.deepEqual(barPieceNames({ style: "segments-live", value: 0.6, width: 5 }), ["on", "on", "on", "live", "off"]);
    assert.deepEqual(barPieceNames({ style: "stripes", width: 4 }), ["start", "mid", "mid", "end"]);
    assert.deepEqual(barPieceNames({ style: "divider", width: 3 }), ["rule", "rule", "rule"]);
  });
  test("stars in halves", () => {
    assert.deepEqual(starPieces(4.5), ["full", "full", "full", "full", "half"]);
    assert.deepEqual(starPieces(4.4), ["full", "full", "full", "full", "half"]);
    assert.deepEqual(starPieces(3, 5), ["full", "full", "full", "empty", "empty"]);
    assert.deepEqual(starPieces(0.25), ["empty", "empty", "empty", "empty", "empty"]);
    assert.deepEqual(starPieces(0.75), ["full", "empty", "empty", "empty", "empty"]);
  });
  test("columns, sparklines, rings and deltas", () => {
    assert.deepEqual(columnPieces([21, 24, 19, 31, 28, 36, 25]), ["h5", "h5", "h4", "h7", "h6", "h8", "h6"]);
    assert.deepEqual(columnPieces([0, 1, 2]), ["h0", "h4", "h8"]);
    assert.deepEqual(columnPieces([5, 5]), ["h8", "h8"]);
    assert.deepEqual(columnPieces([1, 2], 10), ["h1", "h2"]);
    assert.deepEqual(sparkPieces([40, 52, 47, 66, 71, 63, 58, 86]), ["0-1", "1-1", "1-3", "3-3", "3-3", "3-2", "2-5"]);
    assert.deepEqual(sparkPieces([1, 1, 1]), ["2-2", "2-2"]);
    assert.deepEqual(sparkPieces([0, 10], 0, 20), ["0-3"]);
    assert.throws(() => sparkPieces([1]), KitLayoutError);
    assert.deepEqual(barPieceNames({ style: "ring", value: 0.62 }), ["r5"]);
    assert.deepEqual([12, -3, 0].map((value) => barPieceNames({ style: "delta", value })[0]), ["up", "down", "flat"]);
    assert.throws(() => barPieceNames({ style: "toggles" }), KitLayoutError);
  });
  test("big numbers", () => {
    assert.deepEqual(numberPieces("184 520"), ["1", "8", "4", null, "5", "2", "0"]);
    assert.deepEqual(numberPieces("$4.9%"), ["dollar", "4", "dot", "9", "percent"]);
    assert.deepEqual(numberPieces("−3"), ["minus", "3"]);
    assert.throws(() => numberPieces("12a"), KitLayoutError);
  });
});

describe("tile files stay inside their kit folder", () => {
  test("only plain relative tile names become URLs", () => {
    assert.equal(tileSrc("ui", "tiles/s1/000.png"), "/kits/ui/tiles/s1/000.png");
    assert.equal(tileSrc("live", "tiles/s2/021.webm"), "/kits/live/tiles/s2/021.webm");
    // A content hash makes the URL cacheable for good (next.config.ts); anything else is left off.
    assert.equal(tileSrc("ui", "tiles/s1/000.png", "37826759f6"), "/kits/ui/tiles/s1/000.png?v=37826759f6");
    assert.equal(tileSrc("ui", "tiles/s1/000.png", "x&y=1"), "/kits/ui/tiles/s1/000.png");
    const ui = getKits().find((k) => k.slug === "ui")!;
    const first = tileView(ui, "s1", 0);
    assert.match(first.src ?? "", /^\/kits\/ui\/tiles\/s1\/\d{3}\.png\?v=[0-9a-f]{10}$/, "a kit's tiles carry their content hash");
    for (const bad of ["../index.json", "tiles/../../x.png", "/etc/x.png", "https://example.com/a.png", "tiles/s1/a.svg", "tiles/s1/a.png?x"]) {
      assert.equal(tileSrc("ui", bad), null, bad);
    }
    assert.equal(tileSrc("../x", "tiles/s1/000.png"), null);
  });
});

const kits = Object.fromEntries(getKits().map((k) => [k.slug, k]));

/** Lines as scripts/emoji_kits_fixture.py writes them: "<kit>/<part>:<piece>", "<kit>/<part>@<plate>#<n>", "~<flags>|<text>". */
function tokens(lines: Line[]): string[][] {
  const where = new Map<string, string>();
  for (const kit of Object.values(kits)) {
    for (const p of kitParts(kit)) {
      const set = kit.manifest.sets.find((s) => s.key === p.set)!;
      const at = (i: number) => `/kits/${kit.slug}/${set.tiles[i].file}`;
      if (p.pieces) for (const [n, i] of Object.entries(p.pieces)) where.set(at(i), `${kit.slug}/${p.name}:${n}`);
      else (p.tiles ?? []).forEach((i, k) => where.set(at(i), `${kit.slug}/${p.name}@${p.plate ?? p.kind}#${k}`));
    }
  }
  return lines.map((line) => line.map((r) => (r.kind === "tile" ? where.get((r.src ?? "").split("?")[0]) ?? `?${r.src}` : `~${["b", "i", "s", "u"].filter((f) => r[f as "b"]).join("")}|${r.t}`)));
}

describe("every kit screen lays out line for line as emoji_kit.py layout_lines", () => {
  const fixture = JSON.parse(readFileSync(path.join(import.meta.dirname, "fixtures", "emoji-kit-screens.json"), "utf8")) as Record<string, string[][]>;
  test("the fixture covers every screen file (run scripts/emoji_kits_fixture.py after adding one)", () => {
    const files = [
      ...kitFolders().flatMap((slug) => readdirSync(path.join(KITS_DIR, slug)).filter((f) => /^screen[\w.-]*\.json$/.test(f)).map((f) => `${slug}/${f}`)),
      ...readdirSync(path.join(KITS_DIR, "_showcase")).filter((f) => f.endsWith(".json")).map((f) => `_showcase/${f}`),
    ];
    assert.deepEqual(Object.keys(fixture).sort(), files.sort());
  });
  for (const [key, expected] of Object.entries(fixture)) {
    test(key, () => {
      const [folder, file] = key.split("/");
      if (folder === "_showcase") {
        const layout = JSON.parse(readFileSync(path.join(KITS_DIR, folder, file), "utf8"));
        assert.ok(kits[layout.kit], `${key} names a kit of the catalog`);
        assert.deepEqual(tokens(layoutLines(layout, kits[layout.kit], kits)), expected);
        return;
      }
      const screen = kits[folder]?.screens.find((s) => s.file === file);
      assert.ok(screen, `${key} is one of the kit's screens (index.json "screens")`);
      assert.deepEqual(tokens(layoutLines(screen.layout, kits[folder], kits)), expected);
    });
  }
});

describe("the kits", () => {
  const ui = kits.ui;
  test("the UI kit: facets, card, view", () => {
    assert.ok(ui, "public/kits/ui is a kit");
    const f = kitFacets(ui);
    assert.deepEqual(f.kinds, ["status", "animated"]);
    assert.equal(f.library, "lucide");
    assert.deepEqual(f.plates, ["black", "white"]);
    // Counts that survive the kit being made again with a glyph more or less.
    assert.ok(f.counts.icons >= 48, `${f.counts.icons} icons`);
    assert.equal(f.counts.animated, 1);
    assert.ok(f.counts.inline >= 24, `${f.counts.inline} inline glyphs`);
    const card = kitCard(ui, kits);
    assert.equal(card.title, "Line icons · Lucide", "named by purpose, never by the Telegram set title");
    assert.ok(card.tagline.length > 10 && card.tagline.length <= 90, "one line of purpose");
    assert.equal(card.preview.icons.length, 4);
    assert.ok(card.preview.icons.every((tiles) => tiles.length === 4), "icons drawn whole");
    assert.ok(card.preview.lines.length >= 1, "an assembled bar under the icons");
    const view = kitView(ui, kits);
    assert.deepEqual(view.screens.map((s) => [s.file, s.error]), [["screen.json", null], ["screen-onboarding.json", null], ["screen-poll.json", null]]);
    assert.deepEqual(view.icons.map((g) => g.plate), ["black", "white"]);
    assert.equal(view.icons[0].parts.length, view.icons[1].parts.length, "the same icons on both plates");
    assert.ok(view.bars.every((b) => b.samples.length >= 1), "every bar has sample lines");
    assert.equal(view.dividers.length, 1);
    assert.equal(view.makeCommand, "tgui.py kit make --preset starter --library lucide --plate black,white --out kit/");
  });
  test("an icon's fallback is its emoji on the first tile and ▫️ on the other three", () => {
    const text = fallbackText(layoutLines({ blocks: [{ type: "item", icon: "check", plate: "black", title: "Done" }] }, ui));
    assert.match(text, /^\S+ Done\n▫️▫️$/u);
  });
  test("kits are named by purpose, and no two share a name", () => {
    const titles = Object.values(kits).map((k) => kitCard(k, kits).title);
    assert.equal(new Set(titles).size, titles.length);
    assert.ok(titles.every((t) => !/via @/.test(t)), "no Telegram set title as a name");
    assert.equal(kitCard({ ...ui, entry: { slug: "ui" } }).title, "Ui", "without an index title, the folder name");
  });
  test("each card draws whole icons or assembled lines, at most three", () => {
    for (const kit of Object.values(kits)) {
      const { icons, lines } = kitCard(kit, kits).preview;
      assert.ok(icons.length || lines.length, `${kit.slug} has a preview`);
      assert.ok(lines.length <= 3, kit.slug);
    }
    const status = kitCard(kits.status, kits).preview.icons;
    assert.equal(status.length, 4, "status plates: one icon per plate from index.json");
  });
  test("the catalog opens with real screens, a before/after pair among them", () => {
    const entries = showcaseView(getShowcase(), kits);
    assert.equal(entries.length, readIndex().showcase?.length, "every showcase entry resolves");
    assert.ok(entries.some((e) => e.screens.length === 2), "a before/after pair");
    for (const e of entries) for (const screen of e.screens) assert.equal(screen.error, null, `${e.label}: ${screen.file}`);
  });
  test("brand kits file under brand logos with the index's industries", () => {
    for (const slug of ["brands-tech", "brands-money-social", "brands-life"]) {
      const f = kitFacets(kits[slug]);
      assert.equal(f.kinds[0], "brands", slug);
      assert.ok(!f.kinds.includes("status"), slug);
      assert.ok(f.industries.length >= 2, slug);
      assert.deepEqual(f.plates, ["brand"], slug);
      assert.equal(kitView(kits[slug], kits).brand, true);
    }
  });
  test("controls, charts, digits and live parts have their own kinds and sections", () => {
    assert.deepEqual(kitFacets(kits.controls).kinds, ["controls"]);
    assert.deepEqual(kitFacets(kits.charts).kinds, ["charts"]);
    assert.deepEqual(kitFacets(kits.digits).kinds, ["charts"]);
    assert.deepEqual(kitFacets(kits.status).kinds, ["status"]);
    assert.deepEqual(kitFacets(kits.digits).plates, ["black", "white", "blue", "none"]);
    assert.ok(kitFacets(kits.live).kinds.includes("animated"));
    const controls = kitView(kits.controls, kits);
    assert.deepEqual(controls.controls.map((c) => c.style).sort(), ["checks", "checks", "checks", "radios", "radios", "stars", "stars", "toggles", "toggles", "toggles"]);
    assert.ok(controls.controls.every((c) => c.samples.length), "every control has a sample");
    const charts = kitView(kits.charts, kits);
    assert.ok(charts.charts.every((c) => c.samples.length), "every chart has a sample");
    const digits = kitView(kits.digits, kits);
    assert.ok(digits.digits.every((d) => d.chars.length >= 19 && d.chars.every((c) => c.tiles.length === 2)), "each character is two tiles");
    for (const slug of ["controls", "charts", "digits", "live"]) {
      const { icons, lines } = kitCard(kits[slug], kits).preview;
      assert.ok(icons.length || lines.length, `${slug} has a card preview`);
    }
  });
  test("published: every set links to its own addemoji page, a kit without ids.json links nowhere, and a kit without screens gets a sample screen", () => {
    for (const kit of Object.values(kits)) {
      assert.ok(kit.ids, `${kit.slug} has ids.json`);
      assert.deepEqual(idsProblems(kit.ids, kit.manifest), [], kit.slug);
      for (const p of packLinks(kit)) {
        assert.equal(p.name, kit.ids?.sets?.[p.key]?.name, `${kit.slug} ${p.key}`);
        assert.equal(p.link, `https://t.me/addemoji/${p.name}`, `${kit.slug} ${p.key}`);
      }
      assert.ok(packLinks({ ...kit, ids: null }).every((p) => p.link === null), `${kit.slug} without ids.json`);
    }
    for (const kit of Object.values(kits)) assert.ok(layoutLines(defaultLayout(kit), kit).length >= 2, kit.slug);
    const bare: Kit = { ...ui, screens: [] };
    assert.deepEqual(kitView(bare).screens.map((s) => [s.title, s.custom]), [["Sample screen", false]]);
  });
});

describe("published kits and broken screens", () => {
  const base = kits.ui;
  test("ids.json turns each set into an addemoji link, and only a real set name does", () => {
    const ids = {
      schema: "tg-emoji-kit-ids/v1",
      sets: Object.fromEntries(base.manifest.sets.map((s, i) => [s.key, { name: i ? `kit_abc${i}_by_somebot` : "javascript:alert(1)", ids: s.tiles.map((_, j) => String(5000 + j)) }])),
    };
    assert.ok(idsProblems(ids, base.manifest).length, "a set name that is not one is reported");
    const links = packLinks({ ...base, ids });
    assert.equal(links[0].link, null);
    assert.equal(links[1].link, "https://t.me/addemoji/kit_abc1_by_somebot");
  });
  test("a Simple Icons manifest files under brand logos even without an index entry", () => {
    const manifest: KitManifest = { ...base.manifest, library: { name: "simple-icons", title: "Simple Icons", license: "CC0-1.0" } };
    assert.equal(kitFacets({ ...base, manifest, entry: { slug: "x" } }).kinds[0], "brands");
  });
  test("a broken screen falls back to the sample screen and says why", () => {
    const kit: Kit = { ...base, screens: [{ file: "screen.json", layout: { schema: "tg-emoji-layout/v1", blocks: [{ type: "item", icon: "no-such-icon" }] } }] };
    const [screen] = kitView(kit).screens;
    assert.match(screen.error ?? "", /no-such-icon/);
    assert.ok(screen.lines.length);
  });
});

describe("every kit folder in public/kits", () => {
  test("the index is valid and every entry has a folder", () => {
    const index = readIndex();
    const folders = new Set(kitFolders());
    for (const e of index.kits) assert.ok(folders.has(e.slug), `index.json lists ${e.slug}, but public/kits/${e.slug}/kit.json is missing`);
    assert.equal(new Set(index.kits.map((e) => e.slug)).size, index.kits.length, "slugs in index.json are unique");
  });
  for (const slug of kitFolders()) {
    test(`${slug}: kit.json, tiles, ids.json and screens`, () => {
      const kit = readKit(slug, readIndex().kits.find((e) => e.slug === slug));
      assert.ok(kit, `public/kits/${slug}/kit.json is a tg-emoji-kit/v1 manifest`);
      assert.deepEqual(manifestProblems(kit.manifest, (file) => existsSync(path.join(KITS_DIR, slug, file))), []);
      if (existsSync(path.join(KITS_DIR, slug, "ids.json"))) assert.ok(kit.ids, `public/kits/${slug}/ids.json is a valid tg-emoji-kit-ids/v1 file`);
      for (const screen of kitView(kit, kits).screens) {
        assert.equal(screen.error, null, `public/kits/${slug}/${screen.file}: the screen lays out`);
        assert.deepEqual(screen.problems, [], `public/kits/${slug}/${screen.file}: within Telegram's limits`);
      }
    });
  }
});
