import type { Locale } from "./i18n.ts";

export type Slot = { id: string; startsAt: string; endsAt: string };
const timeZone = "Asia/Almaty";
const calendar = new Intl.DateTimeFormat("en-CA", {
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function dayKey(instant: Date): string {
  const parts = calendar.formatToParts(instant);
  return ["year", "month", "day"]
    .map((key) => parts.find((part) => part.type === key)!.value)
    .join("-");
}

export function weekKeys(now: Date) {
  const [year, month, day] = dayKey(now).split("-").map(Number);
  return Array.from({ length: 7 }, (_, i) =>
    new Date(Date.UTC(year, month - 1, day + i)).toISOString().slice(0, 10),
  );
}

export function slotsForDay(slots: Slot[], key: string) {
  return slots
    .filter((slot) => dayKey(new Date(slot.startsAt)) === key)
    .sort(
      (a, b) =>
        Date.parse(a.startsAt) - Date.parse(b.startsAt) ||
        a.id.localeCompare(b.id, "en"),
    );
}

export function startTime(slot: Slot, locale: Locale) {
  return new Intl.DateTimeFormat(locale + "-KZ", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(slot.startsAt));
}
