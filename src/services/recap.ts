import type { ConversationRecap } from "../core/types";
import type { RecallWindow } from "../core/recall";
import { defaultAIConnection } from "./ai";

export async function requestConversationRecap(
  windows: RecallWindow[],
  year: string,
  humor: string,
  viewer: string,
  signal?: AbortSignal,
  connection = defaultAIConnection,
): Promise<ConversationRecap> {
  if (!connection.projectToken.trim())
    throw new Error(
      "A preparação da retrospectiva está indisponível no momento.",
    );
  const response = await fetch(
    new URL("Wpp/recap", connection.baseUrl.replace(/\/$/, "") + "/"),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Project-Token": connection.projectToken.trim(),
      },
      body: JSON.stringify({ year, humor, viewer, consent: true, windows }),
      signal,
    },
  );
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      response.status === 429
        ? "Aguarde um minuto antes de tentar novamente."
        : response.status === 503
          ? "As lembranças estão indisponíveis no momento. Tente novamente."
          : response.status === 404
            ? "A experiência de lembranças ainda não está disponível. Tente novamente mais tarde."
            : "Não foi possível preparar suas lembranças agora. Tente novamente.",
    );
  const text = (value: unknown, max: number) =>
    typeof value === "string" && value.trim().length > 0 && value.length <= max;
  if (
    !data ||
    !text(data.openingTitle, 80) ||
    !text(data.openingText, 260) ||
    !text(data.closingTitle, 80) ||
    !text(data.closingText, 260) ||
    !Array.isArray(data.memories) ||
    data.memories.length > 7
  )
    throw new Error("A retrospectiva retornou um formato inválido.");
  const seen = new Set<string>();
  for (const memory of data.memories) {
    const window = windows.find((w) => w.id === memory?.windowId);
    if (
      !window ||
      seen.has(window.id) ||
      memory.date !== window.date ||
      !text(memory.title, 90) ||
      !text(memory.summary, 450) ||
      !Array.isArray(memory.quotes) ||
      memory.quotes.length < 1 ||
      memory.quotes.length > 3 ||
      new Set(memory.quotes.map((q: { messageId: number }) => q.messageId))
        .size !== memory.quotes.length ||
      memory.quotes.some(
        (q: { messageId: number; author: string; text: string }) =>
          !window.messages.some(
            (m) =>
              m.id === q.messageId &&
              m.author === q.author &&
              m.text === q.text,
          ),
      )
    )
      throw new Error(
        "Uma lembrança não pôde ser vinculada à conversa original.",
      );
    seen.add(window.id);
  }
  return data;
}
