// The in-memory caches of the emoji library: what they keep has to stay small, or the server runs out of
// heap under a crawler that walks every pack.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { slimSet } from "@/lib/emoji-pack";
import { search, type SearchSource } from "@/lib/emoji-search";
import { processCache } from "@/lib/process-cache";

describe("sticker set cache", () => {
  const sticker = {
    file_id: "F1", file_unique_id: "u1", custom_emoji_id: "111", emoji: "✅", is_animated: true, is_video: false,
    needs_repainting: true, width: 100, height: 100, file_size: 9, set_name: "Pack", type: "custom_emoji",
    thumbnail: { file_id: "T1", file_unique_id: "tu1", width: 100, height: 100 }, thumb: { file_id: "T1" },
  };

  test("keeps only what the site reads", () => {
    const set = slimSet({ name: "Pack", title: "Title", sticker_type: "custom_emoji", stickers: [sticker] });
    assert.deepEqual(set, {
      name: "Pack", title: "Title", sticker_type: "custom_emoji",
      stickers: [{ file_id: "F1", custom_emoji_id: "111", emoji: "✅", is_animated: true, is_video: false, needs_repainting: true, thumbnail: { file_id: "T1" } }],
    });
  });

  test("keeps no stickers of a set that is not custom emoji", () => {
    assert.deepEqual(slimSet({ name: "Regular", sticker_type: "regular", stickers: [sticker] }).stickers, []);
  });

  test("one cache per process, however many copies of a module ask", () => {
    const first = processCache("test-cache", () => new Map<string, number>());
    assert.equal(processCache("test-cache", () => new Map<string, number>()), first);
    assert.notEqual(processCache("other-test-cache", () => new Map<string, number>()), first);
  });
});

describe("packed search index", () => {
  const emoji = (id: string, f: string, tags: string[], fw: string[] = []) => ({
    p: 0, id, f, fmt: "static" as const, ad: false, pv: true, st: false, tags, fc: [], fw,
  });
  const source: SearchSource = {
    revision: "packed-index-test",
    packs: [{ name: "Shop", title: "Shop", category: "Icons", rank: 0, tags: [], fc: [], fw: [] }],
    // a word as the emoji's own tag, as a facet word, and only through the meaning of its ordinary emoji
    emoji: [emoji("1", "⬜", [], ["rocket"]), emoji("2", "🚀", []), emoji("3", "⬜", ["rocket", "launch"])],
  };

  test("weights survive the packing: own tag, then facet word, then meaning", () => {
    const found = search(source, "rocket");
    assert.deepEqual(found.emoji.map((e) => [e.id, e.score]), [["3", 5], ["1", 3], ["2", 2]]);
  });

  test("completions come from the packed postings", () => {
    assert.ok(search(source, "lau").suggest.complete.includes("launch"));
  });

  test("a new revision replaces the index", () => {
    const next = { ...source, revision: "packed-index-test-2", emoji: [emoji("9", "⬜", ["rocket"])] };
    assert.deepEqual(search(next, "rocket").emoji.map((e) => e.id), ["9"]);
  });
});
