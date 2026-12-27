import { useEffect, useRef, useState } from "react";
import type { Broadcast } from "@/lib/catalog";
import { labels, type Locale } from "@/lib/i18n";
import Artwork from "./Artwork";
type Select = (item: Broadcast, play: boolean) => void;
type Context = { locale: Locale; open: Select };
function Arrows({
  locale,
  step,
}: {
  locale: Locale;
  step: (n: number) => void;
}) {
  const t = labels[locale];
  return (
    <div className="arrows">
      {[-1, 1].map((n) => (
        <button
          key={n}
          aria-label={n < 0 ? t.prev : t.next}
          onClick={() => step(n)}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 20 20"
            style={{ transform: "scaleX(" + n + ")" }}
          >
            <path d="M7 4l6 6-6 6" fill="none" stroke="white" strokeWidth="2" />
          </svg>
        </button>
      ))}
    </div>
  );
}
export function Hero({
  slides,
  locale,
  open,
}: Context & { slides: Broadcast[] }) {
  const [index, set] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const t = labels[locale],
    item = slides[index];
  if (!item) return <div id="hero">{t.empty}</div>;
  const [title, desc] = item.copy[locale];
  const step = (n: number) =>
    set((i) => (i + n + slides.length) % slides.length);
  return (
    <div
      id="hero"
      onTouchStart={(e) => {
        const p = e.touches[0];
        start.current = { x: p.clientX, y: p.clientY };
      }}
      onTouchEnd={(e) => {
        const p = e.changedTouches[0];
        if (!start.current) return;
        const dx = start.current.x - p.clientX;
        if (
          Math.abs(dx) > 55 &&
          Math.abs(dx) > Math.abs(start.current.y - p.clientY)
        )
          step(Math.sign(dx));
        start.current = null;
      }}
    >
      <Artwork key={item.id} item={item} priority />
      <div id="copy" aria-live="polite" key={"copy-" + item.id}>
        <small>
          {item.live ? (
            <>
              <em />
              {t.live}
            </>
          ) : (
            t.record
          )}{" "}
          &nbsp;·&nbsp; {t[item.sport]}
        </small>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      <div className="actions">
        <button onClick={() => open(item, true)}>
          <svg width="14" height="16" viewBox="0 0 14 16">
            <path d="M1 1L13 8 1 15Z" />
          </svg>
          {t.watch}
        </button>
        <button onClick={() => open(item, false)}>{t.info}</button>
      </div>
      <div className="line flex items-center">
        <div className="dots">
          {slides.map((s, i) => (
            <button
              key={s.id}
              className={i === index ? "on" : ""}
              aria-current={i === index}
              aria-label={s.copy[locale][0]}
              onClick={() => set(i)}
            />
          ))}
        </div>
        <Arrows locale={locale} step={step} />
      </div>
    </div>
  );
}
export function Card({
  item,
  locale,
  open,
  progress,
}: Context & { item: Broadcast; progress: boolean }) {
  return (
    <button className="card" onClick={() => open(item, false)}>
      <Artwork item={item} />
      <span>
        {item.live && (
          <>
            <em />
            LIVE ·{" "}
          </>
        )}
        {labels[locale][item.sport]}
      </span>
      <strong>{item.copy[locale][0]}</strong>
      {progress && item.progress && (
        <ins style={{ width: item.progress + "%" }} />
      )}
    </button>
  );
}
export function Rail({
  items,
  locale,
  open,
  title,
}: Context & { items: Broadcast[]; title: "now" | "resume" | "review" }) {
  const ref = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const node = ref.current!;
    const observer = new ResizeObserver(() =>
      setOverflow(node.scrollWidth > node.clientWidth),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [items.length]);
  function step(n: number) {
    const node = ref.current!;
    node.scrollBy({
      left: n * node.children[0].clientWidth * 1.06,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <section>
      <div className="line flex items-center">
        <h2>{labels[locale][title]}</h2>
        {overflow && <Arrows locale={locale} step={step} />}
      </div>
      <div className="rail" ref={ref}>
        {items.map((item) => (
          <Card
            key={item.id}
            item={item}
            locale={locale}
            open={open}
            progress={title === "resume"}
          />
        ))}
      </div>
    </section>
  );
}
