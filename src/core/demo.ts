import { parseChat, defaultOptions } from "./parser";
// Deterministic synthetic fixture. Never mixed into a user's imported conversation.
export function demoChat() {
  const names = [
    "Marina Costa",
    "Lucas Almeida",
    "Beatriz Santos",
    "Pedro Lima",
    "Ana Souza",
    "Rafael Oliveira",
  ];
  const texts = [
    "bora marcar o café amanhã? ☕",
    "kkkkkk não acredito 😂",
    "o projeto ficou incrível! ✨",
    "https://github.com — olha isso",
    "bom dia, pessoal! ☀️",
    "SIM EU VOU NO ENCONTRO",
    "<imagem omitida>",
    "<áudio oculto>",
    "<figurinha omitida>",
    "vamos fazer uma viagem? 🌎",
    "o café de hoje está especial",
    "hahaha essa conversa vai longe 😂",
    "ENQUETE: qual o melhor dia?",
    "Esta mensagem foi apagada.",
  ];
  let seed = 42;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const lines = ["01/01/2026 08:00 - Você criou o grupo"];
  for (let d = 0; d < 365; d++) {
    const date = new Date(Date.UTC(2026, 0, d + 1));
    const n = Math.floor(random() * 45) + (d % 27 === 0 ? 100 : 0);
    for (let i = 0; i < n; i++) {
      const hour = Math.floor(random() * 24),
        minute = Math.floor(random() * 60),
        name = names[Math.floor(Math.pow(random(), 1.7) * names.length)];
      lines.push(
        `${date.toISOString().slice(0, 10).split("-").reverse().join("/")} ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} - ${name}: ${texts[Math.floor(random() * texts.length)]}`,
      );
    }
  }
  return parseChat(lines.join("\n"), { ...defaultOptions, dateOrder: "DMY" });
}
