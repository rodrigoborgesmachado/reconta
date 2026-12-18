import { afterEach, describe, expect, it, vi } from "vitest";
import { analyze, defaultFilters } from "../src/core/analysis";
import { parseChat, defaultOptions } from "../src/core/parser";
import { meaningful, tokens } from "../src/core/text";
import { cleanAnalysisWords, momentTitle } from "../src/core/editorial";
import { buildStories } from "../src/core/stories";
import { applyWrappedCreative, wrappedSourceKey } from "../src/core/wrapped";
import { requestWrappedCards, wrappedFacts } from "../src/services/ai";
const chat = parseChat(
  "18/12/2026 10:00 - Matheus Alves: não nao mano acho cara tbm até era dele nem fazer one futebol cerveja\n18/12/2026 10:01 - Francis: Matheus alves francis futebol cerveja\n18/12/2026 10:02 - Matheus Alves: futebol cerveja",
  { ...defaultOptions, dateOrder: "DMY" },
);
const a = analyze(chat.messages);
afterEach(() => vi.unstubAllGlobals());
describe("editorial word selection", () => {
  it("normalizes the stopword dictionary like the tokens and drops conversational filler", () =>
    expect(
      meaningful(
        tokens(
          "não nao até ate acho mano cara tbm dele nem era fazer one cerveja futebol",
        ),
        "pt",
      ),
    ).toEqual(["cerveja", "futebol"]));
  it("excludes participant names without changing the total word count", () => {
    expect(a.wordCounts.map((w) => w.name)).toEqual(["cerveja", "futebol"]);
    expect(a.words).toBeGreaterThan(6);
    expect(a.people.every((p) => !("matheus" in p.wordCounts))).toBe(true);
  });
  it("supports custom ignored words and an explicit option to keep names", () => {
    const filtered = analyze(chat.messages, {
      ...defaultFilters,
      ignoredWords: ["futebol"],
      excludeNames: false,
    });
    expect(filtered.wordCounts.map((w) => w.name)).toContain("matheus");
    expect(filtered.wordCounts.map((w) => w.name)).not.toContain("futebol");
  });
  it("cleans existing saved reports as well as new imports", () => {
    const old = {
      ...a,
      wordCounts: [
        { name: "nao", count: 100 },
        { name: "matheus", count: 90 },
        { name: "futebol", count: 3 },
      ],
    };
    expect(cleanAnalysisWords(old, defaultFilters).wordCounts).toEqual([
      { name: "futebol", count: 3 },
    ]);
  });
  it("does not infer a topic from the most frequent word or use voices as a participant label", () => {
    expect(momentTitle(a.sessions[0])).not.toContain("sobre");
    expect(momentTitle(a.sessions[0])).not.toContain("vozes");
    expect(
      buildStories(a, "Teste", "Neutro").filter((s) =>
        s.id.startsWith("moment-"),
      ),
    ).toHaveLength(0);
    const withFavorite = buildStories(a, "Teste", "Neutro", {
      [a.sessions[0].id]: { favorite: true },
    });
    expect(withFavorite.find((s) => s.id.startsWith("moment-"))?.title).toBe(
      momentTitle(a.sessions[0]),
    );
  });
  it("bounds a session even if occasional messages would keep it alive for hours", () => {
    const lines = Array.from({ length: 20 }, (_, i) => {
      const d = new Date(Date.UTC(2026, 11, 18, 10, i * 10));
      return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)} - Ana: futebol`;
    }).join("\n");
    const result = analyze(
      parseChat(lines, { ...defaultOptions, dateOrder: "YMD" }).messages,
    );
    expect(result.sessions.every((s) => s.end - s.start < 90 * 60000)).toBe(
      true,
    );
  });
});
describe("wrapped AI boundaries", () => {
  const stories = buildStories(a, "Teste", "Neutro"),
    facts = wrappedFacts(stories),
    connection = {
      baseUrl: "https://api.example/api",
      projectToken: "test-project",
    };
  const copies = facts.map((f) => ({
    id: f.id,
    title: "Esse grupo rendeu assunto",
    commentary: "O teclado teve bastante trabalho.",
    color: "purple" as const,
    layout: "spotlight" as const,
  }));
  it("sends only bounded card facts, without messages or quotations", () => {
    expect(
      facts.every(
        (f) => !f.id.startsWith("quote-") && !f.id.startsWith("moment-"),
      ),
    ).toBe(true);
    expect(facts[0]).not.toHaveProperty("messages");
  });
  it("does not make a request without explicit consent", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await expect(
      requestWrappedCards(facts, "Neutro", false, connection),
    ).rejects.toThrow("Autorize");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("uses the project token and the wrapped endpoint", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ cards: copies })));
    vi.stubGlobal("fetch", fetch);
    expect(
      await requestWrappedCards(facts, "Neutro", true, connection),
    ).toEqual(copies);
    expect(String(fetch.mock.calls[0][0])).toBe(
      "https://api.example/api/Wpp/wrapped",
    );
    const request = JSON.parse(fetch.mock.calls[0][1].body);
    expect(request).not.toHaveProperty("messages");
    expect(request.consent).toBe(true);
    expect(fetch.mock.calls[0][1].headers["X-Project-Token"]).toBe(
      "test-project",
    );
  });
  it.each(["number", "id", "layout"])(
    "rejects invalid generated copy: %s",
    async (scenario) => {
      const bad = copies.map((c) => ({ ...c }));
      if (scenario === "number") bad[0].title = "Foram 999 mensagens";
      if (scenario === "id") bad[0].id = "invented";
      if (scenario === "layout") bad[0].layout = "invalid" as "spotlight";
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(new Response(JSON.stringify({ cards: bad }))),
      );
      await expect(
        requestWrappedCards(facts, "Neutro", true, connection),
      ).rejects.toThrow("validação");
    },
  );
  it("preserves values and factual descriptions and invalidates copy when source facts change", () => {
    const key = wrappedSourceKey(stories, "Neutro"),
      creative = { sourceKey: key, anonymous: true, cards: copies };
    const changed = applyWrappedCreative(stories, creative, key);
    expect(changed.map((s) => s.value)).toEqual(stories.map((s) => s.value));
    expect(changed.map((s) => s.detail)).toEqual(stories.map((s) => s.detail));
    expect(changed[0].commentary).toBe(copies[0].commentary);
    expect(changed[0].layout).toBe("spotlight");
    expect(applyWrappedCreative(stories, creative, "different")[0].title).toBe(
      stories[0].title,
    );
  });
});
