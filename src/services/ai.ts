import type { Message } from "../core/types";
export interface AISelection {
  messages: { id: number; author: string; text: string }[];
  humor: string;
}
export interface MomentNarrative {
  title: string;
  summary: string;
  quotes: { messageId: number; author: string; text: string }[];
}
export const defaultAIConnection = {
  baseUrl:
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_LEGACY_API_URL ||
    "https://apisunsale.azurewebsites.net/api",
  projectToken: import.meta.env.VITE_PROJECT_TOKEN || "",
};
export function selectAIExcerpt(
  messages: Message[],
  anonymous = true,
): AISelection["messages"] {
  const names = new Map<string, string>(),
    selected: AISelection["messages"] = [];
  let size = 0;
  for (const m of messages) {
    if (!m.author || !["text", "poll"].includes(m.kind) || !m.text.trim())
      continue;
    if (selected.length >= 120) break;
    if (!names.has(m.author))
      names.set(m.author, `Participante ${names.size + 1}`);
    const author = anonymous ? names.get(m.author)! : m.author;
    // Skip oversized messages instead of silently truncating an original quote.
    if (m.text.length > 4000 || size + m.text.length + author.length > 32000)
      continue;
    selected.push({ id: m.id, author, text: m.text });
    size += m.text.length + author.length;
  }
  return selected;
}
export async function requestNarrative(
  selection: AISelection,
  consent: boolean,
  connection = defaultAIConnection,
  signal?: AbortSignal,
): Promise<MomentNarrative> {
  if (!consent)
    throw new Error("Autorize o envio do trecho antes de gerar a narrativa.");
  if (!connection.projectToken.trim())
    throw new Error("Configure o token do projeto cadastrado na SunSaleAPI.");
  if (selection.messages.length < 2)
    throw new Error("Selecione ao menos duas mensagens textuais.");
  const base = new URL(connection.baseUrl.replace(/\/$/, "") + "/");
  if (!["http:", "https:"].includes(base.protocol))
    throw new Error("Endereço da API inválido.");
  const response = await fetch(new URL("Wpp/narrative", base), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Project-Token": connection.projectToken.trim(),
    },
    body: JSON.stringify({ ...selection, consent: true }),
    signal,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const known: Record<number, string> = {
      401: "Token do projeto inválido ou origem não cadastrada na API.",
      404: "Endpoint de IA ainda não publicado. Execute ou publique a SunSaleAPI atualizada.",
      429: "Limite de solicitações atingido. Aguarde um minuto.",
      503: "IA indisponível. Confira a chave OpenAI no servidor.",
    };
    throw new Error(
      known[response.status] ||
        data?.title ||
        "Não foi possível gerar a narrativa.",
    );
  }
  if (
    typeof data?.title !== "string" ||
    !data.title.trim() ||
    data.title.length > 100 ||
    typeof data.summary !== "string" ||
    !data.summary.trim() ||
    data.summary.length > 900 ||
    !Array.isArray(data.quotes) ||
    data.quotes.length > 3
  )
    throw new Error("A API retornou uma narrativa inválida.");
  for (const quote of data.quotes) {
    const source = selection.messages.find((m) => m.id === quote.messageId);
    if (!source || quote.text !== source.text || quote.author !== source.author)
      throw new Error(
        "A narrativa contém uma citação que não corresponde ao trecho enviado.",
      );
  }
  return data;
}
