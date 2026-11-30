"""Lays out every emoji kit screen in public/kits with the skill's own emoji_kit.py and writes the result to
tests/fixtures/emoji-kit-screens.json, so `npm test` can check that the site lays them out the same way.

    py -3 scripts/emoji_kits_fixture.py --skill ../telegram-bot-ui
    py -3 scripts/emoji_kits_fixture.py --skill ../telegram-bot-ui --check   # exit 1 when the fixture is stale

Each line is a list of tokens: a tile as "<kit>/<part>:<piece>" (bars, controls, charts, digits) or
"<kit>/<part>@<plate or kind>#<n>" (the n-th tile of an icon or glyph), a text run as "~<flags>|<text>" with the
flags b (bold), i (italic), s (strikethrough), u (link). Run it again after adding a kit or a screen.
"""
import argparse
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KITS = os.path.join(ROOT, "public", "kits")
OUT = os.path.join(ROOT, "tests", "fixtures", "emoji-kit-screens.json")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--skill", default=os.path.join(ROOT, "..", "telegram-bot-ui"), help="the telegram-bot-ui repository")
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    sys.path.insert(0, os.path.join(args.skill, "skills", "telegram-bot-ui", "scripts"))
    import emoji_kit as ek  # noqa: E402

    slugs = sorted(d for d in os.listdir(KITS) if os.path.isfile(os.path.join(KITS, d, "kit.json")))
    kits = {s: ek.load_kit(os.path.join(KITS, s)) for s in slugs}
    where = {}
    for slug, kit in kits.items():
        for p in kit.parts():
            if "pieces" in p:
                for name, i in p["pieces"].items():
                    where[(slug, p["set"], i)] = f"{slug}/{p['name']}:{name}"
            else:
                for n, i in enumerate(p["tiles"]):
                    where[(slug, p["set"], i)] = f"{slug}/{p['name']}@{p.get('plate') or p['kind']}#{n}"

    def token(run) -> str:
        if isinstance(run, ek.Tile):
            rel = os.path.relpath(run.path, KITS).replace(os.sep, "/")
            slug, _, key, file = rel.split("/")
            return where[(slug, key, int(file.split(".")[0]))]
        flags = "".join(f for f in "bisu" if run.get(f))
        return f"~{flags}|{run['t']}"

    out = {}
    for slug in slugs:
        for file in sorted(f for f in os.listdir(os.path.join(KITS, slug)) if re.fullmatch(r"screen[\w.-]*\.json", f)):
            with open(os.path.join(KITS, slug, file), encoding="utf-8") as fh:
                layout = json.load(fh)
            lines = ek.layout_lines(layout, kits[slug], kits=kits)
            out[f"{slug}/{file}"] = [[token(r) for r in line] for line in lines]
    # The catalog's own screens (public/kits/_showcase): each names its kit.
    showcase = os.path.join(KITS, "_showcase")
    for file in sorted(os.listdir(showcase)) if os.path.isdir(showcase) else []:
        if not file.endswith(".json"):
            continue
        with open(os.path.join(showcase, file), encoding="utf-8") as fh:
            layout = json.load(fh)
        lines = ek.layout_lines(layout, kits[layout["kit"]], kits=kits)
        out[f"_showcase/{file}"] = [[token(r) for r in line] for line in lines]

    text = json.dumps(out, ensure_ascii=False, indent=0) + "\n"
    if args.check:
        current = open(OUT, encoding="utf-8").read() if os.path.isfile(OUT) else ""
        if current != text:
            print(f"{os.path.relpath(OUT, ROOT)} is stale: run scripts/emoji_kits_fixture.py", file=sys.stderr)
            return 1
        print("fixture up to date")
        return 0
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)
    print(f"{len(out)} screens in {os.path.relpath(OUT, ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
