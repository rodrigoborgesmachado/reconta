import { afterEach, expect, it, vi } from "vitest";
import { analyze, defaultFilters } from "../src/core/analysis";
import { parseChat, defaultOptions } from "../src/core/parser";
import { recallWindows, restoreRecapNames } from "../src/core/recall";
import { requestConversationRecap } from "../src/services/recap";
import { applyWrappedCreative, wrappedSourceKey } from "../src/core/wrapped";
import { buildRetrospective } from "../src/core/retrospective";
const talk = (day: string, lines: string[]) =>
  lines
    .map(
      (text, i) =>
        `${day} 10:${String(i).padStart(2, "0")} - ${i % 2 ? "Bruno" : "Ana"}: ${text}`,
    )
    .join("\n");
const chat = parseChat(
  [
    "2025-12-31 10:00 - Ana: passado",
    talk("2026-01-01", [
      "Bora marcar um café?",
      "Bora Ana! parabéns 😂 https://example.com",
      "Sábado?",
      "Fechado kkkk",
      "Quem leva o bolo?",
      "Você, claro",
      "Sempre eu kkkkk",
      "É tradição",
    ]),
    talk("2026-06-02", [
      "Consegui me formar!",
      "Parabéns!",
      "Valeu demais",
      "Festa quando?",
      "Sexta",
      "Tô dentro",
      "Leva o violão",
      "Só se cantar junto",
    ]),
    "2027-01-01 10:00 - Bruno: futuro",
  ].join("\n"),
  { ...defaultOptions, dateOrder: "YMD" },
);
const a = analyze(chat.messages),
  windows = recallWindows(chat.messages, a, "2026", defaultFilters);
const recap = {
  openingTitle: "As histórias que ficaram",
  openingText: "Alguns trechos merecem ser revisitados.",
  closingTitle: "A conversa continua",
  closingText: "Novas histórias ainda vêm por aí.",
  memories: [
    {
      windowId: windows[0].id,
      date: windows[0].date,
      title: "O café combinado",
      summary: "O grupo combinou um café para comemorar.",
      quotes: windows[0].messages.map((m) => ({
        messageId: m.id,
        author: m.author,
        text: m.text,
      })),
      conversation: windows[0].messages.map((m) => ({
        messageId: m.id,
        author: m.author,
        text: m.text,
      })),
    },
  ],
};
afterEach(() => vi.unstubAllGlobals());
it("selects bounded coherent windows from the chosen year across different months", () => {
  expect(windows.map((w) => w.date)).toEqual(["2026-01-01", "2026-06-02"]);
  expect(
    windows.every((w) => w.messages.length >= 8 && w.messages.length <= 160),
  ).toBe(true);
  expect(JSON.stringify(windows)).not.toMatch(
    /passado|futuro|Ana|Bruno|example\.com/,
  );
  expect(windows[0].messages[1].text).toContain("[link]");
});
it("does not manufacture context for isolated messages", () =>
  expect(recallWindows(chat.messages, a, "2025", defaultFilters)).toEqual([]));
it("reconstructs participant names locally and gives memories priority over rankings", () => {
  const restored = restoreRecapNames(recap, a);
  expect(restored.memories[0].quotes[0].author).toBe("Ana");
  const base = buildRetrospective(
    a,
    "Grupo",
    "Neutro",
    {},
    defaultFilters,
    "2026",
    "Ana",
  );
  const creative = {
    sourceKey: wrappedSourceKey(base, "Neutro"),
    anonymous: false,
    cards: [],
    memories: restored.memories,
  };
  const stories = applyWrappedCreative(base, creative, creative.sourceKey);
  expect(stories[2].title).toBe("O café combinado");
  expect(stories[2].sources?.length).toBe(8);
  expect(stories.find((s) => s.id === "numbers")?.value).toBe(String(a.total));
  expect(stories.some((s) => s.id === "award-king")).toBe(false);
});
it("accepts literal supporting messages and rejects invented quotations", async () => {
  const connection = {
    baseUrl: "https://api.example/api",
    projectToken: "test",
  };
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(JSON.stringify(recap))),
  );
  expect(
    await requestConversationRecap(
      windows,
      "2026",
      "Neutro",
      "",
      undefined,
      connection,
    ),
  ).toEqual(recap);
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          ...recap,
          memories: recap.memories.map((m) => ({
            ...m,
            quotes: m.quotes.map((q) => ({ ...q, text: "Inventado" })),
          })),
        }),
      ),
    ),
  );
  await expect(
    requestConversationRecap(
      windows,
      "2026",
      "Neutro",
      "",
      undefined,
      connection,
    ),
  ).rejects.toThrow("original");
});

it("keeps group memories in a shared report while recalculating the next viewer personal cards", () => {
  const group = buildRetrospective(
    a,
    "Grupo",
    "Neutro",
    {},
    defaultFilters,
    "2026",
  );
  const personal = buildRetrospective(
    a,
    "Grupo",
    "Neutro",
    {},
    defaultFilters,
    "2026",
    "Bruno",
  );
  const contextKey = wrappedSourceKey(group, "Neutro");
  const creative = {
    sourceKey: contextKey,
    contextKey,
    anonymous: false,
    cards: [],
    memories: recap.memories,
  };
  const result = applyWrappedCreative(
    personal,
    creative,
    wrappedSourceKey(personal, "Neutro"),
    contextKey,
  );
  expect(result.some((s) => s.id.startsWith("memory-"))).toBe(true);
  expect(result.find((s) => s.id === "personal-messages")?.detail).toContain(
    "Bruno",
  );
  expect(
    applyWrappedCreative(personal, creative, "other-year", "other-year"),
  ).toEqual(personal);
});
