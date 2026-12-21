import type { Story, WrappedCardCopy } from "../core/types";
export const defaultAIConnection = {
  baseUrl:
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_LEGACY_API_URL ||
    "https://apisunsale.azurewebsites.net/api",
  projectToken: import.meta.env.VITE_PROJECT_TOKEN || "",
};
export interface WrappedFact {
  id: string;
  title: string;
  value: string;
  detail: string;
}
export function wrappedFacts(stories: Story[]): WrappedFact[] {
  return stories
    .filter((s) => !s.id.startsWith("quote-") && !s.id.startsWith("moment-"))
    .slice(0, 30)
    .map((s) => ({
      id: s.id,
      title: s.title.slice(0, 300),
      value: s.value.slice(0, 1500),
      detail: s.detail.slice(0, 1500),
    }));
}
export async function requestWrappedCards(
  cards: WrappedFact[],
  humor: string,
  consent: boolean,
  connection = defaultAIConnection,
  signal?: AbortSignal,
): Promise<WrappedCardCopy[]> {
  if (!consent)
    throw new Error(
      "Autorize o envio das estatísticas antes de gerar os cards.",
    );
  if (!connection.projectToken.trim())
    throw new Error(
      "Não foi possível preparar a retrospectiva. Tente novamente mais tarde.",
    );
  if (!cards.length)
    throw new Error("Selecione ao menos um card com estatísticas.");
  const base = new URL(connection.baseUrl.replace(/\/$/, "") + "/");
  if (!["http:", "https:"].includes(base.protocol))
    throw new Error("Endereço da API inválido.");
  const response = await fetch(new URL("Wpp/wrapped", base), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Project-Token": connection.projectToken.trim(),
    },
    body: JSON.stringify({ cards, humor, consent: true }),
    signal,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const errors: Record<number, string> = {
      401: "Não foi possível autorizar a geração da retrospectiva. Tente novamente mais tarde.",
      404: "A geração da retrospectiva ainda não está disponível. Tente novamente mais tarde.",
      429: "Aguarde um minuto antes de gerar novamente.",
      503: "A geração da retrospectiva está indisponível no momento.",
    };
    throw new Error(
      errors[response.status] ||
        data?.title ||
        "Não foi possível criar os cards.",
    );
  }
  const validIds = new Set(cards.map((c) => c.id)),
    seen = new Set<string>();
  if (!Array.isArray(data?.cards) || data.cards.length !== validIds.size)
    throw new Error("A IA retornou uma seleção de cards inválida.");
  for (const card of data.cards) {
    if (
      !card ||
      !validIds.has(card.id) ||
      seen.has(card.id) ||
      typeof card.title !== "string" ||
      !card.title.trim() ||
      card.title.length > 80 ||
      typeof card.commentary !== "string" ||
      !card.commentary.trim() ||
      card.commentary.length > 220 ||
      /\d/.test(card.title + card.commentary) ||
      !["lime", "purple", "orange", "pink"].includes(card.color) ||
      !["poster", "spotlight", "minimal"].includes(card.layout)
    )
      throw new Error(
        "Os textos da IA não passaram na validação. Os cards originais foram mantidos.",
      );
    seen.add(card.id);
  }
  return data.cards;
}
