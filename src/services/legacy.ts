// Existing saved links remain readable; new imports never call the API.
const base =
  import.meta.env.VITE_LEGACY_API_URL ||
  "https://apisunsale.azurewebsites.net/api";
export async function readLegacyReport(
  id: string,
  type: 1 | 2,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const response = await fetch(
    `${base}/Wpp?${new URLSearchParams({ id, type: String(type) })}`,
    { signal },
  );
  if (!response.ok) throw new Error(`API indisponível (${response.status}).`);
  const data = await response.json();
  if (!data.success || !data.object)
    throw new Error(data.message || "Relatório não encontrado ou expirado.");
  return typeof data.object === "string"
    ? JSON.parse(data.object)
    : data.object;
}
