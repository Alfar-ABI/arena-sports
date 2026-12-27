// Six contiguous two-second segments. Mark the PTS reset at every loop.
export function playlist(nowMs: number) {
  const first = Math.floor(nowMs / 2000);
  const tags = [
    "#EXTM3U",
    "#EXT-X-VERSION:3",
    "#EXT-X-TARGETDURATION:2",
    "#EXT-X-MEDIA-SEQUENCE:" + first,
    "#EXT-X-DISCONTINUITY-SEQUENCE:" + Math.floor(first / 6),
  ];
  for (let i = first; i < first + 5; i++) {
    if (i > first && i % 6 === 0) tags.push("#EXT-X-DISCONTINUITY");
    tags.push("#EXTINF:2.000,", "/demo/feed" + (i % 6) + ".ts");
  }
  return tags.join("\n") + "\n";
}
