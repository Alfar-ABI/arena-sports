import { useEffect, useRef, useState } from "react";
import type { Broadcast } from "@/lib/catalog";
import { labels, type Locale } from "@/lib/i18n";
import Artwork from "./Artwork";
import Player from "./Player";
export default function WatchDialog({
  item,
  play,
  locale,
  close,
}: {
  item: Broadcast;
  play: boolean;
  locale: Locale;
  close: () => void;
}) {
  const [watch, setWatch] = useState(play);
  const dialog = useRef<HTMLDialogElement>(null);
  const [title, desc] = item.copy[locale],
    t = labels[locale];
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="event-title"
      onClose={(e) => {
        if (!e.currentTarget.open) close();
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const box = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom
        )
          e.currentTarget.close();
      }}
    >
      {watch ? (
        <Player item={item} t={t} title={title} />
      ) : (
        <>
          <div className="screen">
            <Artwork item={item} />
          </div>
          <h2 id="event-title">{title}</h2>
          <p>{desc}</p>
          <button onClick={() => setWatch(true)}>{t.watch}</button>
        </>
      )}
      <button onClick={() => dialog.current?.close()}>{t.close}</button>
    </dialog>
  );
}
