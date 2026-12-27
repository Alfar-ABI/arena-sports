"use client";
import { useState } from "react";
import { brand } from "@/lib/brand";
import { labels, type Locale } from "@/lib/i18n";
import {
  catalog,
  tabs,
  type Broadcast,
  type Tab,
  type CatalogSnapshot,
} from "@/lib/catalog";
import { Hero, Rail } from "./Catalog";
import WatchDialog from "./WatchDialog";
export default function Home({
  locale,
  snapshot,
}: {
  locale: Locale;
  snapshot: CatalogSnapshot;
}) {
  const [tab, setTab] = useState<Tab>("home");
  const [modal, setModal] = useState<{ item: Broadcast; play: boolean } | null>(
    null,
  );
  const [revision, reset] = useState(0);
  const { slides, rails } = catalog(tab, snapshot);
  function select(next: Tab) {
    setTab(next);
    reset((r) => r + 1);
    window.scrollTo(0, 0);
    document
      .querySelector("header nav")
      ?.children[tabs.indexOf(next)].scrollIntoView({
        inline: "nearest",
        block: "nearest",
      });
  }
  const open = (item: Broadcast, play: boolean) => setModal({ item, play });
  return (
    <>
      <header>
        <button id="brand" onClick={() => select("home")}>
          <i />
          {brand}
        </button>
        <nav>
          {tabs.map((id) => (
            <button
              key={id}
              aria-pressed={tab === id}
              className={tab === id ? "on" : ""}
              onClick={() => select(id)}
            >
              {labels[locale][id]}
            </button>
          ))}
        </nav>
      </header>
      <Hero key={revision} locale={locale} slides={slides} open={open} />
      <main key={"rails-" + revision}>
        {rails.map((row) => (
          <Rail
            key={row.key}
            title={row.key}
            items={row.items}
            locale={locale}
            open={open}
          />
        ))}
      </main>
      {modal && (
        <WatchDialog {...modal} locale={locale} close={() => setModal(null)} />
      )}
    </>
  );
}
