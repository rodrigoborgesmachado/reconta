import type {
  Analysis,
  Edge,
  Filters,
  Message,
  MessageKind,
  Person,
  Session,
} from "./types";
import {
  counts,
  emojis,
  increment,
  laughPattern,
  longestStreak,
  meaningful,
  wordExclusions,
  normalize,
  profanity,
  tokens,
} from "./text";
import { buildAwards } from "./awards";
export const kinds = (): Record<MessageKind, number> => ({
  text: 0,
  system: 0,
  deleted: 0,
  image: 0,
  video: 0,
  audio: 0,
  sticker: 0,
  gif: 0,
  document: 0,
  poll: 0,
  media: 0,
});
export const defaultFilters: Filters = {
  start: "",
  end: "",
  participants: [],
  excludeSystem: true,
  aliases: {},
  language: "pt",
  sessionMinutes: 30,
};
export function canonicalName(
  name: string,
  aliases: Record<string, string>,
): string {
  let current = name.normalize("NFC").trim();
  const seen = new Set<string>();
  while (
    Object.hasOwn(aliases, current) &&
    aliases[current]?.trim() &&
    !seen.has(current)
  ) {
    seen.add(current);
    current = aliases[current].normalize("NFC").trim();
  }
  return current;
}
export function filterMessages(
  messages: Message[],
  filters: Filters,
): Message[] {
  return messages.filter(
    (m) =>
      (!filters.start || m.day >= filters.start) &&
      (!filters.end || m.day <= filters.end) &&
      (!filters.excludeSystem || m.author !== null) &&
      (!filters.participants.length ||
        (m.author !== null &&
          filters.participants.includes(
            canonicalName(m.author, filters.aliases),
          ))),
  );
}
function person(name: string): Person {
  return {
    name,
    messages: 0,
    words: 0,
    characters: 0,
    emojis: 0,
    links: 0,
    laughs: 0,
    profanity: 0,
    questions: 0,
    shouting: 0,
    night: 0,
    early: 0,
    starters: 0,
    resurrections: 0,
    streak: 0,
    consecutive: 0,
    textMessages: 0,
    textCharacters: 0,
    average: 0,
    days: 0,
    first: Infinity,
    last: 0,
    longest: "",
    hours: Array(24).fill(0),
    weekdays: Array(7).fill(0),
    months: {},
    kinds: kinds(),
    wordCounts: {},
    emojiCounts: {},
    profanityCounts: {},
    daySet: new Set(),
  };
}
export function analyze(
  messages: Message[],
  filters: Filters = defaultFilters,
  progress?: (n: number) => void,
): Analysis {
  const people = new Map<string, Person>(),
    daily: Record<string, number> = {},
    monthly: Record<string, number> = {},
    yearly: Record<string, number> = {},
    weekly: Record<string, number> = {};
  const wordMap: Record<string, number> = {},
    emojiMap: Record<string, number> = {},
    badMap: Record<string, number> = {},
    laughMap: Record<string, number> = {},
    phraseMap: Record<string, number> = {},
    domainMap: Record<string, number> = {};
  const allKinds = kinds(),
    hours = Array(24).fill(0),
    weekdays = Array(7).fill(0),
    heatmap = Array.from({ length: 7 }, () => Array(24).fill(0));
  const sessions: Session[] = [],
    edges = new Map<string, Edge>();
  let session: Session | undefined,
    sessionWords: Record<string, number> = {},
    previous: Message | undefined,
    previousAuthor = "",
    run = 0,
    silence = 0,
    system = 0,
    totalWords = 0,
    totalChars = 0,
    totalEmojis = 0,
    totalLinks = 0;
  const aliases = filters.aliases;
  const selected = filterMessages(messages, filters);
  const names = [
    ...new Set(
      messages.flatMap((m) =>
        m.author ? [canonicalName(m.author, aliases)] : [],
      ),
    ),
  ];
  const mentionNames = new Map<string, string>();
  const excludedWords = wordExclusions(
    filters.excludeNames === false ? [] : [...names, ...Object.keys(aliases)],
    filters.ignoredWords || [],
  );
  for (const n of names) mentionNames.set(normalize(n.replace(/^\+/, "")), n);
  const addEdge = (source: string, target: string, type: Edge["type"]) => {
    if (source === target) return;
    const key = JSON.stringify([source, target, type]);
    const edge = edges.get(key);
    if (edge) edge.count++;
    else edges.set(key, { source, target, type, count: 1 });
  };
  const finishSession = () => {
    if (session) {
      session.words = counts(sessionWords, 8);
      session.score = Math.round(
        session.count * (1 + Math.log2(session.participants.length + 1)) +
          session.laughs * 2 +
          session.shouting +
          session.polls * 3,
      );
      sessions.push(session);
    }
  };
  let processed = 0;
  for (const m of selected) {
    if (++processed % 5000 === 0)
      progress?.(Math.round((processed / selected.length) * 95));
    allKinds[m.kind]++;
    if (!m.author) {
      system++;
      continue;
    }
    const name = canonicalName(m.author, aliases);
    let p = people.get(name);
    if (!p) {
      p = person(name);
      people.set(name, p);
    }
    const gap = previous ? m.timestamp - previous.timestamp : 0;
    silence = Math.max(silence, gap);
    const newSession =
      !previous ||
      gap > filters.sessionMinutes * 60000 ||
      (!!session && m.timestamp - session.start >= 90 * 60000);
    if (newSession) {
      finishSession();
      session = {
        id: String(m.id),
        start: m.timestamp,
        end: m.timestamp,
        count: 0,
        participants: [],
        laughs: 0,
        shouting: 0,
        polls: 0,
        score: 0,
        messageIds: [],
        words: [],
      };
      sessionWords = {};
      p.starters++;
    }
    if (gap >= 21600000) p.resurrections++;
    if (previous && previousAuthor !== name && gap <= 300000)
      addEdge(previousAuthor, name, "proximity");
    run = previousAuthor === name ? run + 1 : 1;
    p.consecutive = Math.max(p.consecutive, run);
    p.messages++;
    p.kinds[m.kind]++;
    p.daySet.add(m.day);
    p.hours[m.hour]++;
    p.weekdays[m.weekday]++;
    p.first = Math.min(p.first, m.timestamp);
    p.last = Math.max(p.last, m.timestamp);
    increment(p.months, m.day.slice(0, 7));
    if (m.hour >= 1 && m.hour < 5) p.night++;
    if (m.hour >= 5 && m.hour < 8) p.early++;
    increment(daily, m.day);
    increment(monthly, m.day.slice(0, 7));
    increment(yearly, m.day.slice(0, 4));
    const week = new Date(m.timestamp);
    week.setUTCDate(week.getUTCDate() - ((week.getUTCDay() + 6) % 7));
    increment(weekly, week.toISOString().slice(0, 10));
    hours[m.hour]++;
    weekdays[m.weekday]++;
    heatmap[m.weekday][m.hour]++;
    if (session) {
      session.end = m.timestamp;
      session.count++;
      session.messageIds.push(m.id);
      if (!session.participants.includes(name)) session.participants.push(name);
      if (m.kind === "poll") session.polls++;
    }
    if (m.kind === "text") {
      const words = tokens(m.text),
        useful = meaningful(words, filters.language, excludedWords),
        ems = emojis(m.text),
        urls = m.text.match(/https?:\/\/[^\s<>]+/gi) || [];
      totalWords += words.length;
      totalChars += m.text.length;
      totalEmojis += ems.length;
      totalLinks += urls.length;
      p.words += words.length;
      p.characters += m.text.length;
      p.emojis += ems.length;
      p.links += urls.length;
      p.textMessages++;
      p.textCharacters += m.text.length;
      if (m.text.length > p.longest.length) p.longest = m.text;
      for (const w of useful) {
        increment(wordMap, w);
        increment(p.wordCounts, w);
        increment(sessionWords, w);
      }
      for (const w of words)
        if (profanity.has(w)) {
          p.profanity++;
          increment(badMap, w);
          increment(p.profanityCounts, w);
        }
      for (let i = 0; i < words.length; i++)
        for (const size of [2, 3])
          if (i + size <= words.length) {
            const phrase = words.slice(i, i + size);
            if (
              meaningful(phrase, filters.language, excludedWords).length ===
              size
            )
              increment(phraseMap, phrase.join(" "));
          }
      for (const e of ems) {
        increment(emojiMap, e);
        increment(p.emojiCounts, e);
      }
      for (const url of urls) {
        try {
          increment(
            domainMap,
            new URL(url.replace(/[).,!?;]+$/, "")).hostname.replace(
              /^www\./,
              "",
            ),
          );
        } catch {
          /* malformed URL */
        }
      }
      const laughs = m.text.match(laughPattern) || [];
      if (laughs.length) {
        p.laughs++;
        if (session) session.laughs++;
        for (const laugh of laughs)
          increment(
            laughMap,
            /^k/i.test(laugh)
              ? "kkk"
              : /^rs/i.test(laugh)
                ? "rsrs"
                : laugh.toLowerCase(),
          );
      }
      if (m.text.includes("?")) p.questions++;
      const letters = m.text.match(/\p{L}/gu) || [];
      if (
        letters.length >= 5 &&
        letters.filter((l) => l !== l.toLowerCase()).length / letters.length >=
          0.7
      ) {
        p.shouting++;
        if (session) session.shouting++;
      }
      // Only explicit @name or @phone tokens are counted as observed mentions.
      const normalized = normalize(m.text);
      for (const mention of normalized.matchAll(/@([^\n@]+)/g)) {
        const tail = mention[1];
        for (const [candidate, target] of mentionNames)
          if (
            tail.startsWith(candidate) &&
            (!tail[candidate.length] ||
              !/[\p{L}\p{N}]/u.test(tail[candidate.length]))
          )
            addEdge(name, target, "mention");
      }
    }
    previous = m;
    previousAuthor = name;
  }
  finishSession();
  const persons = [...people.values()]
    .map((p) => ({
      ...p,
      days: p.daySet.size,
      streak: longestStreak([...p.daySet]),
      average: p.textMessages ? p.textCharacters / p.textMessages : 0,
    }))
    .sort((a, b) => b.messages - a.messages || a.name.localeCompare(b.name));
  const active = Object.keys(daily).sort(),
    start = filters.start || active[0] || "",
    end = filters.end || active[active.length - 1] || "",
    days =
      start && end
        ? Math.max(
            1,
            Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1,
          )
        : 0;
  const total = persons.reduce((sum, p) => sum + p.messages, 0),
    awards = buildAwards(persons),
    medalMap: Record<string, number> = {};
  awards
    .filter((a) => a.id !== "collector")
    .forEach((a) =>
      a.ranking
        .filter((r) => r.rank === 1)
        .forEach((r) => increment(medalMap, r.name)),
    );
  const curiosities: string[] = [];
  if (persons.length > 1)
    curiosities.push(
      persons[0].messages === persons[1].messages
        ? `${persons[0].name} e ${persons[1].name} empataram na liderança.`
        : `${persons[0].name} superou ${persons[1].name} por ${persons[0].messages - persons[1].messages} mensagens.`,
    );
  if (total)
    curiosities.push(
      `Os três participantes mais ativos representam ${((persons.slice(0, 3).reduce((s, p) => s + p.messages, 0) / total) * 100).toFixed(1)}% das mensagens.`,
    );
  if (active.length)
    curiosities.push(
      `O grupo conversou em ${active.length} dos ${days} dias analisados.`,
    );
  const chronological = (map: Record<string, number>) =>
    counts(map).sort((a, b) => a.name.localeCompare(b.name));
  return {
    total,
    system,
    words: totalWords,
    characters: totalChars,
    emojis: totalEmojis,
    links: totalLinks,
    days,
    activeDays: active.length,
    longestStreak: longestStreak(active),
    silence,
    averageGap:
      total > 1 && active.length
        ? (persons.reduce((v, p) => Math.max(v, p.last), 0) -
            persons.reduce((v, p) => Math.min(v, p.first), Infinity)) /
          (total - 1)
        : 0,
    start,
    end,
    people: persons,
    kinds: allKinds,
    daily: chronological(daily),
    monthly: chronological(monthly),
    yearly: chronological(yearly),
    weekly: chronological(weekly),
    hours: hours.map((count, i) => ({ name: `${i}h`, count })),
    weekdays: weekdays.map((count, i) => ({
      name: ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][i],
      count,
    })),
    heatmap,
    wordCounts: counts(wordMap, 300),
    emojiCounts: counts(emojiMap, 100),
    profanityCounts: counts(badMap, 100),
    laughCounts: counts(laughMap, 50),
    phrases: counts(phraseMap, 200).filter((p) => p.count > 1),
    domains: counts(domainMap, 100),
    sessions: sessions.sort((a, b) => b.score - a.score),
    edges: [...edges.values()],
    awards,
    medals: counts(medalMap),
    curiosities,
  };
}
export function comparePeople(a: Person, b: Person) {
  return {
    absolute: a.messages - b.messages,
    percent: b.messages ? ((a.messages - b.messages) / b.messages) * 100 : null,
  };
}
