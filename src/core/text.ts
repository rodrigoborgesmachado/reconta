import type { Count } from "./types";
const stops: Record<string, Set<string>> = {
  pt: new Set(
    "a o as os de da do das dos e é em no na nos nas um uma uns umas que para pra pro por com sem se eu tu ele ela eles elas você vocês vc vcs me te isso esse essa aqui ao ou não sim foi ser tá tô vai vou já mas como mais muito tem são meu sua seu".split(
      " ",
    ),
  ),
  en: new Set(
    "a an the is are was were be to for from in on at of and or that this it you your i we they he she my with not so have has but".split(
      " ",
    ),
  ),
  es: new Set(
    "el la los las de del y o a en un una que por para con sin se yo tú tu él ella es no sí como más mi su".split(
      " ",
    ),
  ),
};
export const normalize = (s: string) =>
  s.toLocaleLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
export function tokens(text: string): string[] {
  return (
    normalize(text.replace(/https?:\/\/\S+/gi, "")).match(/[\p{L}\p{N}]+/gu) ||
    []
  );
}
export const laughPattern =
  /\b(?:k{3,}|(?:ha){2,}h?|(?:he){2,}h?|(?:hi){2,}h?|(?:rs){2,}|(?:ja){2,}j?|lol|lmao)\b/gi;
export const profanity = new Set(
  "porra caralho merda foda foder puta puto pqp cu cacete fuck fucking shit".split(
    " ",
  ),
);
export function meaningful(words: string[], language: string): string[] {
  return words.filter(
    (w) =>
      w.length > 2 &&
      !stops[language]?.has(w) &&
      !/^(?:k{3,}|(?:ha){2,}|(?:rs){2,})$/.test(w),
  );
}
export function emojis(text: string): string[] {
  return (
    text.match(
      /(?:\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*)/gu,
    ) || []
  );
}
export const increment = (
  map: Record<string, number>,
  key: string,
  value = 1,
) => {
  Object.defineProperty(map, key, {
    value: (Object.hasOwn(map, key) ? map[key] : 0) + value,
    writable: true,
    enumerable: true,
    configurable: true,
  });
};
export const counts = (map: Record<string, number>, max = Infinity): Count[] =>
  Object.entries(map)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, max);
export function longestStreak(days: string[]): number {
  let best = 0,
    run = 0,
    previous = 0;
  for (const day of [...days].sort()) {
    const time = Date.parse(day);
    run = time - previous === 86400000 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = time;
  }
  return best;
}
