# Emoji kits: the data behind /emoji/kits

The catalog at `/emoji/kits` and the page per kit at `/emoji/kits/<slug>` are built from folders in `public/kits/`.
Each folder is what the skill's `tgui.py kit make` writes (`skills/telegram-bot-ui/scripts/emoji_kit.py` in
[telegram-bot-ui](https://github.com/hlibsuslov/telegram-bot-ui), rules in its `references/emoji-kits.md`). The site
reads the folders at build time; it never publishes a set and holds no bot token.

```text
public/kits/
  index.json            the catalog's order, names, card previews and opening screens (tg-emoji-kits-index/v1)
  _showcase/            layouts the catalog opens with that belong to no kit (a before/after pair); not a kit
  <slug>/
    kit.json            the tool's manifest (tg-emoji-kit/v1), required
    tiles/s1/000.png    the tiles kit.json names: 100x100 PNG, or WEBM for animated parts
    ids.json            optional: the published sets (tg-emoji-kit-ids/v1), turns on "Add pack"
    screen.json         optional: the screen demo (tg-emoji-layout/v1); more as screen-<name>.json
    sheet.html          ignored (the tool's own contact sheet; it is served as a static file, nothing links to it)
    LICENSES/           the icon library's licence, copied by the tool; keep it
```

## Add a kit

1. Make it with the skill, straight into a new folder. The slug is the folder name: lowercase letters, digits and
   hyphens, starting with a letter or digit, up to 64 characters.

   ```bash
   py -3 ../telegram-bot-ui/skills/telegram-bot-ui/scripts/emoji_kit.py make --preset starter --library lucide --plate black,white --out public/kits/ui
   ```

   Add `--no-animated` when ffmpeg is not installed. Brand logos: `--collection pay,crypto` (needs `kit fetch
   simple-icons` first); other presets: `live`, `controls`, `charts`, `digits`. A kit made elsewhere is copied in
   as it is: never edit the tool's files by hand.
2. Add an entry to `public/kits/index.json` (below). A folder without one still shows, after the listed kits, under
   its folder name with a summary built from its parts; the entry gives it a name by purpose, a one-line tagline, a
   card preview and its place in the order. Brand kits take their industries from kit.json's `collections`.
3. Optional: screens for the demo, `screen.json` and `screen-<name>.json` in the folder (the skill's
   `examples/emoji-kits/screens/` are good material; translate the copy and name kits by their slugs here). Without
   any the page builds a sample screen from what the kit has: icons with a bar, an animated icon, a divider, an inline
   glyph, stars, checkboxes, toggles, a chart, a big number.
4. `py -3 scripts/emoji_kits_fixture.py --skill ../telegram-bot-ui` lays every screen out with the skill's own
   `emoji_kit.py` into `tests/fixtures/emoji-kit-screens.json`; the tests check that the site lays them out the same
   way, line for line, and that no screen is missing from the fixture.
5. Once the sets are published (`tgui.py kit publish kit/ ...` writes `ids.json`), copy `ids.json` into the folder.
6. `npm test` checks every folder: the manifest, that each tile file exists, `ids.json` against the manifest, and that
   each screen lays out under Telegram's limits (100 custom emoji, 4096 characters). Then `npm run build`.

Keep a kit's folder as the tool wrote it. To change a kit, make it again into the same folder (the tool replaces its
own `tiles/s*` folders) and publish again: a set's name comes from its tiles, so new tiles make new sets.

## index.json (tg-emoji-kits-index/v1)

```json
{
  "schema": "tg-emoji-kits-index/v1",
  "showcase": [
    {"label": "Agent plan", "screens": ["ui/screen.json"]},
    {"label": "Before and after", "screens": ["_showcase/order-before.json", "_showcase/order-after.json"]}
  ],
  "kits": [
    {
      "slug": "status",
      "title": "Status plates",
      "tagline": "Done, waiting, error and info on coloured plates",
      "summary": "Eight status icons on green, amber, red and blue plates, so the colour carries the state ...",
      "screens": ["screen.json", "screen-order.json"],
      "card": {"icons": ["check@green", "clock@amber", "x@red", "info@blue"],
               "blocks": [{"type": "bar", "style": "segments", "color": "green", "value": 0.6, "width": 5, "label": "3 of 5"}]}
    }
  ]
}
```

| Field | Required | Meaning |
|---|---|---|
| `slug` | yes | the folder name |
| `title` | yes, in practice | the kit's name by purpose ("Status plates", "Brand logos · AI & dev"). Never the Telegram set title: several kits share one ("Brand logos via @hlixli"). Without a title the page shows the folder name |
| `tagline` | yes, in practice | one line of purpose for the catalog card, under 90 characters |
| `summary` | no | two or three sentences for the kit page; default built from the parts |
| `card` | no | what the card draws: `icons` as `name@plate` (up to four whole icons, five logos) and layout `blocks` under them (a bar, stars and switches, a number; at most three lines). Default: different icons taking the plates in turn, or, without icons, a number, stars, a chart or a bar |
| `kinds` | no | catalog filters: `status`, `controls`, `charts`, `brands`, `animated`; default derived (below) |
| `industries` | no | overrides kit.json's `collections` (written by `kit make --collection`): the skill's brand collections `ai`, `dev`, `social`, `pay`, `crypto`, `work`, `platforms`, `media`, `shop` (labels in `INDUSTRY_LABEL`, `src/lib/emoji-kits.ts`); the industry filter under "More filters" |
| `screens` | no | the layout files of the kit's chat demo, in order (tabs when there are several); default every `screen*.json` in the folder, `screen.json` first |

`showcase` (top level) lists the screens the catalog opens with, as paths under `public/kits`: a kit's own screen
(`ui/screen.json`) or a layout in `public/kits/_showcase/` (not a kit: its name starts with `_`), which names its kit
with `"kit"`. Two screens in one entry stand side by side as a before/after pair. An entry whose files or kits are
missing is left out.

Derived kinds (the filters, by use): `status` (Status & progress) for bars, a divider or icons on the green, amber
and red plates; `controls` for control parts; `charts` (Charts & numbers) for chart and digits parts; `brands` when
the library is `simple-icons` or a plate is `brand`; `animated` when any tile is a video. Chips with no kit are
hidden. Library, plate and industry are under "More filters"; the plate filter lists the plates the kit's pictures
stand on (icons, the set icon, big digits). Brand kits show a trademark notice on their page.

## kit.json (tg-emoji-kit/v1)

Written by the tool; the site reads these fields and ignores the rest, so new fields from a newer tool do no harm.

| Field | Use on the site |
|---|---|
| `schema` | must be `tg-emoji-kit/v1` |
| `title` | the Telegram set title: shown small in the kit page's technical details, never as the kit's name |
| `collections` | brand kits: the brand collections the logos come from; the kit's industries |
| `seam` | share of an emoji the tiles of a two-row part (2x2 icon, big digit) were cut for: 0.11 (exact on Desktop; the top tiles end with the junction row repeated, so clients that overlap less stretch the art instead of doubling it). Parts are drawn whole with this overlap |
| `preset`, `library {name, title, license}`, `plates {name: {fill, glyph, ring}}` | facts, filters and the "make it yourself" command |
| `made` | shown as the date the kit was made |
| `adopted` | an adopted set (someone else's): tiles have no `file`, so the site shows their fallback emoji |
| `sets[]` | `{key, adaptive, title, tiles[], parts[]}`; one Telegram set each |
| `sets[].adaptive` | `needs_repainting`: the set is drawn white and repainted in the text colour, so the site draws its tiles as a CSS mask in the bubble's text colour |
| `sets[].tiles[]` | `{file, emoji, format}`: `file` relative to the kit folder (`tiles/s1/000.png`), `emoji` the fallback, `format` `static` or `video` |
| `sets[].parts[]` | `{name, kind, plate, cells, set, tiles[] or pieces{}, style, color, motion}` |

Part kinds, each drawn in its own section of the kit page:

| Kind | Tiles | Shown as |
|---|---|---|
| `icon` | `tiles`: top-left, top-right, bottom-left, bottom-right | whole, rows overlapping by the seam; with `motion` or video tiles under Animated |
| `cover` | one tile | the kit's avatar |
| `bar`, `divider` | `pieces` (`style` value, progress, segments, progress-live, stripes, segments-live, divider) | sample bars at a few values; live pieces play |
| `control` | `pieces` (`style` stars `full/half/empty`, checks `on/off/mixed`, radios `on/off`, toggles `on.l/on.r/off.l/off.r`) | a rating, a checklist, radio buttons, a settings list |
| `chart` | `pieces` (`style` columns `h0`-`h8`, spark `a-b` with a, b 0-5, ring `r0`-`r8`, delta `up/down/flat`) | sample charts from values |
| `digits` | `pieces` `<char>.t` / `<char>.b` for 0-9, plus, minus, percent, dot, comma, colon, dollar, euro, rouble; `color` is the plate (`none` = text colour) | each character as a column of two tiles, sample numbers |
| `inline` | one tile | a glyph in the text colour beside its name |
| `piece` | one tile | an adopted set's single emoji |

Tile order in a set does not matter to the site: the skill orders tiles for the emoji picker (`picker_columns`), the
site follows the parts.

## ids.json (tg-emoji-kit-ids/v1)

```json
{"schema": "tg-emoji-kit-ids/v1", "bot": "somebot",
 "sets": {"s1": {"name": "kit_0123456789_by_somebot", "link": "https://t.me/addemoji/kit_...", "ids": ["5368...", "..."]}}}
```

Each set with a valid sticker set name (letters, digits, underscores) gets an Add button in the page's "Add to
Telegram" panel, to `https://t.me/addemoji/<name>`; the site builds the link from `name` and ignores `link`. `ids` (one per tile, in the
set's order) show in a part's detail with copy buttons and the message HTML. A set missing from `ids.json` shows as
not published. An `ids.json` that does not match `kit.json` (another number of ids, a set the manifest lacks) is
ignored, and `npm test` fails on it.

## screen.json (tg-emoji-layout/v1)

The same layout the skill's `kit preview` and `kit compose` take (`references/emoji-kits.md`, "The layout file").
Blocks: `item` (icon + title + a second line with a `bar` and/or `subtitle`), `text`, `bar` and `chart` (any
style above, with `value`, `max`, `width` or `values`), `divider`, `inline`, `number` (big digits two lines tall:
`plate`, `value`, `title`, `subtitle`, optional `icon` from `icon_kit`), `checklist` (`style` checks or radios,
`items` with `on`/`done`/`state`, `strike_done`), `toggles`, `line` (raw runs); `buttons` are keyboard rows drawn
under the bubble (an `icon` is an inline glyph of the kit or a piece as `part:piece`, from the button's `kit`).
`title` and `about` head the demo. A `kit` on the layout, a block or a bar names another kit of this catalog by its
slug (for example brand logos with bars from a UI kit); other names mean the kit itself. `html` blocks show as their
text (the site never injects markup) and `mosaic` blocks as a note, since a mosaic lives outside the kit folder.

The demo lays the lines out as each client draws text mode, with the skill's measurements (`CLIENTS` in
`src/lib/emoji-kits.ts`, from `emoji_kit.py`): every emoji `emoji` px, centred on a line `line` px tall, so an icon's
rows overlap on Desktop, Android and iOS and stand a pixel apart on the web.

| Client | Emoji | Line | Font |
|---|---|---|---|
| Telegram Desktop, 135% | 27 | 25 | 17.5 |
| Android, 16 dp | 22.8 | 19 | 16 (neighbours overlap 0.33 px) |
| iOS, 17 pt | 24 | 22.7 | 17 |
| Web A and Web K, 16 px | 20 | 21 | 16 |

When the skill changes a measurement, a piece rule or a block, change `src/lib/emoji-kits.ts` with it and run
`scripts/emoji_kits_fixture.py` again: `tests/emoji-kits.test.ts` compares the site's layout of every screen with the
skill's own, and pins the skill's output for each piece rule.

## How the pages draw tiles

`src/components/emoji/kit-tiles.tsx` draws a part of several tiles (a 2x2 icon, a big digit) and every run of
neighbouring tiles in a line into one canvas at the device's pixel ratio, each tile on whole device pixels: no
hairline of the page between two pictures, and no tile covering a pixel of its neighbour. A part drawn whole has its
rows meet at the kit's own `seam`, the join the tiles were cut for; the chat demo overlaps the lines as each client
does. An adaptive tile is painted in the text colour, video tiles included (a white video would vanish on a light
bubble). Video tiles play inside their canvas, in step, only near the screen; with reduced motion they hold one
frame where the glyph is whole (70% of the loop for draw, pop, beat and wiggle, the start for spin, pulse and blink).

Logo labels come from `src/content/emoji-brand-titles.json` ("Google Gemini", not "Googlegemini"), the titles in the
skill's `data/emoji/kit-brands.json`; a part's own `title` in `kit.json` wins. When the skill adds brands, write the
file again from that one (slug to `title`).
