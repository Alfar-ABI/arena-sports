import type { Locale } from "./i18n.ts";
export const tabs = [
  "home",
  "live",
  "football",
  "tennis",
  "basketball",
] as const;
export type Tab = (typeof tabs)[number];
export type Sport = Exclude<Tab, "home" | "live">;
export type Broadcast = {
  id: string;
  sport: Sport;
  imageUrl: string;
  tone: string;
  live: boolean;
  progress?: number;
  copy: Record<Locale, [string, string]>;
};

const rows = ["now", "resume", "review"] as const;
export type CatalogSnapshot = {
  events: Broadcast[];
  featured: string[];
  order: Record<(typeof rows)[number], string[]>;
};
export function catalog(tab: Tab, snapshot: CatalogSnapshot) {
  const items = snapshot.events.filter(
    (e) => tab === "home" || (tab === "live" ? e.live : e.sport === tab),
  );
  const byId = new Map(items.map((e) => [e.id, e]));
  const select = (ids: string[]) => ids.flatMap((id) => byId.get(id) ?? []);
  const slides =
    tab === "home" || tab === "live"
      ? select(snapshot.featured).slice(0, 4)
      : items;
  const rails = rows
    .map((key) => ({ key, items: select(snapshot.order[key]) }))
    .filter((row) => row.items.length);
  return { slides, rails };
}
