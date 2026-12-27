import { events } from "./demo.ts";
import { weekKeys, type Slot } from "../lib/schedule.ts";

export function demoWeek(now: Date): Slot[] {
  return weekKeys(now).map((key, i) => {
    const start = new Date(key + "T13:00:00Z");
    return {
      id: events[i].id,
      startsAt: start.toISOString(),
      endsAt: new Date(start.getTime() + 90 * 60_000).toISOString(),
    };
  });
}
