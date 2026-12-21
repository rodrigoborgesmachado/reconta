import { analyze } from "./analysis";
import { buildStories, number } from "./stories";
import { counts } from "./text";
import type { Analysis, Filters, Message, MomentEdit, Story } from "./types";

// One pass to partition the history. Analyze each year independently: ranks,
// vocabulary and streaks cannot be reconstructed from all-time totals.
export function analyzeYears(
  messages: Message[],
  filters: Filters,
  completeAnalysis?: Analysis,
): Record<string, Analysis> {
  const buckets = new Map<string, Message[]>();
  for (const message of messages) {
    const year = message.day.slice(0, 4);
    if (!buckets.has(year)) buckets.set(year, []);
    buckets.get(year)!.push(message);
  }
  if (
    buckets.size === 1 &&
    completeAnalysis &&
    !filters.start &&
    !filters.end &&
    !filters.participants.length
  ) {
    const year = buckets.keys().next().value!;
    return completeAnalysis.total > 0 ? { [year]: completeAnalysis } : {};
  }
  return Object.fromEntries(
    [...buckets]
      .map(([year, items]): [string, Analysis] => [
        year,
        analyze(items, {
          ...filters,
          start: "",
          end: "",
          participants: [],
        }),
      ])
      .filter(([, result]) => result.total > 0),
  );
}

export function retrospectiveScope(
  a: Analysis,
  annual: Record<string, Analysis>,
  requested?: string,
) {
  // Old snapshots may only contain the entire period. Never pretend a
  // multiyear aggregate is an annual result.
  const available = Object.keys(annual).length
    ? annual
    : a.total && a.start.slice(0, 4) === a.end.slice(0, 4)
      ? { [a.start.slice(0, 4)]: a }
      : {};
  const years = Object.keys(available).sort().reverse();
  const year =
    requested && years.includes(requested) ? requested : years[0] || "";
  return { years, year, analysis: available[year] || a };
}

export function personalStories(a: Analysis, person: string): Story[] {
  if (!person) return [];
  const p = a.people.find((p) => p.name === person);
  if (!p)
    return [
      {
        id: "personal-messages",
        eyebrow: "SUA PARTICIPAÇÃO",
        title: "Seu registro neste período.",
        value: "0",
        detail: `${person} · nenhuma mensagem registrada no período disponível.`,
        color: "purple",
      },
    ];
  const rank =
    1 + a.people.filter((other) => other.messages > p.messages).length;
  const tied =
    a.people.filter((other) => other.messages === p.messages).length > 1;
  const topHours = p.hours
    .map((count, hour) => ({ count, hour }))
    .filter((h) => h.count > 0)
    .sort((a, b) => b.count - a.count || a.hour - b.hour);
  const peak = topHours[0];
  const hours = topHours
    .filter((h) => h.count === peak?.count)
    .map((h) => `${String(h.hour).padStart(2, "0")}h`);
  const words = counts(p.wordCounts).slice(0, 4);
  const emojis = counts(p.emojiCounts).slice(0, 5);
  const stories: Story[] = [
    {
      id: "personal-messages",
      eyebrow: "VOCÊ FAZ PARTE DESSA HISTÓRIA",
      title: "O papo também foi seu.",
      value: number(p.messages),
      detail: `${person} · mensagens suas, ${number(a.total ? (p.messages / a.total) * 100 : 0)}% das ${number(a.total)} mensagens do grupo.`,
      color: "purple",
    },
    {
      id: "personal-rank",
      eyebrow: "SEU LUGAR NO GRUPO",
      title: "Sua participação em perspectiva.",
      value: `${rank}º`,
      detail: `${person} · posição por mensagens entre ${number(a.people.length)} participantes ativos.${tied ? " Posição compartilhada em empate." : ""}`,
      color: "lime",
    },
    {
      id: "personal-days",
      eyebrow: "VOCÊ ESTEVE POR AQUI",
      title: "Uma presença que se conta em dias.",
      value: number(p.days),
      detail: `${person} · dias com mensagens suas, de ${number(a.activeDays)} dias ativos do grupo. Sua maior sequência foi de ${number(p.streak)} dias consecutivos.`,
      color: "orange",
    },
  ];
  if (peak)
    stories.push({
      id: "personal-hours",
      eyebrow: "SEU HORÁRIO MAIS ATIVO",
      title:
        hours.length > 1
          ? "Seu pico teve companhia."
          : "Sua hora de entrar no papo.",
      value: hours.slice(0, 3).join(" · "),
      detail: `${person} · ${number(peak.count)} mensagens em cada faixa de uma hora empatada no pico.${hours.length > 3 ? ` ${hours.length} faixas empataram ao todo.` : ""} Horários conforme o fuso escolhido na importação.`,
      color: "pink",
    });
  if (words.length)
    stories.push({
      id: "personal-words",
      eyebrow: "SEU VOCABULÁRIO",
      title: "Palavras que você repetiu.",
      value: words.map((w) => w.name).join(" · "),
      detail: `${person} · termos mais frequentes nas suas mensagens, após os filtros de palavras. Não indicam o assunto da conversa.`,
      color: "orange",
    });
  if (emojis.length)
    stories.push({
      id: "personal-emojis",
      eyebrow: "SEUS EMOJIS",
      title: "Seu jeito de reagir.",
      value: emojis.map((e) => e.name).join(" "),
      detail: `${person} · ${number(p.emojis)} emojis nas suas mensagens. Estes foram os mais usados.`,
      color: "pink",
    });
  return stories;
}

export function buildRetrospective(
  a: Analysis,
  name: string,
  humor: string,
  edits: Record<string, MomentEdit>,
  filters: Filters,
  year: string,
  person = "",
): Story[] {
  const stories = buildStories(a, name, humor, edits, filters);
  stories[0] = {
    ...stories[0],
    title: year ? `${name} · ${year}` : name,
    value: person
      ? year
        ? "Seu ano no grupo."
        : "Sua história no grupo."
      : stories[0].value,
    detail: `${person ? `${person} · ` : ""}${a.start} → ${a.end}`,
  };
  stories.splice(2, 0, ...personalStories(a, person));
  return stories;
}
