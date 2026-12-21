import { afterEach, expect, it, vi } from "vitest";
import { parseChat, defaultOptions } from "../src/core/parser";
import { analyze, defaultFilters } from "../src/core/analysis";
import { anonymizeReport } from "../src/core/privacy";
import {
  fetchReport,
  listMyReports,
  persistReport,
  ReportError,
  reportPayload,
} from "../src/services/reports";
const analysis = analyze(
  parseChat(
    "18/12/2026 10:00 - Ana: Olá Bruno!\n18/12/2026 10:01 - Bruno: Bom dia Ana!",
  ).messages,
);
const settings = {
  filters: defaultFilters,
  edits: {},
  options: defaultOptions,
  storySettings: { humor: "Neutro", hidden: [], hideQuotes: true },
};
afterEach(() => vi.unstubAllGlobals());
it("bounds participant word dictionaries in shared snapshots without changing totals or local analysis", () => {
  const large = {
    ...analysis,
    people: analysis.people.map((p) => ({
      ...p,
      wordCounts: Object.fromEntries(
        Array.from({ length: 5000 }, (_, i) => [`termo${i}`, 5000 - i]),
      ),
    })),
  };
  const payload = reportPayload(large, "Grupo", {
    ...settings,
    wrappedYears: { "2026": large },
  });
  expect(Object.keys(payload.analysis.people[0].wordCounts)).toHaveLength(300);
  expect(payload.analysis.people[0].wordCounts.termo0).toBe(5000);
  expect(
    Object.keys(payload.settings.wrappedYears!["2026"].people[0].wordCounts),
  ).toHaveLength(300);
  expect(payload.analysis.total).toBe(analysis.total);
  expect(Object.keys(large.people[0].wordCounts)).toHaveLength(5000);
});
it("persists the aggregated result without the raw conversation", () => {
  const payload = reportPayload(analysis, "Grupo", settings);
  expect(payload.version).toBe(2);
  expect(payload).not.toHaveProperty("messages");
  expect(payload.analysis.people.every((p) => p.longest === "")).toBe(true);
  expect(payload.analysis.sessions.length <= 50).toBe(true);
  expect(payload.analysis.total).toBe(2);
});
it("uses the returned token only after confirmed persistence", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValue(
      new Response(
        JSON.stringify({ success: true, object: { id: "saved-token" } }),
      ),
    );
  vi.stubGlobal("fetch", fetch);
  expect(await persistReport(analysis, "Grupo", settings)).toBe("saved-token");
  expect(String(fetch.mock.calls[0][0])).toMatch(/\/Wpp\/snapshot$/);
});
it("does not claim persistence when the API returns a failure envelope", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: false }))),
  );
  await expect(persistReport(analysis, "Grupo", settings)).rejects.toThrow(
    "Não foi possível salvar",
  );
});
it("restores results from the original GET endpoint with type 3", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          object: reportPayload(analysis, "Grupo", settings),
        }),
      ),
    ),
  );
  const saved = await fetchReport("saved-token");
  expect(saved.analysis.total).toBe(2);
  expect(saved.analysis.people[0].daySet).toBeInstanceOf(Set);
});
it("anonymizes restored reports including winners and narrative strings", () => {
  const safe = anonymizeReport(analysis);
  expect(safe.people.every((p) => p.name.startsWith("Participante"))).toBe(
    true,
  );
  expect(JSON.stringify(safe.curiosities)).not.toMatch(/Ana|Bruno/);
  expect(
    safe.awards.every(
      (a) => !a.phrase.includes("Ana") && !a.phrase.includes("Bruno"),
    ),
  ).toBe(true);
});
it("sends the Reconta account token and reports an expired session", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true, object: { id: "novo" } })),
    )
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ success: false }), { status: 401 }),
    );
  vi.stubGlobal("fetch", fetch);
  expect(
    await persistReport(analysis, "Grupo", settings, "", "sessao-ana"),
  ).toBe("novo");
  expect(fetch.mock.calls[0][1].headers.Authorization).toBe(
    "Bearer sessao-ana",
  );
  const error = await persistReport(
    analysis,
    "Grupo",
    settings,
    "novo",
    "vencida",
  ).catch((e) => e);
  expect(error).toBeInstanceOf(ReportError);
  expect(error.status).toBe(401);
});
it("lists only the author's reports through the authenticated endpoint", async () => {
  const fetch = vi.fn().mockResolvedValue(
    new Response(
      JSON.stringify({
        success: true,
        object: [
          {
            id: "r1",
            name: "Grupo",
            created: "2026-12-20",
            updated: "2026-12-21",
          },
        ],
      }),
    ),
  );
  vi.stubGlobal("fetch", fetch);
  expect((await listMyReports("sessao-ana"))[0].id).toBe("r1");
  expect(String(fetch.mock.calls[0][0])).toMatch(/\/Wpp\/snapshot\/mine$/);
  expect(fetch.mock.calls[0][1].headers.Authorization).toBe(
    "Bearer sessao-ana",
  );
});
