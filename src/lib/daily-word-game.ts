import catalog from "../data/daily-word-games-v1.json";
export const firstGameDay = "2026-12-08";
const dayMs = 86_400_000;
export function mountainDay(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Denver",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
export function dailyWordGame(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const instant = Date.parse(day + "T00:00:00Z");
  if (!Number.isFinite(instant) || new Date(instant).toISOString().slice(0, 10) !== day)
    return null;
  const index = (instant - Date.parse(firstGameDay + "T00:00:00Z")) / dayMs;
  if (index < 0) return null;
  const module = catalog[index % catalog.length];
  const set = module.sets[Math.floor(index / catalog.length) % module.sets.length];
  const title = module.id
    .split("-")
    .map(
      (s) =>
        ({ lds: "LDS", k12: "K–12", ob: "OB", gyn: "GYN", or: "OR" })[s] ??
        s[0].toUpperCase() + s.slice(1),
    )
    .join(" ");
  const words = set.words.map(([es, en]) => {
    const chars = [...es],
      letters = chars.flatMap((c, i) => (/\p{L}/u.test(c) ? [i] : []));
    const at = letters[Math.floor(letters.length / 2)],
      answer = chars[at].toLowerCase();
    chars[at] = "_";
    return { es, en, masked: chars.join(""), answer };
  });
  return { day, number: index + 1, module: module.id, title, lesson: set.lesson, words };
}
