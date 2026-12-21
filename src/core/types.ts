export type MessageKind =
  | "text"
  | "system"
  | "deleted"
  | "image"
  | "video"
  | "audio"
  | "sticker"
  | "gif"
  | "document"
  | "poll"
  | "media";
export interface Message {
  id: number;
  timestamp: number;
  day: string;
  hour: number;
  weekday: number;
  author: string | null;
  text: string;
  kind: MessageKind;
  edited: boolean;
}
export interface ParseOptions {
  dateOrder: "auto" | "DMY" | "MDY" | "YMD";
  language: "pt" | "en" | "es";
  timezone: string;
}
export interface ParsedChat {
  messages: Message[];
  warnings: string[];
  participants: string[];
}
export interface Filters {
  ignoredWords?: string[];
  excludeNames?: boolean;
  start: string;
  end: string;
  participants: string[];
  excludeSystem: boolean;
  aliases: Record<string, string>;
  language: "pt" | "en" | "es";
  sessionMinutes: number;
}
export interface Count {
  name: string;
  count: number;
}
export interface Person {
  name: string;
  messages: number;
  words: number;
  characters: number;
  emojis: number;
  links: number;
  laughs: number;
  profanity: number;
  questions: number;
  shouting: number;
  night: number;
  early: number;
  starters: number;
  resurrections: number;
  streak: number;
  consecutive: number;
  textMessages: number;
  textCharacters: number;
  average: number;
  days: number;
  first: number;
  last: number;
  longest: string;
  hours: number[];
  weekdays: number[];
  months: Record<string, number>;
  kinds: Record<MessageKind, number>;
  wordCounts: Record<string, number>;
  emojiCounts: Record<string, number>;
  profanityCounts: Record<string, number>;
  daySet: Set<string>;
}
export interface AwardDefinition {
  id: string;
  name: string;
  icon: string;
  description: string;
  unit: string;
  metric: (p: Person) => number;
  minimum?: number;
  ascending?: boolean;
  proportional?: boolean;
}
export interface RankedPerson {
  name: string;
  value: number;
  rank: number;
  gap: number;
}
export interface Award {
  id: string;
  name: string;
  icon: string;
  description: string;
  unit: string;
  ranking: RankedPerson[];
  phrase: string;
}
export interface Session {
  id: string;
  start: number;
  end: number;
  count: number;
  participants: string[];
  laughs: number;
  shouting: number;
  polls: number;
  score: number;
  messageIds: number[];
  words: Count[];
}
export interface Edge {
  source: string;
  target: string;
  count: number;
  type: "mention" | "proximity";
}
export interface Analysis {
  total: number;
  system: number;
  words: number;
  characters: number;
  emojis: number;
  links: number;
  days: number;
  activeDays: number;
  longestStreak: number;
  silence: number;
  averageGap: number;
  start: string;
  end: string;
  people: Person[];
  kinds: Record<MessageKind, number>;
  daily: Count[];
  monthly: Count[];
  yearly: Count[];
  weekly: Count[];
  hours: Count[];
  weekdays: Count[];
  heatmap: number[][];
  wordCounts: Count[];
  emojiCounts: Count[];
  profanityCounts: Count[];
  laughCounts: Count[];
  phrases: Count[];
  domains: Count[];
  sessions: Session[];
  edges: Edge[];
  awards: Award[];
  medals: Count[];
  curiosities: string[];
}
export interface MomentEdit {
  title?: string;
  description?: string;
  favorite?: boolean;
  excluded?: boolean;
  order?: number;
  aiGenerated?: boolean;
  quotes?: { messageId: number; author: string; text: string }[];
}
export interface Story {
  id: string;
  eyebrow: string;
  title: string;
  value: string;
  detail: string;
  color: string;
  layout?: "poster" | "spotlight" | "minimal";
  commentary?: string;
  sources?: MemoryQuote[];
  conversation?: MemoryQuote[];
}
export interface MemoryQuote {
  messageId: number;
  author: string;
  text: string;
}
export interface RecalledMemory {
  windowId: string;
  date: string;
  title: string;
  summary: string;
  quotes: MemoryQuote[];
  conversation?: MemoryQuote[];
}
export interface ConversationRecap {
  openingTitle: string;
  openingText: string;
  closingTitle: string;
  closingText: string;
  memories: RecalledMemory[];
}
export interface WrappedCardCopy {
  id: string;
  title: string;
  commentary: string;
  color: "lime" | "purple" | "orange" | "pink";
  layout: "poster" | "spotlight" | "minimal";
}
export interface WrappedCreative {
  sourceKey: string;
  contextKey?: string;
  anonymous: boolean;
  cards: WrappedCardCopy[];
  memories?: RecalledMemory[];
}
export interface StorySettings {
  humor: string;
  hidden: string[];
  hideQuotes: boolean;
  year?: string;
}
