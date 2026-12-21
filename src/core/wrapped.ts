import type { Story, WrappedCreative } from "./types";
export const wrappedSourceKey = (stories: Story[], humor: string) =>
  JSON.stringify([
    "recap-v2",
    humor,
    stories
      .filter((s) => !s.id.startsWith("quote-") && !s.id.startsWith("moment-"))
      .map((s) => [s.id, s.title, s.value, s.detail]),
  ]);
export function applyWrappedCreative(
  stories: Story[],
  creative: WrappedCreative | null,
  sourceKey: string,
  contextKey?: string,
): Story[] {
  if (
    !creative ||
    (creative.sourceKey !== sourceKey &&
      !(creative.memories && contextKey && creative.contextKey === contextKey))
  )
    return stories;
  const copies = new Map(creative.cards.map((c) => [c.id, c]));
  const styled = stories.map((story) => {
    const copy = copies.get(story.id);
    return copy
      ? {
          ...story,
          title: copy.title,
          commentary: copy.commentary,
          color: copy.color,
          layout: copy.layout,
        }
      : story;
  });
  if (!creative.memories) return styled;
  const memories = creative.memories.map((m, i) => ({
    id: `memory-${m.windowId}`,
    eyebrow: `${new Date(m.date + "T12:00:00Z").toLocaleDateString("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" })} · DO BAÚ DO GRUPO`,
    title: m.title,
    value: "",
    detail: m.summary,
    color: ["orange", "pink", "purple"][i % 3],
    layout: "minimal" as const,
    sources: m.quotes,
    conversation: m.conversation,
  }));
  const pick = (ids: string[]) =>
    ids.flatMap((id) => styled.find((s) => s.id === id) || []);
  return [
    ...pick(["cover", "numbers"]),
    ...memories.slice(0, 2),
    ...pick(["personal-messages", "personal-days"]),
    ...memories.slice(2),
    ...styled.filter(
      (s) =>
        s.id.startsWith("moment-") ||
        (s.id.startsWith("quote-") && s.id !== "quote-original"),
    ),
    ...pick(["peak", "end"]),
  ];
}
