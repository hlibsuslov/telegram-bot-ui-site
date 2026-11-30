"""Writes a still PNG beside every video tile of the kits in public/kits (tiles/s1/010.webm -> 010.still.png), so a
page shows the part at once and the video takes over when it has a frame. The frame is where the glyph is whole:
70% of the loop for the draw, pop, beat and wiggle motions, the start for spin, pulse, blink and live bars (the
motion curves of the skill's emoji_kit.py _motion). Needs ffmpeg and ffprobe with libvpx (VP9 with alpha).

    py -3 scripts/kit_stills.py            # every kit, only tiles without a still
    py -3 scripts/kit_stills.py --force    # write them all again (after a kit's videos change)
"""
import json
import os
import subprocess
import sys

KITS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "kits")
STILL_AT = {"spin": 0.0, "pulse": 0.0, "blink": 0.0, "draw": 0.7, "pop": 0.7, "beat": 0.7, "wiggle": 0.7}
DEFAULT_AT = 0.7


def duration(path: str) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                         capture_output=True, text=True, check=True).stdout.strip()
    return float(out or 0)


def still(video: str, png: str, at: float) -> None:
    t = max(0.0, duration(video) * at - 0.01)
    # libvpx-vp9 decodes the alpha channel; ffmpeg's own VP9 decoder would drop it.
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-c:v", "libvpx-vp9", "-ss", f"{t:.3f}", "-i", video,
                    "-frames:v", "1", "-pix_fmt", "rgba", png], check=True)


def main() -> int:
    force = "--force" in sys.argv
    written = 0
    for slug in sorted(os.listdir(KITS)):
        path = os.path.join(KITS, slug, "kit.json")
        if slug.startswith("_") or not os.path.isfile(path):
            continue
        with open(path, encoding="utf-8") as fh:
            manifest = json.load(fh)
        for s in manifest.get("sets", []):
            motion = {}
            for p in s.get("parts", []):
                for i in p.get("tiles") or list((p.get("pieces") or {}).values()):
                    motion.setdefault(i, p.get("motion") or ("" if p.get("pieces") else "draw"))
            for i, t in enumerate(s.get("tiles", [])):
                if t.get("format") != "video" or not str(t.get("file", "")).endswith(".webm"):
                    continue
                video = os.path.join(KITS, slug, t["file"])
                png = video[:-len(".webm")] + ".still.png"
                if os.path.exists(png) and not force:
                    continue
                still(video, png, STILL_AT.get(motion.get(i, ""), DEFAULT_AT) if motion.get(i) else 0.0)
                written += 1
    print(f"{written} stills written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
