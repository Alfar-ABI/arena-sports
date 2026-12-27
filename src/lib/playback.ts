export type Source =
  { mode: "demo" | "hls" | "mux"; url: string } | { mode: "offline" };
export function resolveSource(
  env: Record<string, string | undefined>,
  id: string,
): Source {
  const mode = env.ARENA_SOURCE ?? "demo";
  if (mode === "demo") return { mode, url: "/api/demo/live.m3u8" };
  if (id !== (env.ARENA_EVENT ?? "fr-sn")) return { mode: "offline" };
  const key = env.ARENA_MUX_PLAYBACK_ID;
  if (mode === "mux" && key && /^[a-zA-Z0-9]{8,128}$/.test(key))
    return { mode, url: "https://stream.mux.com/" + key + ".m3u8" };
  if (mode === "hls") {
    try {
      const url = new URL(env.ARENA_HLS_URL ?? "");
      if (
        url.protocol === "https:" &&
        !url.username &&
        !url.password &&
        !url.search &&
        !url.hash &&
        url.pathname.endsWith(".m3u8")
      )
        return { mode, url: url.href };
    } catch {
      /* Incomplete configuration must never fall back to a demo. */
    }
  }
  return { mode: "offline" };
}
