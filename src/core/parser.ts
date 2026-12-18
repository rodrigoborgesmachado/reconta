import type { Message, MessageKind, ParsedChat, ParseOptions } from "./types";

export const defaultOptions: ParseOptions = {
  dateOrder: "auto",
  language: "pt",
  timezone: "America/Sao_Paulo",
};
const header =
  /^\[?(\d{1,4})[/.-](\d{1,2})[/.-](\d{1,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?\s*m\.?)?\s*(?:\]\s*|[-–]\s+)(.*)$/i;
const clean = (s: string) =>
  s
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
    .replace(/[\u00a0\u202f]/g, " ");
function* linesOf(text: string) {
  let start = 0,
    end: number;
  while ((end = text.indexOf("\n", start)) >= 0) {
    yield text.slice(start, end).replace(/\r$/, "");
    start = end + 1;
  }
  yield text.slice(start).replace(/\r$/, "");
}
export function classify(text: string): MessageKind {
  if (
    /^(?:esta mensagem foi apagada|mensagem apagada|this message was deleted|you deleted this message|você apagou esta mensagem|se eliminó este mensaje)[.!]?$/i.test(
      text.trim(),
    )
  )
    return "deleted";
  if (
    /^(?:<.*(?:figurinha|sticker).*?>|.*(?:sticker|figurinha)\s+(?:omitted|omitid[ao])|STK-\d.*\.webp(?:\s.*)?)$/i.test(
      text.trim(),
    )
  )
    return "sticker";
  if (
    /^(?:<[^>]*(?:omitted|omitid[ao]|ocult[ao])[^>]*>|(?:image|imagem|imagen|video|vídeo|audio|áudio|sticker|figurinha|document|documento|media|mídia|gif)\s+(?:omitted|omitid[ao]|ocult[ao]))$/i.test(
      text.trim(),
    ) ||
    /^(?:<anexado: |<attached: )|^\S+\s+\((?:file attached|arquivo anexado)\)$/i.test(
      text.trim(),
    ) ||
    /^(?:IMG|VID|AUD|PTT|DOC|GIF)-\d/i.test(text)
  ) {
    if (/\bgif\b|\.gif\b/i.test(text)) return "gif";
    if (
      /image|imagem|imagen|photo|foto|IMG-|\.(?:jpe?g|png|heic)\b/i.test(text)
    )
      return "image";
    if (/video|vídeo|VID-|\.mp4\b/i.test(text)) return "video";
    if (/audio|áudio|PTT-|AUD-|\.(?:opus|ogg|mp3|m4a)\b/i.test(text))
      return "audio";
    if (/document|documento|DOC-|\.(?:pdf|docx?|xlsx?|pptx?|csv)\b/i.test(text))
      return "document";
    if (/sticker|figurinha|STK-|\.webp\b/i.test(text)) return "sticker";
    return "media";
  }
  if (/^(?:POLL:|ENQUETE:|ENCUESTA:)/i.test(text)) return "poll";
  return "text";
}

// Exported wall-clock values are stored as UTC calendar coordinates, not invented instants.
// WhatsApp TXT does not contain a timezone/offset. The selected timezone is metadata only.
export function parseChat(
  input: string,
  options: ParseOptions = defaultOptions,
  progress?: (n: number) => void,
): ParsedChat {
  const messages: Message[] = [],
    warnings: string[] = [];
  let order = options.dateOrder;
  if (order === "auto") {
    order = options.language === "en" ? "MDY" : "DMY";
    let evidence = false;
    for (const raw of linesOf(input)) {
      const m = clean(raw).match(header);
      if (!m) continue;
      if (m[1].length === 4) {
        order = "YMD";
        evidence = true;
        break;
      }
      if (+m[1] > 12) {
        order = "DMY";
        evidence = true;
        break;
      }
      if (+m[2] > 12) {
        order = "MDY";
        evidence = true;
        break;
      }
    }
    if (!evidence)
      warnings.push(
        `Datas ambíguas: utilizada ordem ${order}. Confira a configuração antes de analisar.`,
      );
  }
  let skipped = 0,
    invalidHeader = false;
  let lineIndex = 0,
    processedChars = 0;
  for (const line of linesOf(input)) {
    if (lineIndex++ % 5000 === 0)
      progress?.(
        Math.round((processedChars / Math.max(1, input.length)) * 100),
      );
    processedChars += line.length + 1;
    const raw = clean(line),
      match = raw.match(header);
    if (!match) {
      if (messages.length && !invalidHeader)
        messages[messages.length - 1].text += `\n${raw}`;
      else if (raw.trim()) skipped++;
      continue;
    }
    const [, a, b, c, hh, mm, ss, meridiem, body] = match;
    let year = +(order === "YMD" ? a : c),
      day = +(order === "DMY" ? a : c);
    const month = +(order === "MDY" ? a : b);
    if (year < 100) year += year < 70 ? 2000 : 1900;
    if (order === "MDY") day = +b;
    let hour = +hh;
    if (meridiem) hour = (hour % 12) + (/p/i.test(meridiem) ? 12 : 0);
    const timestamp = Date.UTC(year, month - 1, day, hour, +mm, +(ss || 0));
    const date = new Date(timestamp);
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day ||
      +mm > 59 ||
      +(ss || 0) > 59 ||
      hour > 23 ||
      (meridiem && (+hh < 1 || +hh > 12))
    ) {
      skipped++;
      invalidHeader = true;
      continue;
    }
    invalidHeader = false;
    const split = body.indexOf(": ");
    const author =
      split > 0 ? body.slice(0, split).trim().normalize("NFC") : null;
    const text = author ? body.slice(split + 2) : body;
    messages.push({
      id: messages.length,
      timestamp,
      day: date.toISOString().slice(0, 10),
      hour,
      weekday: date.getUTCDay(),
      author,
      text,
      kind: author ? "text" : "system",
      edited: false,
    });
  }
  for (const m of messages) {
    if (m.author) m.kind = classify(m.text.trim());
    m.edited =
      /(?:<mensagem editada>|<this message was edited>|\(editad[ao]\)|<se editó este mensaje>)/i.test(
        m.text,
      );
  }
  messages.sort((a, b) => a.timestamp - b.timestamp || a.id - b.id);
  if (skipped)
    warnings.push(`${skipped} linha(s) sem cabeçalho válido foram ignoradas.`);
  if (!messages.length)
    throw new Error(
      "Nenhuma mensagem reconhecida. Confira o TXT exportado e a ordem das datas.",
    );
  return {
    messages,
    participants: [
      ...new Set(messages.flatMap((m) => (m.author ? [m.author] : []))),
    ].sort(),
    warnings,
  };
}
