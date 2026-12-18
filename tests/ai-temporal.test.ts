import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultOptions, parseChat } from "../src/core/parser";
import { comparePeriods, participantGrowth } from "../src/core/temporal";
import { analyze } from "../src/core/analysis";
import { buildStories } from "../src/core/stories";
import { requestNarrative, selectAIExcerpt } from "../src/services/ai";
const chat = parseChat(
  "01/01/2026 10:00 - Ana: Vamos tomar café?\n01/01/2026 10:01 - Bruno: Vamos!\n18/02/2026 10:00 - Ana: Outro café?\n18/02/2026 10:01 - Ana: Com certeza!\n18/02/2026 10:02 - Ana: Até já.",
  { ...defaultOptions, dateOrder: "DMY" },
);
afterEach(() => vi.unstubAllGlobals());
describe("AI boundary", () => {
  it("uses stable anonymous authors, original text and bounded excerpts", () => {
    const selection = selectAIExcerpt(chat.messages);
    expect(selection[0]).toEqual({
      id: 0,
      author: "Participante 1",
      text: "Vamos tomar café?",
    });
    expect(selection[2].author).toBe("Participante 1");
    expect(
      selectAIExcerpt(
        Array.from({ length: 200 }, (_, id) => ({ ...chat.messages[0], id })),
      ),
    ).toHaveLength(120);
  });
  it("does not make any request without explicit consent", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await expect(
      requestNarrative(
        { messages: selectAIExcerpt(chat.messages), humor: "Neutro" },
        false,
        { baseUrl: "https://api.example/api", projectToken: "test" },
      ),
    ).rejects.toThrow("Autorize");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("calls the project-protected endpoint and verifies quoted sources", async () => {
    const messages = selectAIExcerpt(chat.messages);
    const fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          title: "Café marcado",
          summary: "Combinaram um café.",
          quotes: [
            {
              messageId: 0,
              author: messages[0].author,
              text: messages[0].text,
            },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetch);
    const result = await requestNarrative({ messages, humor: "Neutro" }, true, {
      baseUrl: "https://api.example/api",
      projectToken: "test-project",
    });
    expect(result.quotes[0].messageId).toBe(0);
    expect(String(fetch.mock.calls[0][0])).toBe(
      "https://api.example/api/Wpp/narrative",
    );
    expect(fetch.mock.calls[0][1].headers["X-Project-Token"]).toBe(
      "test-project",
    );
    expect(JSON.parse(fetch.mock.calls[0][1].body).consent).toBe(true);
  });
  it("rejects fabricated quotes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            title: "Café",
            summary: "Uma conversa.",
            quotes: [
              {
                messageId: 0,
                author: "Participante 1",
                text: "Não estava na conversa.",
              },
            ],
          }),
        ),
      ),
    );
    await expect(
      requestNarrative(
        { messages: selectAIExcerpt(chat.messages), humor: "Neutro" },
        true,
        { baseUrl: "https://api.example/api", projectToken: "test" },
      ),
    ).rejects.toThrow("citação");
  });
  it("explains project origin failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{}", { status: 401 })),
    );
    await expect(
      requestNarrative(
        { messages: selectAIExcerpt(chat.messages), humor: "Neutro" },
        true,
        { baseUrl: "https://api.example/api", projectToken: "test" },
      ),
    ).rejects.toThrow("origem");
  });
});
describe("testable improvements", () => {
  it("compares inclusive arbitrary intervals with normalized daily averages", () => {
    const comparison = comparePeriods(
      [
        { name: "2026-01-01", count: 10 },
        { name: "2026-01-02", count: 20 },
        { name: "2026-02-01", count: 60 },
      ],
      { start: "2026-01-01", end: "2026-01-02" },
      { start: "2026-02-01", end: "2026-02-03" },
    );
    expect(comparison).toEqual({
      first: 30,
      second: 60,
      difference: 30,
      percent: 100,
      averageFirst: 15,
      averageSecond: 20,
    });
  });
  it("includes zero months in growth and creates the wrapped growth screen", () => {
    const a = analyze(chat.messages);
    expect(
      participantGrowth(a.people, ["2026-01", "2026-02"])[0].difference,
    ).toBe(2);
    expect(
      buildStories(a, "Teste", "Neutro").find((s) => s.id === "growth")?.value,
    ).toBe("+2");
  });
  it("does not classify normal text as an omitted image", () =>
    expect(
      parseChat("18/12/2026 10:00 - Ana: A imagem não foi omitida.").messages[0]
        .kind,
    ).toBe("text"));
});
