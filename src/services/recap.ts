import type { ConversationRecap } from "../core/types";
import type { RecallWindow } from "../core/recall";
import { defaultAIConnection } from "./ai";

export async function requestConversationRecap(
  windows: RecallWindow[],
  year: string,
  humor: string,
  viewer: string,
  signal?: AbortSignal,
  connection: typeof defaultAIConnection & {
    authToken?: string;
  } = defaultAIConnection,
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
        ...(connection.authToken
          ? { Authorization: `Bearer ${connection.authToken}` }
          : {}),
      },
      body: JSON.stringify({ year, humor, viewer, consent: true, windows }),
      signal,
    },
  );
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      response.status === 401
        ? "Entre na sua conta do Reconta para gerar a retrospectiva."
        : response.status === 402
          ? "Ative a reconta-anual para gerar a retrospectiva."
          : response.status === 429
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
    !text(data.openingTitle, 100) ||
    !text(data.openingText, 400) ||
    !text(data.closingTitle, 100) ||
    !text(data.closingText, 400) ||
    !Array.isArray(data.memories)
  )
    throw new Error("A retrospectiva retornou um formato inválido.");
  const linked = (window: RecallWindow, quotes: unknown) =>
    Array.isArray(quotes) &&
    quotes.length > 0 &&
    quotes.every((q: { messageId: number; author: string; text: string }) =>
      window.messages.some(
        (m) =>
          m.id === q.messageId && m.author === q.author && m.text === q.text,
      ),
    );
  const seen = new Set<string>();
  data.memories = data.memories.filter(
    (memory: {
      windowId: string;
      date: string;
      title: string;
      summary: string;
      quotes: unknown;
      conversation: unknown;
    }) => {
      const window = windows.find((w) => w.id === memory?.windowId);
      if (
        !window ||
        seen.has(window.id) ||
        memory.date !== window.date ||
        !text(memory.title, 120) ||
        !text(memory.summary, 900) ||
        !linked(window, memory.quotes) ||
        !linked(window, memory.conversation)
      )
        return false;
      seen.add(window.id);
      return true;
    },
  );
  if (!data.memories.length && windows.length)
    throw new Error(
      "Nenhuma lembrança pôde ser vinculada à conversa original.",
    );
  return data;
}
