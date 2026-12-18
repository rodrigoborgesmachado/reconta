import type { Award, AwardDefinition, Person, RankedPerson } from "./types";
export const awardDefinitions: AwardDefinition[] = [
  {
    id: "king",
    name: "Rei do grupo",
    icon: "👑",
    description: "Maior quantidade de mensagens.",
    unit: "mensagens",
    metric: (p) => p.messages,
  },
  {
    id: "ghost",
    name: "Fantasma",
    icon: "👻",
    description: "Menor quantidade entre participantes ativos.",
    unit: "mensagens",
    metric: (p) => p.messages,
    ascending: true,
    proportional: false,
  },
  {
    id: "laugh",
    name: "Rei da risada",
    icon: "😂",
    description: "Mensagens contendo uma ou mais risadas.",
    unit: "mensagens com risada",
    metric: (p) => p.laughs,
  },
  ...(
    [
      ["sticker", "Figurinha ambulante", "🃏", "figurinhas"],
      ["audio", "Podcaster", "🎙️", "áudios"],
      ["video", "Cinegrafista", "🎬", "vídeos"],
      ["image", "Fotógrafo", "📸", "imagens"],
      ["poll", "Presidente do TSE", "🗳️", "enquetes"],
      ["deleted", "Destruidor de provas", "🫥", "mensagens apagadas"],
    ] as const
  ).map(([id, name, icon, unit]) => ({
    id,
    name,
    icon,
    unit,
    description: `Quantidade de ${unit} identificáveis no arquivo.`,
    metric: (p: Person) => p.kinds[id],
  })),
  {
    id: "night",
    name: "Corujão",
    icon: "🦉",
    description: "Mensagens das 01:00 até antes das 05:00.",
    unit: "mensagens",
    metric: (p) => p.night,
  },
  {
    id: "early",
    name: "Madrugador",
    icon: "🌅",
    description: "Mensagens das 05:00 até antes das 08:00.",
    unit: "mensagens",
    metric: (p) => p.early,
  },
  {
    id: "profanity",
    name: "Boca suja",
    icon: "🤬",
    description:
      "Ocorrências do dicionário explícito de palavrões; sem análise de intenção.",
    unit: "ocorrências",
    metric: (p) => p.profanity,
  },
  {
    id: "writer",
    name: "Escritor de textão",
    icon: "✍️",
    description:
      "Média de caracteres textuais. Mínimo de 20 mensagens textuais.",
    unit: "caracteres por texto",
    minimum: 20,
    metric: (p) => (p.textMessages >= 20 ? p.average : 0),
    proportional: false,
  },
  {
    id: "author",
    name: "Autor do ano",
    icon: "📚",
    description: "Quantidade total de palavras textuais.",
    unit: "palavras",
    metric: (p) => p.words,
  },
  {
    id: "consecutive",
    name: "Metralhadora",
    icon: "⚡",
    description: "Maior sequência de mensagens seguidas sem outro autor.",
    unit: "mensagens seguidas",
    metric: (p) => p.consecutive,
    proportional: false,
  },
  {
    id: "links",
    name: "Distribuidor de links",
    icon: "🔗",
    description: "URLs HTTP e HTTPS compartilhadas.",
    unit: "links",
    metric: (p) => p.links,
  },
  {
    id: "questions",
    name: "Interrogador",
    icon: "❓",
    description: "Mensagens textuais contendo interrogação.",
    unit: "mensagens",
    metric: (p) => p.questions,
  },
  {
    id: "shout",
    name: "Gritão",
    icon: "📣",
    description: "Pelo menos 5 letras e 70% das letras em caixa alta.",
    unit: "mensagens",
    metric: (p) => p.shouting,
  },
  {
    id: "revive",
    name: "Ressuscitador",
    icon: "🧟",
    description: "Primeira mensagem após 6 horas ou mais de silêncio.",
    unit: "retomadas",
    metric: (p) => p.resurrections,
  },
  {
    id: "marathon",
    name: "Maratonista",
    icon: "🏃",
    description: "Maior sequência de dias com participação.",
    unit: "dias consecutivos",
    metric: (p) => p.streak,
    proportional: false,
  },
  {
    id: "regular",
    name: "Funcionário do mês",
    icon: "🗓️",
    description:
      "Quantidade de dias distintos com participação; mínimo de 20 mensagens.",
    unit: "dias ativos",
    minimum: 20,
    metric: (p) => p.days,
    proportional: false,
  },
  {
    id: "emoji",
    name: "Rei dos emojis",
    icon: "🥰",
    description: "Emojis completos, incluindo sequências compostas.",
    unit: "emojis",
    metric: (p) => p.emojis,
  },
];
export function rankPeople(
  people: Person[],
  metric: (p: Person) => number,
  ascending = false,
): RankedPerson[] {
  const rows = people
    .map((p) => ({ name: p.name, value: metric(p), rank: 0, gap: 0 }))
    .filter((p) => p.value > 0)
    .sort(
      (a, b) =>
        (ascending ? a.value - b.value : b.value - a.value) ||
        a.name.localeCompare(b.name),
    );
  for (let i = 0; i < rows.length; i++) {
    rows[i].rank =
      i && rows[i].value === rows[i - 1].value ? rows[i - 1].rank : i + 1;
    rows[i].gap = i ? Math.abs(rows[i - 1].value - rows[i].value) : 0;
  }
  return rows;
}
export function buildAwards(people: Person[], proportional = false): Award[] {
  const awards = awardDefinitions.map((def) => {
    const ratio = proportional && def.proportional !== false;
    const ranking = rankPeople(
      people.filter(
        (p) => p.messages >= Math.max(def.minimum || 1, ratio ? 20 : 1),
      ),
      (p) => (def.metric(p) / (ratio ? p.messages : 1)) * (ratio ? 100 : 1),
      def.ascending,
    );
    const winners = ranking.filter((r) => r.rank === 1);
    return {
      id: def.id,
      name: def.name,
      icon: def.icon,
      description: def.description,
      unit: ratio ? `${def.unit} / 100 mensagens` : def.unit,
      ranking,
      phrase: !winners.length
        ? "Sem dados suficientes para esta premiação."
        : winners.length > 1
          ? `Empate entre ${winners.map((w) => w.name).join(", ")}.`
          : `${winners[0].name} lidera com ${Number(winners[0].value.toFixed(1))} ${ratio ? "por 100 mensagens" : def.unit}.`,
    };
  });
  const wins: Record<string, number> = Object.create(null);
  awards.forEach((a) =>
    a.ranking
      .filter((r) => r.rank === 1)
      .forEach((r) => (wins[r.name] = (wins[r.name] || 0) + 1)),
  );
  awards.push({
    id: "collector",
    name: "Colecionador de troféus",
    icon: "🏆",
    description:
      "Vitórias nas demais premiações; empates contam para todos os vencedores.",
    unit: "troféus",
    ranking: rankPeople(people, (p) => wins[p.name] || 0),
    phrase: "Um troféu para cada primeiro lugar, incluindo empates.",
  });
  return awards;
}
