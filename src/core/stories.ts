import type { Analysis, Filters, MomentEdit, Story } from "./types";
import { participantGrowth } from "./temporal";
import { momentTitle, wordHighlights } from "./editorial";
export const number = (n: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(n);
export function buildStories(
  a: Analysis,
  name: string,
  humor: string,
  edits: Record<string, MomentEdit> = {},
  filters: Pick<Filters, "language" | "ignoredWords" | "excludeNames"> = {
    language: "pt",
  },
): Story[] {
  a = { ...a, wordCounts: wordHighlights(a, filters) };
  const peak = [...a.daily].sort((x, y) => y.count - x.count)[0],
    month = [...a.monthly].sort((x, y) => y.count - x.count)[0];
  const stories: Story[] = [
    {
      id: "cover",
      eyebrow: "SEU GRUPO. SUAS HISTÓRIAS.",
      title: name,
      value: "Deu conversa.",
      detail: `${a.start} → ${a.end}`,
      color: "lime",
    },
    {
      id: "numbers",
      eyebrow: "UM PERÍODO E TANTO",
      title: "Cada mensagem conta.",
      value: number(a.total),
      detail: `mensagens · ${number(a.people.length)} pessoas · ${number(a.activeDays)} dias de conversa`,
      color: "purple",
    },
    {
      id: "words",
      eyebrow: "DAVA PARA ESCREVER UM LIVRO",
      title: "Vocês tinham muito a dizer.",
      value: number(a.words),
      detail: `palavras e ${number(a.characters)} caracteres em mensagens textuais.`,
      color: "orange",
    },
    {
      id: "dispute",
      eyebrow: "UMA DISPUTA MEMORÁVEL",
      title: "O topo ficou disputado.",
      value: a.people[0]?.name || "Sem participantes",
      detail:
        a.curiosities[0] ||
        "Importe mais mensagens para comparar participantes.",
      color: "pink",
    },
    {
      id: "peak",
      eyebrow: "O DIA MAIS MOVIMENTADO",
      title:
        humor === "Zoação" ? "Ninguém largou o celular." : "Esse dia rendeu.",
      value: peak?.name || "—",
      detail: `${number(peak?.count || 0)} mensagens no mesmo dia.`,
      color: "lime",
    },
    {
      id: "month",
      eyebrow: "O MÊS DO GRUPO",
      title: "O assunto não acabava.",
      value: month?.name || "—",
      detail: `${number(month?.count || 0)} mensagens no mês mais ativo.`,
      color: "purple",
    },
    {
      id: "words-top",
      eyebrow: "O VOCABULÁRIO DE VOCÊS",
      title: "As palavras favoritas.",
      value:
        a.wordCounts
          .slice(0, 4)
          .map((w) => w.name)
          .join(" · ") || "Sem palavras",
      detail:
        "Frequência textual com remoção de palavras comuns do idioma selecionado.",
      color: "orange",
    },
    {
      id: "emojis",
      eyebrow: "QUANDO AS PALAVRAS NÃO BASTAM",
      title: "Uma conversa em emojis.",
      value:
        a.emojiCounts
          .slice(0, 5)
          .map((w) => w.name)
          .join(" ") || "—",
      detail: `${number(a.emojis)} emojis em mensagens textuais.`,
      color: "pink",
    },
    {
      id: "medals",
      eyebrow: "A ESTANTE DE TROFÉUS",
      title: "Colecionando histórias.",
      value: a.medals[0]?.name || "—",
      detail: `${a.medals[0]?.count || 0} primeiros lugares nas premiações.`,
      color: "purple",
    },
  ];
  const growth = participantGrowth(
    a.people,
    a.monthly.map((m) => m.name),
  ).find((p) => p.difference > 0);
  if (growth)
    stories.splice(4, 0, {
      id: "growth",
      eyebrow: "QUEM AUMENTOU A PARTICIPAÇÃO",
      title: "Quem entrou no ritmo.",
      value: `+${number(growth.difference)}`,
      detail: `${growth.name} · mensagens no último mês registrado em comparação ao primeiro (${a.monthly[0].name} → ${a.monthly.at(-1)!.name}). ${growth.percent === null ? "Sem mensagens no mês inicial." : `${number(growth.percent)}% de aumento.`} Meses podem estar incompletos.`,
      color: "orange",
    });
  for (const award of a.awards.filter(
    (award) =>
      award.ranking.length &&
      ["king", "laugh", "sticker", "audio", "night", "poll"].includes(award.id),
  )) {
    const winners = award.ranking.filter((r) => r.rank === 1);
    stories.push({
      id: `award-${award.id}`,
      eyebrow: `${award.icon} ${award.name.toLocaleUpperCase()}`,
      title: winners.map((w) => w.name).join(" e "),
      value: number(winners[0].value),
      detail: award.phrase,
      color: ["lime", "purple", "orange", "pink"][stories.length % 4],
    });
  }
  for (const session of a.sessions
    .filter(
      (s) =>
        !edits[s.id]?.excluded &&
        (edits[s.id]?.favorite ||
          !!edits[s.id]?.title?.trim() ||
          !!edits[s.id]?.description?.trim()),
    )
    .sort(
      (x, y) =>
        (edits[x.id]?.order ?? a.sessions.indexOf(x)) -
        (edits[y.id]?.order ?? a.sessions.indexOf(y)),
    )
    .slice(0, 3)) {
    const edit = edits[session.id];
    stories.push({
      id: `moment-${session.id}`,
      eyebrow: "UM MOMENTO PARA LEMBRAR",
      title: edit?.title || momentTitle(session),
      value: number(session.count),
      detail:
        edit?.description ||
        `mensagens em ${new Date(session.start).toISOString().slice(0, 10)} · ${session.words
          .slice(0, 3)
          .map((w) => w.name)
          .join(", ")}`,
      color: "orange",
    });
    for (const quote of edit?.quotes || [])
      stories.push({
        id: `quote-${session.id}-${quote.messageId}`,
        eyebrow: "UMA FRASE DAQUELE MOMENTO",
        title: quote.author,
        value: `“${quote.text.slice(0, 180)}${quote.text.length > 180 ? "…" : ""}”`,
        detail: "Trecho original selecionado na narrativa e revisado por você.",
        color: "pink",
      });
  }
  const longest = a.people
    .filter((p) => p.longest.length >= 30)
    .sort((x, y) => y.longest.length - x.longest.length)[0];
  if (longest)
    stories.push({
      id: "quote-original",
      eyebrow: "NAS PALAVRAS DO GRUPO",
      title: longest.name,
      value:
        "“" +
        longest.longest.slice(0, 180) +
        (longest.longest.length > 180 ? "…" : "") +
        "”",
      detail:
        "Trecho original da maior mensagem textual no período. Seleção por tamanho, sem inferência de contexto.",
      color: "pink",
    });
  stories.push({
    id: "end",
    eyebrow: "A HISTÓRIA CONTINUA",
    title:
      humor === "Neutro"
        ? "Até a próxima conversa."
        : "Que venham os próximos áudios.",
    value: "Vocês fizeram história.",
    detail: `${name} · ${a.start} → ${a.end} · WPP Group Data`,
    color: "lime",
  });
  return stories;
}
