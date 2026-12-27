import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { demoCatalog, events } from "../src/data/demo.ts";
import { catalog, tabs } from "../src/lib/catalog.ts";
import { resolveSource } from "../src/lib/playback.ts";
import { playlist } from "../src/lib/manifest.ts";
import { retryDelay } from "../src/lib/retry.ts";
import { demoWeek } from "../src/data/program.ts";
import {
  dayKey,
  weekKeys,
  slotsForDay,
  startTime,
} from "../src/lib/schedule.ts";

test("Astana day boundaries, leap February and new year", () => {
  assert.equal(dayKey(new Date("2026-01-01T18:59:59Z")), "2026-01-01");
  assert.equal(dayKey(new Date("2026-01-01T19:00:00Z")), "2026-01-02");
  assert.equal(weekKeys(new Date("2026-12-31T10:00Z"))[1], "2027-01-01");
  assert.equal(weekKeys(new Date("2028-02-28T10:00Z"))[1], "2028-02-29");
  assert.equal(weekKeys(new Date("2027-02-28T10:00Z"))[1], "2027-03-01");
});

test("demo has seven distinct events, ordered by start and slug", () => {
  const now = new Date("2026-12-31T22:30Z");
  const slots = demoWeek(now);
  assert.equal(new Set(slots.map((s) => s.id)).size, 7);
  assert.deepEqual(
    slots.map((s) => dayKey(new Date(s.startsAt))),
    weekKeys(now),
  );
  for (const s of slots) {
    assert.equal(Date.parse(s.endsAt) - Date.parse(s.startsAt), 5400000);
    for (const locale of ["ru", "kk"])
      assert.equal(startTime(s, locale), "18:00");
  }
  assert.deepEqual(slotsForDay(slots, "2026-12-31"), []);
  const early = { ...slots[0], id: "z", startsAt: "2027-01-01T12:30Z" };
  const late = { ...slots[0], id: "a" };
  assert.deepEqual(slotsForDay([...slots, late, early], "2027-01-01"), [
    early,
    late,
    slots[0],
  ]);
});

test("only one automatic retry on a transient failure and never during pause", () => {
  const transient = ["network", "timeout", "server"];
  const permanent = ["denied", "offline", "ended", "media", "unsupported"];
  for (const reason of [...transient, ...permanent]) {
    for (const used of [true, false]) {
      for (const paused of [true, false]) {
        const expected =
          transient.includes(reason) && !used && !paused ? 2000 : null;
        assert.equal(retryDelay(reason, used, paused), expected, reason);
      }
    }
  }
});
test("source routing is explicit and never accepts ingest or unrecognised modes", () => {
  const id = "fr-sn",
    url = "https://example.org/sport.m3u8";
  assert.deepEqual(resolveSource({}, id), {
    mode: "demo",
    url: "/api/demo/live.m3u8",
  });
  const hls = { ARENA_SOURCE: "hls", ARENA_HLS_URL: url };
  assert.deepEqual(resolveSource(hls, id), { mode: "hls", url });
  assert.equal(resolveSource(hls, "other").mode, "offline");
  for (const value of [
    "http://tv.co/l.m3u8",
    "rtmps://tv.co/l.m3u8",
    url + "?key=x",
    "https://example@cdn.example.org/l.m3u8",
    "bad",
    "",
  ])
    assert.equal(
      resolveSource({ ...hls, ARENA_HLS_URL: value }, id).mode,
      "offline",
    );
  for (const mode of ["offline", "mux", "typo", "hls"])
    assert.equal(resolveSource({ ARENA_SOURCE: mode }, id).mode, "offline");
  assert.equal(
    resolveSource(
      { ARENA_SOURCE: "mux", ARENA_MUX_PLAYBACK_ID: "ab123456" },
      id,
    ).url,
    "https://stream.mux.com/ab123456.m3u8",
  );
});
test("live playlist advances, has five segments and signals PTS resets", () => {
  for (let i = 0; i < 18; i++) {
    const p = playlist(2000 * i);
    assert.match(p, new RegExp("MEDIA-SEQUENCE:" + i + "\\n"));
    assert.ok(!p.includes("ENDLIST"));
    const parts = p.split("\n").filter((s) => s.startsWith("/demo"));
    assert.equal(parts.length, 5);
    assert.equal(parts[0], "/demo/feed" + (i % 6) + ".ts");
    assert.equal(
      (p.match(/DISCONTINUITY\n/g) || []).length,
      Number(i % 6 >= 2),
    );
    assert.ok(p.includes("DISCONTINUITY-SEQUENCE:" + Math.floor(i / 6) + "\n"));
    assert.equal(readFileSync("public" + parts[0])[0], 0x47);
  }
});
test("localized catalog, local artwork and filtered rails", () => {
  assert.equal(new Set(events.map((e) => e.id)).size, events.length);
  for (const e of events) {
    assert.match(readFileSync("public/art/" + e.sport + ".svg", "utf8"), /<svg/);
    for (const lang of ["ru", "kk"])
      assert.ok(e.copy[lang].every((s) => s.trim()));
  }
  for (const tab of tabs) {
    const { slides, rails } = catalog(tab, demoCatalog);
    assert.ok(slides.length && rails.length);
    for (const e of [...slides, ...rails.flatMap((r) => r.items)])
      assert.ok(tab === "home" || (tab === "live" ? e.live : e.sport === tab));
  }
});

test("catalog keeps editorial order, ignores missing ids and handles empty results", () => {
  const { slides, rails } = catalog("home", demoCatalog);
  assert.deepEqual(
    slides.map((e) => e.id),
    ["fr-sn", "ryb-gau", "cle-chi", "pt-ar"],
  );
  assert.deepEqual(
    rails.map((r) => r.items.length),
    [5, 3, 6],
  );
  for (const row of rails)
    assert.deepEqual(
      row.items.map((e) => e.id),
      demoCatalog.order[row.key],
    );
  assert.deepEqual(catalog("home", { ...demoCatalog, events: [] }), {
    slides: [],
    rails: [],
  });
  const filtered = catalog("home", {
    ...demoCatalog,
    order: { ...demoCatalog.order, now: ["404", "fr-sn"] },
  });
  assert.deepEqual(
    filtered.rails[0].items.map((e) => e.id),
    ["fr-sn"],
  );
});
