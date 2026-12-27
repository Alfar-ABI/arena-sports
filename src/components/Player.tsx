import { useEffect, useRef, useState } from "react";
import type Hls from "hls.js";
import type { Labels } from "@/lib/i18n";
import type { Source } from "@/lib/playback";
import type { Broadcast } from "@/lib/catalog";
import { retryDelay, type StopReason } from "@/lib/retry";
import Artwork from "./Artwork";
type Status =
  | "loading"
  | "reconnecting"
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
  const autoRetryUsed = useRef(false);
  const delay = useRef<number | null>(null);

  useEffect(() => {
    if (status !== "reconnecting" || delay.current === null) return;
    const timer = window.setTimeout(() => retry((n) => n + 1), delay.current);
    return () => clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    const video = ref.current!;
    const abort = new AbortController();
    let engine: Hls | undefined;
    let timer: number | undefined;
    let mode: Source["mode"] = "offline";
    let started = false;
    let pausedByUser = false;
    function stop() {
      abort.abort();
      clearTimeout(timer);
      engine?.destroy();
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    function finish(reason: StopReason) {
      if (abort.signal.aborted) return;
      stop();
      delay.current = retryDelay(reason, autoRetryUsed.current, pausedByUser);
      if (delay.current !== null) {
        autoRetryUsed.current = true;
        set("reconnecting");
      } else {
        set(reason === "offline" || reason === "ended" ? reason : "error");
      }
    }
    function wait(state: "loading" | "buffer") {
      set(state);
      if (timer === undefined)
        timer = window.setTimeout(() => finish("timeout"), 15000);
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
        else finish("media");
      });
    }
    async function load() {
      const { signal } = abort;
      wait("loading");
      let res: Response;
      try {
        res = await fetch("/api/playback?event=" + encodeURIComponent(id), {
          signal,
          cache: "no-store",
        });
      } catch {
        return finish("network");
      }
      if (!res.ok) return finish(res.status >= 500 ? "server" : "denied");
      const source: Source = await res.json();
      if (signal.aborted) return;
      mode = source.mode;
      if (source.mode === "offline") return finish("offline");
      const opts = { signal };
      video.addEventListener(
        "play",
        () => {
          pausedByUser = false;
        },
        opts,
      );
      video.addEventListener(
        "playing",
        () => {
          started = true;
          ready(mode === "demo" ? "demo" : "playing");
        },
        opts,
      );
      video.addEventListener(
        "pause",
        () => {
          if (started && !video.error && !video.ended) {
            pausedByUser = true;
            ready("paused");
          }
        },
        opts,
      );
      video.addEventListener("ended", () => finish("ended"), opts);
      video.addEventListener(
        "waiting",
        () => {
          if (!pausedByUser) wait("buffer");
        },
        opts,
      );
      video.addEventListener("error", () => finish("media"), opts);
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = source.url;
        start();
        return;
      }
      const { default: Driver } = await import("hls.js");
      if (signal.aborted) return;
      if (!Driver.isSupported()) return finish("unsupported");
      engine = new Driver();
      engine.on(Driver.Events.ERROR, (_, e) => {
        if (!e.fatal) return;
        if (e.type !== Driver.ErrorTypes.NETWORK_ERROR) return finish("media");
        const code = e.response?.code;
        finish(code && code >= 400 && code < 500 ? "denied" : "network");
      });
      engine.on(Driver.Events.MANIFEST_PARSED, start);
      engine.attachMedia(video);
      engine.loadSource(source.url);
    }
    load().catch(() => finish("media"));
    return () => {
      if (!abort.signal.aborted) stop();
    };
  }, [attempt, id]);
  const stopped =
    status === "error" ||
    status === "offline" ||
    status === "ended" ||
    status === "reconnecting";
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
        <button
          onClick={() => {
            autoRetryUsed.current = false;
            retry((n) => n + 1);
          }}
        >
          {t.retry}
        </button>
      )}
    </>
  );
}
