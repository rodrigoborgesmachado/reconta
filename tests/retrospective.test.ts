import { describe, expect, it } from "vitest";
import { analyze, defaultFilters } from "../src/core/analysis";
import { parseChat, defaultOptions } from "../src/core/parser";
import {
  analyzeYears,
  buildRetrospective,
  personalStories,
  retrospectiveScope,
} from "../src/core/retrospective";
import { anonymizeReport, exportAnalysis } from "../src/core/privacy";
import { reportPayload, fetchReport } from "../src/services/reports";
import { wrappedSourceKey, applyWrappedCreative } from "../src/core/wrapped";
import { vi } from "vitest";

const messages = parseChat(
  [
    "2025-12-31 23:58 - Ana: astronomia viagem",
    "2025-12-31 23:59 - Bruno: astronomia viagem",
    "2026-01-01 08:00 - Ana: futebol futebol 😂",
    "2026-01-02 08:00 - Ana: futebol Bruno Bruno 😂",
    "2026-01-02 09:00 - Bruno: cinema cinema",
    "2026-12-31 23:59 - Carla: cinema cinema",
    "2027-01-01 00:00 - Carla: música música",
  ].join("\n"),
  { ...defaultOptions, dateOrder: "YMD" },
).messages;
const years = analyzeYears(messages, defaultFilters),
  a = analyze(messages);
const stories = (year: string, person = "") =>
  buildRetrospective(
    years[year],
    "Grupo",
    "Neutro",
    {},
    defaultFilters,
    year,
    person,
  );

describe("annual personal retrospective", () => {
  it("reuses a complete single-year analysis, but recalculates when the dashboard only contains a subset", () => {
    const annualMessages = messages.filter((m) => m.day.startsWith("2026"));
    const full = analyze(annualMessages);
    expect(analyzeYears(annualMessages, defaultFilters, full)["2026"]).toBe(
      full,
    );
    const filters = { ...defaultFilters, participants: ["Bruno"] };
    const subset = analyze(annualMessages, filters);
    expect(analyzeYears(annualMessages, filters, subset)["2026"].total).toBe(4);
  });
  it("separates year boundaries and keeps the whole group independent of dashboard dates and participants", () => {
    const filtered = analyzeYears(messages, {
      ...defaultFilters,
      start: "2026-01-02",
      end: "2026-01-02",
      participants: ["Bruno"],
    });
    expect(Object.keys(filtered)).toEqual(["2025", "2026", "2027"]);
    expect(filtered["2026"].total).toBe(4);
    expect(filtered["2026"].people.map((p) => p.name)).toEqual(
      expect.arrayContaining(["Ana", "Bruno", "Carla"]),
    );
    expect(filtered["2025"].total).toBe(2);
    expect(filtered["2027"].total).toBe(1);
    expect(
      filtered["2026"].wordCounts.some((w) => w.name === "astronomia"),
    ).toBe(false);
  });
  it("defaults to the latest available year and handles unavailable selections and old snapshots honestly", () => {
    expect(retrospectiveScope(a, years).year).toBe("2027");
    expect(retrospectiveScope(a, years, "2025").analysis.total).toBe(2);
    expect(retrospectiveScope(a, years, "1900").year).toBe("2027");
    expect(retrospectiveScope(a, {}).years).toEqual([]);
    expect(retrospectiveScope(years["2025"], {}).year).toBe("2025");
  });
  it("mixes personal contribution with unchanged group totals, rankings and activity from that year", () => {
    const personal = stories("2026", "Ana");
    expect(personal.find((s) => s.id === "numbers")?.value).toBe("4");
    expect(personal.find((s) => s.id === "personal-messages")).toMatchObject({
      value: "2",
    });
    expect(
      personal.find((s) => s.id === "personal-messages")?.detail,
    ).toContain("50%");
    expect(personal.find((s) => s.id === "personal-rank")?.value).toBe("1º");
    expect(personal.find((s) => s.id === "personal-days")?.value).toBe("2");
    expect(personal.find((s) => s.id === "personal-days")?.detail).toContain(
      "2 dias consecutivos",
    );
    expect(personal.find((s) => s.id === "personal-hours")?.value).toBe("08h");
    expect(
      personal.some((s) => ["words-top", "personal-words"].includes(s.id)),
    ).toBe(false);
    expect(
      personalStories(years["2026"], "Bruno").find(
        (s) => s.id === "personal-rank",
      )?.detail,
    ).toContain("empate");
  });
  it("does not invent activity or a rank when the selected person has no messages in that year", () => {
    expect(personalStories(years["2025"], "Carla")).toHaveLength(1);
    expect(personalStories(years["2025"], "Carla")[0].value).toBe("0");
    expect(personalStories(years["2025"], "")).toEqual([]);
  });
  it("never reuses creative copy across years or viewers", () => {
    const base = stories("2026", "Ana");
    const creative = {
      sourceKey: wrappedSourceKey(base, "Neutro"),
      anonymous: true,
      cards: [
        {
          id: "personal-messages",
          title: "Criativo",
          commentary: "Texto",
          color: "lime" as const,
          layout: "poster" as const,
        },
      ],
    };
    const other = stories("2026", "Bruno");
    expect(
      applyWrappedCreative(other, creative, wrappedSourceKey(other, "Neutro")),
    ).toEqual(other);
    expect(wrappedSourceKey(stories("2025", "Ana"), "Neutro")).not.toBe(
      creative.sourceKey,
    );
  });
  it("removes original names from personal vocabulary in anonymized AI and exports even when word name exclusions are off", () => {
    const source = analyze(messages, {
      ...defaultFilters,
      excludeNames: false,
    });
    const masked = anonymizeReport(source);
    expect(
      JSON.stringify(personalStories(masked, masked.people[0].name)),
    ).not.toMatch(/Ana|Bruno|Carla/);
    const exported = exportAnalysis(
      messages,
      { ...defaultFilters, excludeNames: false },
      true,
      [],
    );
    expect(
      JSON.stringify(personalStories(exported, "Participante 1")),
    ).not.toMatch(/Ana|Bruno|Carla/);
  });
  it("round trips all annual aggregates in the original snapshot without persisting messages or viewer identity", async () => {
    const settings = {
      filters: defaultFilters,
      options: defaultOptions,
      edits: {},
      wrappedYears: years,
      storySettings: {
        humor: "Neutro",
        hidden: [],
        hideQuotes: true,
        year: "2025",
      },
    };
    const payload = reportPayload(a, "Grupo", settings);
    expect(payload.settings).not.toHaveProperty("wrappedPerson");
    for (const annual of Object.values(payload.settings.wrappedYears!)) {
      expect(
        annual.people.every((p) => !p.longest && p.daySet.length === 0),
      ).toBe(true);
      expect(annual.sessions.every((s) => s.messageIds.length === 0)).toBe(
        true,
      );
      expect(annual).not.toHaveProperty("messages");
    }
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ success: true, object: payload })),
        ),
    );
    try {
      const restored = await fetchReport("token");
      expect(
        retrospectiveScope(
          restored.analysis,
          restored.settings.wrappedYears!,
          "2025",
        ).analysis.total,
      ).toBe(2);
      expect(
        restored.settings.wrappedYears!["2026"].people[0].daySet,
      ).toBeInstanceOf(Set);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
