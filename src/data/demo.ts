import { brand } from "../lib/brand.ts";
import type { Locale } from "../lib/i18n.ts";
export const tabs = [
  "home",
  "live",
  "football",
  "tennis",
  "basketball",
] as const;
export type Tab = (typeof tabs)[number];
type Sport = Exclude<Tab, "home" | "live">;
export type Broadcast = {
  id: string;
  sport: Sport;
  tone: string;
  live: boolean;
  progress?: number;
  copy: Record<Locale, [string, string]>;
};
export const events: Broadcast[] = [
  {
    id: "fr-sn",
    sport: "football",
    tone: "football",
    live: true,
    copy: {
      ru: [
        "Франция — Сенегал",
        "Футбол. Первый тур группового этапа чемпионата мира. Комментаторы студии «" +
          brand +
          "».",
      ],
      kk: [
        "Франция — Сенегал",
        "Футбол. Әлем чемпионатының топтық кезеңі. «" +
          brand +
          "» студиясының комментаторлары.",
      ],
    },
  },
  {
    id: "ryb-gau",
    sport: "tennis",
    tone: "tennis",
    live: true,
    copy: {
      ru: [
        "Рыбакина — Гауфф",
        "Женский одиночный разряд. Матч на центральном корте в Париже.",
      ],
      kk: [
        "Рыбакина — Гауфф",
        "Әйелдер арасындағы жекелей сын. Париждің орталық кортындағы матч.",
      ],
    },
  },
  {
    id: "cle-chi",
    sport: "basketball",
    tone: "basketball",
    live: true,
    copy: {
      ru: [
        "Кливленд — Чикаго",
        "НБА. Встреча команд Восточной конференции в Кливленде.",
      ],
      kk: [
        "Кливленд — Чикаго",
        "ҰБА. Шығыс конференциясы командаларының Кливлендтегі кездесуі.",
      ],
    },
  },
  {
    id: "pt-ar",
    sport: "football",
    tone: "red",
    live: true,
    copy: {
      ru: [
        "Португалия — Аргентина",
        "Роналду и Месси. Классика международного футбола.",
      ],
      kk: [
        "Португалия — Аргентина",
        "Роналду мен Месси. Әлемдік футбол классикасы.",
      ],
    },
  },
  {
    id: "bub-rub",
    sport: "tennis",
    tone: "blue",
    live: true,
    copy: {
      ru: [
        "Бублик — Рублёв",
        "Турнир в Монте-Карло. Мужской одиночный разряд.",
      ],
      kk: [
        "Бублик — Рублёв",
        "Монте-Карло турнирі. Ерлер арасындағы жекелей сын.",
      ],
    },
  },
  {
    id: "lebron",
    sport: "basketball",
    tone: "amber",
    live: false,
    copy: {
      ru: ["Леброн Джеймс", "Лучшие броски и передачи сезона."],
      kk: ["Леброн Джеймс", "Маусымның үздік лақтырулары мен пастары."],
    },
  },
  {
    id: "mbappe",
    sport: "football",
    tone: "indigo",
    live: false,
    copy: {
      ru: ["Игра Мбаппе", "Разбираем игру нападающего сборной Франции."],
      kk: [
        "Мбаппенің ойыны",
        "Франция құрамасы шабуылшысының ойынын талдаймыз.",
      ],
    },
  },
  {
    id: "ryb",
    sport: "tennis",
    tone: "mint",
    live: false,
    progress: 34,
    copy: {
      ru: [
        "Путь Рыбакиной",
        "Большой теннис глазами первой ракетки Казахстана.",
      ],
      kk: [
        "Рыбакинаның жолы",
        "Үлкен теннис Қазақстанның бірінші ракеткасының көзімен.",
      ],
    },
  },
  {
    id: "hoop",
    sport: "basketball",
    tone: "orange",
    live: false,
    progress: 71,
    copy: {
      ru: ["Выше кольца", "Тренировки и матчи Леброна Джеймса."],
      kk: ["Шығыршықтан биік", "Леброн Джеймстің жаттығулары мен ойындары."],
    },
  },
  {
    id: "messi",
    sport: "football",
    tone: "purple",
    live: false,
    progress: 28,
    copy: {
      ru: ["Месси в Барселоне", "Истории испанского чемпионата."],
      kk: ["Месси Барселонада", "Испания чемпионатының оқиғалары."],
    },
  },
  {
    id: "bub",
    sport: "tennis",
    tone: "navy",
    live: false,
    copy: {
      ru: ["Подача Бублика", "Лучшие розыгрыши турнира."],
      kk: ["Бубликтің доп беруі", "Турнирдің үздік сәттері."],
    },
  },
  {
    id: "nba",
    sport: "basketball",
    tone: "copper",
    live: false,
    copy: {
      ru: ["Звёзды НБА", "Баскетбольный обзор недели."],
      kk: ["ҰБА жұлдыздары", "Аптаның баскетбол шолуы."],
    },
  },
];
const order = {
  now: ["ryb-gau", "cle-chi", "pt-ar", "bub-rub", "fr-sn"],
  resume: ["messi", "ryb", "hoop"],
  review: ["mbappe", "bub", "nba", "ryb", "messi", "hoop"],
};
export function catalog(tab: Tab) {
  const items = events.filter(
    (e) => tab === "home" || (tab === "live" ? e.live : e.sport === tab),
  );
  const slides = tab === "home" || tab === "live" ? items.slice(0, 4) : items;
  const rails = (["now", "resume", "review"] as const)
    .map((key) => ({
      key,
      items: order[key].flatMap((id) => items.filter((e) => e.id === id)),
    }))
    .filter((row) => row.items.length);
  return { slides, rails };
}
