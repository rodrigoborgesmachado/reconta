import type { Analysis, Filters, Message } from "./types";
import { analyze, canonicalName } from "./analysis";
import { tokens } from "./text";
export function anonymizeReport(a: Analysis): Analysis {
  const names = new Map(
      a.people.map((p, i) => [p.name, `Participante ${i + 1}`]),
    ),
    sensitive = new Set(a.people.flatMap((p) => tokens(p.name)));
  const name = (value: string) => names.get(value) || value;
  const mask = (value: string) =>
    [...names]
      .sort((x, y) => y[0].length - x[0].length)
      .reduce((s, [original, alias]) => s.split(original).join(alias), value);
  return {
    ...a,
    people: a.people.map((p) => ({
      ...p,
      name: name(p.name),
      longest: "",
      wordCounts: Object.fromEntries(
        Object.entries(p.wordCounts).filter(([w]) => !sensitive.has(w)),
      ),
    })),
    wordCounts: a.wordCounts.filter((w) => !sensitive.has(w.name)),
    sessions: a.sessions.map((s) => ({
      ...s,
      participants: s.participants.map(name),
      words: s.words.filter((w) => !sensitive.has(w.name)),
    })),
    awards: a.awards.map((award) => ({
      ...award,
      phrase: mask(award.phrase),
      ranking: award.ranking.map((r) => ({ ...r, name: name(r.name) })),
    })),
    medals: a.medals.map((m) => ({ ...m, name: name(m.name) })),
    curiosities: a.curiosities.map(mask),
    edges: a.edges.map((e) => ({
      ...e,
      source: name(e.source),
      target: name(e.target),
    })),
  };
}
export function exportAnalysis(
  messages: Message[],
  filters: Filters,
  anonymous: boolean,
  excluded: string[],
) {
  const original = [
    ...new Set(
      messages.flatMap((m) =>
        m.author ? [canonicalName(m.author, filters.aliases)] : [],
      ),
    ),
  ];
  const aliases = new Map(original.map((n, i) => [n, `Participante ${i + 1}`]));
  const selected = messages
    .filter(
      (m) =>
        m.author &&
        !excluded.includes(canonicalName(m.author, filters.aliases)),
    )
    .map((m) => {
      const name = canonicalName(m.author!, filters.aliases);
      return { ...m, author: anonymous ? aliases.get(name)! : name };
    });
  const result = analyze(selected, {
    ...filters,
    aliases: {},
    participants: filters.participants.map((n) =>
      anonymous ? aliases.get(n) || n : n,
    ),
  });
  if (anonymous) {
    const sensitive = new Set(original.flatMap(tokens));
    result.wordCounts = result.wordCounts.filter((w) => !sensitive.has(w.name));
    result.sessions = result.sessions.map((s) => ({
      ...s,
      words: s.words.filter((w) => !sensitive.has(w.name)),
    }));
    result.people = result.people.map((p) => ({
      ...p,
      longest: "",
      wordCounts: Object.fromEntries(
        Object.entries(p.wordCounts).filter(([w]) => !sensitive.has(w)),
      ),
    }));
  }
  return result;
}
