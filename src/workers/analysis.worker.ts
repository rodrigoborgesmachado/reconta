import JSZip from "jszip";
import { parseChat } from "../core/parser";
import { analyzeYears } from "../core/retrospective";
import { analyze, canonicalName } from "../core/analysis";
import { exportAnalysis } from "../core/privacy";
import type { Filters, Message, ParseOptions } from "../core/types";
let cached: Message[] = [];
self.onmessage = async (
  event: MessageEvent<{
    id: number;
    type: "import" | "analyze" | "export";
    file?: File;
    options: ParseOptions;
    messages?: Message[];
    filters: Filters;
    viewer?: string;
    anonymous?: boolean;
    excluded?: string[];
  }>,
) => {
  const { id, type, file, options, filters } = event.data;
  const progress = (value: number, label: string) =>
    self.postMessage({ id, type: "progress", value, label });
  try {
    if (type === "export") {
      const result = exportAnalysis(
        event.data.messages || [],
        filters,
        !!event.data.anonymous,
        event.data.excluded || [],
      );
      const originalNames =
        event.data.viewer && event.data.anonymous
          ? [
              ...new Set(
                (event.data.messages || []).flatMap((m) =>
                  m.author ? [canonicalName(m.author, filters.aliases)] : [],
                ),
              ),
            ]
          : [];
      const viewer =
        event.data.viewer && event.data.anonymous
          ? `Participante ${originalNames.indexOf(event.data.viewer) + 1}`
          : event.data.viewer || "";
      self.postMessage({ id, type: "analysis", result, viewer });
      return;
    }
    if (type === "analyze") {
      if (event.data.messages) cached = event.data.messages;
      progress(20, "Calculando estatísticas…");
      const result = analyze(cached, filters, (n) =>
        progress(n, "Calculando estatísticas…"),
      );
      const years = analyzeYears(cached, filters, result);
      self.postMessage({ id, type: "analysis", result, years });
      return;
    }
    if (!file) throw new Error("Selecione um arquivo.");
    progress(5, "Lendo arquivo local…");
    let text = "";
    if (file.size > 250 * 1024 * 1024)
      throw new Error(
        "Arquivo maior que 250 MB. Exporte sem mídia para reduzir o tamanho.",
      );
    if (/\.zip$/i.test(file.name)) {
      const zip = await JSZip.loadAsync(file),
        entries = Object.values(zip.files).filter(
          (f) =>
            !f.dir && /\.txt$/i.test(f.name) && !f.name.startsWith("__MACOSX/"),
        );
      const chats = entries.filter((f) =>
        /(?:_chat|conversa|whatsapp)/i.test(f.name),
      );
      const candidates = chats.length ? chats : entries;
      if (candidates.length !== 1)
        throw new Error(
          candidates.length
            ? "O ZIP contém vários TXT. Extraia e selecione somente a conversa desejada."
            : "O ZIP não contém uma conversa TXT.",
        );
      progress(15, "Extraindo conversa…");
      text = await new Promise<string>((resolve, reject) => {
        const parts: string[] = [];
        let size = 0;
        // JSZip exposes this streaming method at runtime but omits it on JSZipObject's types.
        const entry = candidates[0] as JSZip.JSZipObject & {
          internalStream(type: "string"): JSZip.JSZipStreamHelper<string>;
        };
        const stream = entry.internalStream("string");
        stream
          .on("data", (chunk) => {
            size += chunk.length;
            if (size > 150_000_000) {
              stream.pause();
              reject(
                new Error(
                  "Conversa descompactada maior que 150 milhões de caracteres. Use um TXT menor.",
                ),
              );
            } else parts.push(chunk);
          })
          .on("error", reject)
          .on("end", () => resolve(parts.join("")))
          .resume();
      });
    } else if (/\.txt$/i.test(file.name)) text = await file.text();
    else throw new Error("Formato inválido. Selecione TXT ou ZIP.");
    const result = parseChat(text, options, (n) =>
      progress(20 + Math.round(n * 0.75), "Reconhecendo mensagens…"),
    );
    cached = result.messages;
    self.postMessage({ id, type: "imported", result });
  } catch (error) {
    self.postMessage({
      id,
      type: "error",
      message:
        error instanceof Error
          ? error.message
          : "Não foi possível processar o arquivo.",
    });
  }
};
