import { useEffect, useRef, useState } from "react";
import type Hls from "hls.js";
import type { Labels } from "@/lib/i18n";
import type { Source } from "@/lib/playback";
import type { Broadcast } from "@/data/demo";
import Artwork from "./Artwork";
type Status =
  | "loading"
  | "buffer"
  | "demo"
  | "playing"
  | "paused"
  | "manual"
  | "offline"
  | "error"
  | "ended";
export default function Player({
  item,
  t,
  title,
}: {
  item: Broadcast;
  t: Labels;
  title: string;
}) {
  const { id } = item;
  const ref = useRef<HTMLVideoElement>(null);
  const [status, set] = useState<Status>("loading");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const video = ref.current!;
    const abort = new AbortController();
    let engine: Hls | undefined;
    let timer: number | undefined;
    let mode: Source["mode"] = "offline";
    function stop() {
      abort.abort();
      clearTimeout(timer);
      engine?.destroy();
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    function finish(reason: Status) {
      if (abort.signal.aborted) return;
      set(reason);
      stop();
    }
    function wait(state: "loading" | "buffer") {
      set(state);
      if (timer === undefined)
        timer = window.setTimeout(() => finish("error"), 15000);
    }
    function ready(state: Status) {
      clearTimeout(timer);
      timer = undefined;
      set(state);
    }
    function start() {
      if (abort.signal.aborted) return;
      video.play().catch((err) => {
        if (abort.signal.aborted || err.name === "AbortError") return;
        if (err.name === "NotAllowedError") ready("manual");
        else finish("error");
      });
    }
    async function load() {
      const { signal } = abort;
      wait("loading");
      const res = await fetch("/api/playback?event=" + encodeURIComponent(id), {
        signal,
        cache: "no-store",
      });
      if (!res.ok) throw Error("playback");
      const source: Source = await res.json();
      if (signal.aborted) return;
      mode = source.mode;
      if (source.mode === "offline") return finish("offline");
      const opts = { signal };
      video.addEventListener(
        "playing",
        () => ready(mode === "demo" ? "demo" : "playing"),
        opts,
      );
      video.addEventListener(
        "pause",
        () => {
          if (!video.error && !video.ended) ready("paused");
        },
        opts,
      );
      video.addEventListener("ended", () => finish("ended"), opts);
      video.addEventListener("waiting", () => wait("buffer"), opts);
      video.addEventListener("error", () => finish("error"), opts);
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = source.url;
        start();
        return;
      }
      const { default: Driver } = await import("hls.js");
      if (signal.aborted) return;
      if (!Driver.isSupported()) return finish("error");
      engine = new Driver();
      engine.on(Driver.Events.ERROR, (_, e) => {
        if (e.fatal) finish("error");
      });
      engine.on(Driver.Events.MANIFEST_PARSED, start);
      engine.attachMedia(video);
      engine.loadSource(source.url);
    }
    load().catch(() => finish("error"));
    return () => {
      if (!abort.signal.aborted) stop();
    };
  }, [attempt, id]);
  const stopped =
    status === "error" || status === "offline" || status === "ended";
  return (
    <>
      <video
        ref={ref}
        aria-label={title}
        hidden={stopped}
        controls={!stopped}
        playsInline
      />
      {stopped && (
        <div className="screen">
          <Artwork item={item} priority />
        </div>
      )}
      <h2 id="event-title">{title}</h2>
      <p role="status">{t[status]}</p>
      {(status === "error" || status === "offline") && (
        <button onClick={() => retry((n) => n + 1)}>{t.retry}</button>
      )}
    </>
  );
}
