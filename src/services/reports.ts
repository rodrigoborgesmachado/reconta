import type { Analysis } from "../core/types";
import type { SavedSettings } from "./storage";
const base =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_LEGACY_API_URL ||
  "https://apisunsale.azurewebsites.net/api";
export interface SavedReport {
  version: 2;
  name: string;
  analysis: Analysis;
  settings: SavedSettings;
}
export function reportPayload(
  analysis: Analysis,
  name: string,
  settings: SavedSettings,
) {
  const edited = new Set(Object.keys(settings.edits || {}));
  return {
    version: 2,
    name: name.slice(0, 100),
    analysis: aggregatePayload(analysis, edited),
    settings: {
      ...settings,
      wrappedYears: settings.wrappedYears
        ? Object.fromEntries(
            Object.entries(settings.wrappedYears).map(([year, a]) => [
              year,
              aggregatePayload(a, edited),
            ]),
          )
        : undefined,
    },
  };
}
function aggregatePayload(analysis: Analysis, edited: Set<string>) {
  return {
    ...analysis,
    people: analysis.people.map((p) => ({
      ...p,
      daySet: [],
      longest: "",
      // Shared reports only render vocabulary highlights; don't duplicate
      // unbounded dictionaries for every participant and every year.
      wordCounts: Object.fromEntries(
        Object.entries(p.wordCounts)
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .slice(0, 300),
      ),
    })),
    sessions: analysis.sessions.filter((s, i) => i < 50 || edited.has(s.id)),
  };
}
export async function persistReport(
  analysis: Analysis,
  name: string,
  settings: SavedSettings,
  id = "",
  signal?: AbortSignal,
): Promise<string> {
  const response = await fetch(`${base.replace(/\/$/, "")}/Wpp/snapshot`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...reportPayload(analysis, name, settings),
      id: id || undefined,
    }),
    signal,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success || typeof data.object?.id !== "string")
    throw new Error(
      response.status === 404
        ? "O endpoint de salvamento não está disponível. Execute ou publique a SunSaleAPI atualizada."
        : response.status === 413
          ? "O relatório excedeu o limite de 64 MB para salvamento."
          : response.status === 429
            ? "Limite de salvamentos atingido. Aguarde um minuto e tente novamente."
            : "Não foi possível salvar o relatório na API. Sua análise continua disponível nesta aba.",
    );
  return data.object.id;
}
export async function fetchReport(
  id: string,
  signal?: AbortSignal,
): Promise<SavedReport> {
  const response = await fetch(
    `${base.replace(/\/$/, "")}/Wpp?${new URLSearchParams({ id, type: "3" })}`,
    { signal },
  );
  const data = await response.json().catch(() => null);
  let report = data?.object;
  if (typeof report === "string") report = JSON.parse(report);
  const arrays = [
    "people",
    "daily",
    "monthly",
    "yearly",
    "weekly",
    "hours",
    "weekdays",
    "wordCounts",
    "emojiCounts",
    "profanityCounts",
    "laughCounts",
    "phrases",
    "domains",
    "sessions",
    "edges",
    "awards",
    "medals",
    "curiosities",
    "heatmap",
  ];
  if (
    !response.ok ||
    !data?.success ||
    report?.version !== 2 ||
    typeof report.name !== "string" ||
    !arrays.every((key) => Array.isArray(report.analysis?.[key])) ||
    typeof report.analysis?.total !== "number" ||
    !report.settings?.filters ||
    !report.settings?.edits ||
    !report.settings?.options ||
    !Array.isArray(report.settings?.storySettings?.hidden)
  )
    throw new Error(
      "Não foi possível recuperar o relatório salvo. Confira o link e a disponibilidade da API.",
    );
  const wrappedYears = Object.fromEntries(
    Object.entries(report.settings.wrappedYears || {})
      .filter(
        ([year, a]) =>
          /^\d{4}$/.test(year) &&
          !!a &&
          arrays.every((key) =>
            Array.isArray((a as Analysis)[key as keyof Analysis]),
          ),
      )
      .map(([year, a]) => [
        year,
        {
          ...(a as Analysis),
          people: (a as Analysis).people.map((p) => ({
            ...p,
            daySet: new Set<string>(),
            longest: "",
          })),
        },
      ]),
  );
  return {
    ...report,
    settings: { ...report.settings, wrappedYears },
    analysis: {
      ...report.analysis,
      people: report.analysis.people.map((p: Analysis["people"][number]) => ({
        ...p,
        daySet: new Set<string>(),
        longest: "",
      })),
    },
  };
}
export const reportLink = (token: string, wrapped = false) =>
  `${location.origin}/relatorio/${encodeURIComponent(token)}/v2${wrapped ? "?view=wrapped" : ""}`;
