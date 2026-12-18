import { describe, expect, it } from "vitest";
import { defaultOptions, parseChat } from "../src/core/parser";
import { comparePeriods, participantGrowth } from "../src/core/temporal";
import { analyze } from "../src/core/analysis";
import { buildStories } from "../src/core/stories";
const chat = parseChat(
  "01/01/2026 10:00 - Ana: Vamos tomar café?\n01/01/2026 10:01 - Bruno: Vamos!\n18/02/2026 10:00 - Ana: Outro café?\n18/02/2026 10:01 - Ana: Com certeza!\n18/02/2026 10:02 - Ana: Até já.",
  { ...defaultOptions, dateOrder: "DMY" },
);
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
