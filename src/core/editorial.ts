import type { Analysis, Filters, Session } from "./types";
import { meaningful, tokens, wordExclusions } from "./text";
export function wordHighlights(
  a: Pick<Analysis, "people" | "wordCounts">,
  filters: Pick<Filters, "language" | "ignoredWords" | "excludeNames">,
) {
  const excluded = wordExclusions(
    filters.excludeNames === false ? [] : a.people.map((p) => p.name),
    filters.ignoredWords || [],
  );
  return a.wordCounts.filter(
    (w) => meaningful([w.name], filters.language, excluded).length > 0,
  );
}
export function cleanAnalysisWords(
  a: Analysis,
  filters: Pick<Filters, "language" | "ignoredWords" | "excludeNames">,
): Analysis {
  const excluded = wordExclusions(
    filters.excludeNames === false ? [] : a.people.map((p) => p.name),
    filters.ignoredWords || [],
  );
  const useful = (word: string) =>
    meaningful([word], filters.language, excluded).length > 0;
  const keep = (list: Analysis["wordCounts"]) =>
    list.filter((w) => useful(w.name));
  return {
    ...a,
    wordCounts: keep(a.wordCounts),
    phrases: a.phrases.filter((p) => {
      const words = tokens(p.name);
      return words.every(useful);
    }),
    people: a.people.map((p) => ({
      ...p,
      wordCounts: Object.fromEntries(
        Object.entries(p.wordCounts).filter(([w]) => useful(w)),
      ),
    })),
    sessions: a.sessions.map((s) => ({ ...s, words: keep(s.words) })),
  };
}
export function momentTitle(s: Session) {
  if (s.laughs >= 3 && s.laughs / Math.max(1, s.count) >= 0.15)
    return "Uma sequência de risadas";
  if (s.count >= 30 && s.end - s.start <= 30 * 60000) return "O papo acelerou";
  if (s.participants.length >= 6) return "Muita gente na conversa";
  return `Conversa de ${new Date(s.start).toLocaleDateString("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" })}`;
}
