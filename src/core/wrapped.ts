import type { Story, WrappedCreative } from "./types";
export const wrappedSourceKey = (stories: Story[], humor: string) =>
  JSON.stringify([
    humor,
    stories
      .filter((s) => !s.id.startsWith("quote-") && !s.id.startsWith("moment-"))
      .map((s) => [s.id, s.title, s.value, s.detail]),
  ]);
export function applyWrappedCreative(
  stories: Story[],
  creative: WrappedCreative | null,
  sourceKey: string,
): Story[] {
  if (!creative || creative.sourceKey !== sourceKey) return stories;
  const copies = new Map(creative.cards.map((c) => [c.id, c]));
  return stories.map((story) => {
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
}
