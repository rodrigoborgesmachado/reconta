import { canonicalName } from "./analysis";
import type { Analysis, ConversationRecap, Filters, Message } from "./types";

export interface RecallWindow {
  id: string;
  date: string;
  messages: { id: number; author: string; text: string }[];
}
const occasion =
  /\b(anivers[aá]rio|parab[eé]ns|consegui|conseguimos|nasceu|casamento|formei|viagem|encontro|saudade|lembram|obrigad[oa]|comemorar|combinado|bora marcar)\b/iu;

// Select complete conversational neighborhoods across the year, never infer
// a topic from word frequency. Only the model sees the selected text.
export function recallWindows(
  messages: Message[],
  a: Analysis,
  year: string,
  filters: Filters,
  viewer = "",
): RecallWindow[] {
  const selected = messages
    .filter(
      (m) =>
        m.author &&
        (m.kind === "text" || m.kind === "poll") &&
        (!year || m.day.startsWith(year + "-")),
    )
    .sort((a, b) => a.timestamp - b.timestamp);
  const aliases = new Map(
    a.people.map((p, i) => [p.name, `Participante ${i + 1}`]),
  );
  const names = [
    ...new Set([
      ...a.people.map((p) => p.name),
      ...selected.map((m) => m.author!),
    ]),
  ].sort((a, b) => b.length - a.length);
  const mask = (text: string) => {
    let value = text
      .replace(/https?:\/\/\S+/gi, "[link]")
      .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[e-mail]")
      .replace(/\+?\d[\d ()-]{8,}\d/g, "[telefone]");
    for (const name of names) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      value = value.replace(
        new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, "giu"),
        (_, prefix) =>
          prefix +
          (aliases.get(canonicalName(name, filters.aliases)) || "Participante"),
      );
    }
    return value.length > 900 ? value.slice(0, 900) + "…" : value;
  };
  const candidates: {
    start: number;
    end: number;
    score: number;
    center: number;
    month: string;
  }[] = [];
  let start = 0,
    score = 0,
    center = 0,
    best = -1;
  const finish = (end: number) => {
    if (end - start >= 2)
      candidates.push({
        start,
        end,
        score: score + Math.min(end - start, 30),
        center,
        month: selected[start].day.slice(0, 7),
      });
  };
  for (let i = 0; i < selected.length; i++) {
    if (
      i > start &&
      (selected[i].timestamp - selected[i - 1].timestamp > 30 * 60000 ||
        selected[i].timestamp - selected[start].timestamp > 90 * 60000)
    ) {
      finish(i);
      start = i;
      score = 0;
      center = i;
      best = -1;
    }
    const m = selected[i],
      weight =
        (occasion.test(m.text) ? 8 : 0) +
        (viewer && canonicalName(m.author!, filters.aliases) === viewer
          ? 3
          : 0) +
        (/[😂🤣]|k{3,}|(?:ha){2,}/iu.test(m.text) ? 2 : 0);
    score += weight;
    if (weight > best) {
      best = weight;
      center = i;
    }
  }
  finish(selected.length);
  const ranked = candidates.sort(
      (a, b) => b.score - a.score || a.start - b.start,
    ),
    chosen: typeof candidates = [],
    months = new Set<string>();
  for (const candidate of ranked) {
    if (!months.has(candidate.month)) {
      chosen.push(candidate);
      months.add(candidate.month);
    }
    if (chosen.length === 12) break;
  }
  // Short histories can still contain several independent conversations.
  for (const candidate of ranked) {
    if (chosen.length >= 12) break;
    if (!chosen.includes(candidate)) chosen.push(candidate);
  }
  return chosen
    .sort((a, b) => a.start - b.start)
    .flatMap((c) => {
      const from = Math.max(c.start, Math.min(c.center - 8, c.end - 24));
      let budget = 3800;
      const excerpt = [];
      for (const m of selected.slice(from, Math.min(c.end, from + 24))) {
        const text = mask(m.text);
        if (!text.trim() || text.length > budget) continue;
        budget -= text.length;
        excerpt.push({
          id: m.id,
          author:
            aliases.get(canonicalName(m.author!, filters.aliases)) ||
            "Participante",
          text,
        });
      }
      return excerpt.length >= 2
        ? [
            {
              id: `window-${selected[from].id}`,
              date: selected[from].day,
              messages: excerpt,
            },
          ]
        : [];
    });
}

export function restoreRecapNames(
  recap: ConversationRecap,
  a: Analysis,
): ConversationRecap {
  const name = (text: string) =>
    text.replace(
      /Participante (\d+)(?!\d)/gi,
      (whole, n) => a.people[Number(n) - 1]?.name || whole,
    );
  return {
    ...recap,
    openingTitle: name(recap.openingTitle),
    openingText: name(recap.openingText),
    closingTitle: name(recap.closingTitle),
    closingText: name(recap.closingText),
    memories: recap.memories.map((m) => ({
      ...m,
      title: name(m.title),
      summary: name(m.summary),
      quotes: m.quotes.map((q) => ({
        ...q,
        author: name(q.author),
        text: name(q.text),
      })),
    })),
  };
}
