import { canonicalName } from "./analysis";
import { laughPattern } from "./text";
import type {
  Analysis,
  ConversationRecap,
  Filters,
  Message,
  MessageKind,
} from "./types";

export interface RecallWindow {
  id: string;
  date: string;
  messages: { id: number; author: string; text: string }[];
}

const GAP = 25 * 60000,
  MAX_WINDOWS = 24,
  MAX_PER_MONTH = 5,
  MAX_MESSAGES = 160,
  MIN_MESSAGES = 8,
  MESSAGE_CHARS = 500,
  WINDOW_CHARS = 9000,
  TOTAL_CHARS = 170000;

const placeholders: Partial<Record<MessageKind, string>> = {
  image: "[foto]",
  video: "[vídeo]",
  audio: "[áudio]",
  sticker: "[figurinha]",
  gif: "[gif]",
  document: "[documento]",
  media: "[mídia]",
  deleted: "[mensagem apagada]",
};

interface Conversation {
  messages: Message[];
  score: number;
  month: string;
}

const laughs = (text: string) =>
  (text.match(laughPattern)?.length || 0) + (/[😂🤣💀]/u.test(text) ? 1 : 0);

function densest(messages: Message[]): Message[] {
  if (messages.length <= MAX_MESSAGES) return messages;
  let best = 0,
    bestScore = -Infinity;
  for (let i = 0; i + MAX_MESSAGES <= messages.length; i += 10) {
    const slice = messages.slice(i, i + MAX_MESSAGES),
      span = slice[slice.length - 1].timestamp - slice[0].timestamp,
      score =
        slice.reduce((sum, m) => sum + laughs(m.text), 0) * 60000 - span / 10;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return messages.slice(best, best + MAX_MESSAGES);
}

// The conversations that moved the group the most: volume, people involved,
// pace and laughter. Each one is sent whole (or its densest stretch).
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
        m.kind !== "system" &&
        (!year || m.day.startsWith(year + "-")),
    )
    .sort((a, b) => a.timestamp - b.timestamp);
  const aliases = new Map(
    a.people.map((p, i) => [p.name, `Participante ${i + 1}`]),
  );
  const alias = (author: string) =>
    aliases.get(canonicalName(author, filters.aliases)) || "Participante";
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
        (_, prefix) => prefix + alias(name),
      );
    }
    return value.length > MESSAGE_CHARS
      ? value.slice(0, MESSAGE_CHARS) + "…"
      : value;
  };
  const conversations: Conversation[] = [];
  const close = (group: Message[]) => {
    if (group.length < MIN_MESSAGES) return;
    const authors = new Set(group.map((m) => m.author)).size;
    if (authors < 2) return;
    const minutes = Math.max(
        10,
        (group[group.length - 1].timestamp - group[0].timestamp) / 60000,
      ),
      laughter = group.reduce((sum, m) => sum + laughs(m.text), 0),
      mine = viewer
        ? group.filter(
            (m) => canonicalName(m.author!, filters.aliases) === viewer,
          ).length
        : 0;
    conversations.push({
      messages: group,
      month: group[0].day.slice(0, 7),
      score:
        group.length *
          Math.sqrt(authors) *
          (1 + Math.min(1, (laughter / group.length) * 3)) *
          (1 + Math.min(2, group.length / minutes) / 2) +
        mine * 2,
    });
  };
  let group: Message[] = [];
  for (const m of selected) {
    if (group.length && m.timestamp - group[group.length - 1].timestamp > GAP) {
      close(group);
      group = [];
    }
    group.push(m);
  }
  close(group);
  const months = new Map<string, number>(),
    windows: RecallWindow[] = [];
  let total = 0;
  for (const c of conversations.sort((a, b) => b.score - a.score)) {
    if (windows.length >= MAX_WINDOWS || total >= TOTAL_CHARS) break;
    if ((months.get(c.month) || 0) >= MAX_PER_MONTH) continue;
    let budget = Math.min(WINDOW_CHARS, TOTAL_CHARS - total);
    const excerpt: RecallWindow["messages"] = [];
    for (const m of densest(c.messages)) {
      const text = placeholders[m.kind] || mask(m.text);
      if (!text.trim()) continue;
      if (text.length > budget) break;
      budget -= text.length;
      excerpt.push({ id: m.id, author: alias(m.author!), text });
    }
    if (excerpt.length < MIN_MESSAGES) continue;
    total += excerpt.reduce((sum, m) => sum + m.text.length, 0);
    months.set(c.month, (months.get(c.month) || 0) + 1);
    windows.push({
      id: `window-${excerpt[0].id}`,
      date: selected.find((m) => m.id === excerpt[0].id)!.day,
      messages: excerpt,
    });
  }
  return windows.sort((a, b) => a.messages[0].id - b.messages[0].id);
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
      conversation: m.conversation?.map((q) => ({
        ...q,
        author: name(q.author),
        text: name(q.text),
      })),
    })),
  };
}
