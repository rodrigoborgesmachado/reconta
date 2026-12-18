import {
  ArrowDownToLine,
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Clock3,
  Flame,
  MessageCircle,
  MoreHorizontal,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useChat } from "../state";
import {
  ActivityChart,
  Bars,
  Calendar,
  Heatmap,
  InteractionGraph,
} from "./Charts";
import { canonicalName, comparePeople, filterMessages } from "../core/analysis";
import { counts, normalize } from "../core/text";
import { number } from "../core/stories";
import { buildAwards } from "../core/awards";
import type { Count, Message, Person, Session } from "../core/types";
import AIMoment from "./AIMoment";
import ActivityInsights from "./ActivityInsights";
const date = (v: number) =>
  new Date(v).toLocaleString("pt-BR", {
    timeZone: "UTC",
    dateStyle: "short",
    timeStyle: "short",
  });
export function Panel({
  title,
  subtitle,
  children,
  action,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action || <MoreHorizontal size={18} className="muted" />}
      </div>
      {children}
    </section>
  );
}
function Avatar({ name, index = 0 }: { name: string; index?: number }) {
  return (
    <span className={`avatar color-${index % 5}`}>
      {name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")}
    </span>
  );
}
export function Messages({
  messages,
  title,
  onClose,
}: {
  messages: Message[];
  title: string;
  onClose: () => void;
}) {
  const [page, setPage] = useState(0);
  return (
    <div className="modal-backdrop">
      <section
        className="modal messages-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="messages-title"
      >
        <button
          className="icon-button modal-close"
          aria-label="Fechar mensagens"
          onClick={onClose}
        >
          <X />
        </button>
        <h2 id="messages-title">{title}</h2>
        <p>{number(messages.length)} mensagens · texto original</p>
        <div className="message-list">
          {messages.slice(page * 50, page * 50 + 50).map((m) => (
            <article key={m.id}>
              <div>
                <strong>{m.author || "Sistema"}</strong>
                <small>
                  {date(m.timestamp)} {m.edited && "· editada"}
                </small>
              </div>
              <p>{m.text}</p>
            </article>
          ))}
          {!messages.length && (
            <p className="empty">Nenhuma mensagem neste recorte.</p>
          )}
        </div>
        <div className="pagination">
          <button
            className="button small"
            disabled={!page}
            onClick={() => setPage(page - 1)}
          >
            Anterior
          </button>
          <span>
            {page + 1} / {Math.max(1, Math.ceil(messages.length / 50))}
          </span>
          <button
            className="button small"
            disabled={(page + 1) * 50 >= messages.length}
            onClick={() => setPage(page + 1)}
          >
            Próxima
          </button>
        </div>
      </section>
    </div>
  );
}
export function Overview() {
  const { analysis: a, chat, name, filters } = useChat(),
    [picked, setPicked] = useState("");
  if (!a) return null;
  const peak = [...a.daily].sort((x, y) => y.count - x.count)[0],
    hour = [...a.hours].sort((x, y) => y.count - x.count)[0];
  return (
    <>
      <div className="welcome-row">
        <div>
          <span className="eyebrow">CADA MENSAGEM CONTA UMA HISTÓRIA</span>
          <h1>
            O papo rendeu, hein? <span className="wave">✳</span>
          </h1>
          <p>
            Um novo olhar para as conversas de <strong>{name}</strong>.
          </p>
        </div>
        <Link className="button" to="/app/export">
          <ArrowDownToLine size={16} /> Exportar dados
        </Link>
      </div>
      <div className="stat-grid">
        {[
          {
            label: "Mensagens trocadas",
            value: a.total,
            icon: MessageCircle,
            foot: `${number(a.words)} palavras em boa companhia`,
            color: "green",
          },
          {
            label: "Participantes ativos",
            value: a.people.length,
            icon: Users,
            foot: "Cada pessoa faz parte da história",
            color: "purple",
          },
          {
            label: "Mensagens por dia",
            value: a.days ? a.total / a.days : 0,
            icon: TrendingUp,
            foot: `Em ${number(a.days)} dias analisados`,
            color: "orange",
          },
          {
            label: "Dias de conversa",
            value: a.activeDays,
            icon: CalendarDays,
            foot: `${a.days ? Math.round((a.activeDays / a.days) * 100) : 0}% dos dias com atividade`,
            color: "blue",
          },
        ].map((s) => (
          <article className="stat-card" key={s.label}>
            <div>
              <span>{s.label}</span>
              <span className={`stat-icon ${s.color}`}>
                <s.icon size={17} />
              </span>
            </div>
            <strong>{number(s.value)}</strong>
            <small>{s.foot}</small>
          </article>
        ))}
      </div>
      <div className="overview-main">
        <Panel
          title="O ritmo da conversa"
          subtitle="Cada ponto, um monte de assunto."
          action={
            <span className="chart-legend">
              <i /> Mensagens
            </span>
          }
        >
          <ActivityChart data={a.monthly} />
          <div className="panel-bottom">
            <span>
              <TrendingUp size={14} /> {a.monthly.length} meses de história
            </span>
            <Link to="/app/activity">
              Explorar atividade <ArrowRight size={14} />
            </Link>
          </div>
        </Panel>
        <Panel
          title="As vozes do grupo"
          subtitle="Quem mais movimentou a conversa."
          action={
            <Link className="text-button" to="/app/participants">
              Ver todos <ArrowRight size={14} />
            </Link>
          }
        >
          <div className="people-ranking">
            {a.people.slice(0, 5).map((p, i) => (
              <Link
                to={`/app/participants/${encodeURIComponent(p.name)}`}
                className="person-row"
                key={p.name}
              >
                <span className="rank-position">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Avatar name={p.name} index={i} />
                <div>
                  <strong>{p.name}</strong>
                  <small>
                    {((p.messages / Math.max(1, a.total)) * 100).toFixed(1)}% da
                    conversa
                  </small>
                </div>
                <strong>{number(p.messages)}</strong>
              </Link>
            ))}
          </div>
        </Panel>
      </div>
      <div className="highlight-grid">
        <article className="insight-card">
          <div className="insight-label">
            <Flame size={17} /> O DIA QUE NÃO ACABAVA
          </div>
          <strong>
            {peak
              ? new Date(peak.name + "T12:00:00Z").toLocaleDateString("pt-BR", {
                  day: "numeric",
                  month: "long",
                  timeZone: "UTC",
                })
              : "Sem atividade"}
          </strong>
          <p>{number(peak?.count || 0)} mensagens. O grupo tinha assunto.</p>
          <button
            className="text-button"
            onClick={() => peak && setPicked(peak.name)}
          >
            Revisitar esse dia <ArrowRight size={14} />
          </button>
        </article>
        <article className="insight-card">
          <div className="insight-label">
            <Clock3 size={17} /> A HORA DO PAPO
          </div>
          <strong>{hour?.name || "—"}</strong>
          <p>O horário favorito para colocar o papo em dia.</p>
          <Link className="text-button" to="/app/activity">
            Ver horários <ArrowRight size={14} />
          </Link>
        </article>
        <article className="mini-wrapped">
          <div>
            <Sparkles size={19} />
            <span>WHATSAPP WRAPPED</span>
          </div>
          <h2>
            A sua conversa
            <br />
            merece um replay.
          </h2>
          <Link to="/app/wrapped">
            Criar retrospectiva <ArrowRight size={16} />
          </Link>
          <span className="wrapped-flower" aria-hidden="true">
            ✳
          </span>
        </article>
      </div>
      <Panel
        title="Um ano de boas conversas"
        subtitle="Pequenos quadrados, grandes histórias."
        action={<span className="pill">{a.activeDays} dias ativos</span>}
      >
        <Calendar data={a.daily} onPick={setPicked} />
      </Panel>
      <div className="two-columns">
        <Panel
          title="Coisas que só os números contam"
          subtitle="Curiosidades calculadas a partir deste recorte."
        >
          <div className="curiosities">
            {a.curiosities.map((c, i) => (
              <p key={c}>
                <span>0{i + 1}</span>
                {c}
              </p>
            ))}
          </div>
        </Panel>
        <Panel title="O grupo, em detalhes">
          <div className="detail-metrics">
            {[
              ["Emojis", number(a.emojis)],
              ["Links compartilhados", number(a.links)],
              ["Caracteres", number(a.characters)],
              ["Maior sequência ativa", `${a.longestStreak} dias`],
              ["Maior silêncio", `${number(a.silence / 3600000)} h`],
              ["Intervalo médio", `${number(a.averageGap / 60000)} min`],
              ["Eventos de sistema", number(a.system)],
              ["Mensagens apagadas", number(a.kinds.deleted)],
            ].map(([l, v]) => (
              <div key={l}>
                <span>{l}</span>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
        </Panel>
      </div>
      {picked && (
        <Messages
          title={`Conversa em ${picked}`}
          messages={filterMessages(chat?.messages || [], filters).filter(
            (m) => m.day === picked,
          )}
          onClose={() => setPicked("")}
        />
      )}
    </>
  );
}
export function Activity() {
  const { analysis: a, chat, filters } = useChat(),
    [group, setGroup] = useState("monthly"),
    [picked, setPicked] = useState(""),
    [cumulative, setCumulative] = useState(false);
  if (!a) return null;
  const sets: Record<string, Count[]> = {
    daily: a.daily,
    weekly: a.weekly,
    monthly: a.monthly,
    yearly: a.yearly,
  };
  let sum = 0;
  const data = sets[group].map((d) => ({
    ...d,
    count: cumulative ? (sum += d.count) : d.count,
  }));
  return (
    <>
      <PageTitle
        title="O tempo da conversa"
        subtitle="Descubra quando o grupo ganha vida."
      />
      <Panel
        title="Atividade ao longo do tempo"
        subtitle="Clique em um período para explorar as mensagens."
        action={
          <div className="inline">
            <select
              aria-label="Agrupar atividade"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
            >
              <option value="daily">Por dia</option>
              <option value="weekly">Por semana</option>
              <option value="monthly">Por mês</option>
              <option value="yearly">Por ano</option>
            </select>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={cumulative}
                onChange={(e) => setCumulative(e.target.checked)}
              />{" "}
              Acumulada
            </label>
          </div>
        }
      >
        <ActivityChart data={data} onPick={setPicked} />
      </Panel>
      <div className="two-columns">
        <Panel title="O relógio do grupo">
          <ActivityChart data={a.hours} bar />
        </Panel>
        <Panel title="Tem dia para conversar?">
          <ActivityChart data={a.weekdays} bar />
        </Panel>
      </div>
      <Panel
        title="Cada horário tem sua história"
        subtitle="Atividade por dia da semana e hora."
      >
        <Heatmap data={a.heatmap} />
      </Panel>
      <Panel title="Calendário da conversa">
        <Calendar
          data={a.daily}
          onPick={(day) => {
            setGroup("daily");
            setPicked(day);
          }}
        />
      </Panel>
      <div className="two-columns">
        <Panel title="Dias úteis × fim de semana">
          <Bars
            data={[
              {
                name: "Dias úteis",
                count: a.weekdays.slice(1, 6).reduce((s, d) => s + d.count, 0),
              },
              {
                name: "Fim de semana",
                count: a.weekdays[0].count + a.weekdays[6].count,
              },
            ]}
          />
        </Panel>
      </div>
      <ActivityInsights analysis={a} />
      {picked && (
        <Messages
          title={`Atividade: ${picked}`}
          messages={filterMessages(chat?.messages || [], filters).filter((m) =>
            group === "weekly"
              ? m.day >= picked &&
                m.day <
                  new Date(Date.parse(picked) + 7 * 86400000)
                    .toISOString()
                    .slice(0, 10)
              : m.day.startsWith(picked),
          )}
          onClose={() => setPicked("")}
        />
      )}
    </>
  );
}
export function PageTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="page-title">
      <span className="eyebrow">OS DETALHES FAZEM A HISTÓRIA</span>
      <h1>{title}</h1>
      <p>{subtitle}</p>
    </div>
  );
}
function PersonDetails({ p, total }: { p: Person; total: number }) {
  return (
    <>
      <div className="profile-heading">
        <Avatar name={p.name} />
        <div>
          <h2>{p.name}</h2>
          <p>
            {((p.messages / Math.max(1, total)) * 100).toFixed(1)}% das
            mensagens no período
          </p>
        </div>
      </div>
      <div className="detail-metrics">
        {[
          ["Mensagens", number(p.messages)],
          ["Média diária (dias ativos)", number(p.messages / p.days)],
          ["Dias ativos", number(p.days)],
          ["Horário favorito", `${p.hours.indexOf(Math.max(...p.hours))}h`],
          [
            "Dia favorito",
            ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][
              p.weekdays.indexOf(Math.max(...p.weekdays))
            ],
          ],
          ["Média de caracteres", number(p.average)],
          ["Palavras", number(p.words)],
          ["Emojis", number(p.emojis)],
          ["Links", number(p.links)],
          ["Mensagens seguidas", number(p.consecutive)],
          ["Dias consecutivos", number(p.streak)],
          ["Primeiro registro", date(p.first)],
          ["Último registro", date(p.last)],
        ].map(([l, v]) => (
          <div key={l}>
            <span>{l}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
    </>
  );
}
export function Participants() {
  const { analysis: a } = useChat(),
    { person: routePerson } = useParams(),
    [selected, setSelected] = useState<string[]>([]);
  if (!a) return null;
  const p = a.people.find((p) => p.name === routePerson),
    chosen = a.people.filter((p) => selected.includes(p.name));
  return (
    <>
      <PageTitle
        title={p ? p.name : "As pessoas por trás do papo"}
        subtitle="Cada participante tem um jeito de fazer parte da conversa."
      />
      {p ? (
        <>
          <Link className="text-button" to="/app/participants">
            ← Todos os participantes
          </Link>
          <Panel title="Uma voz, muitas histórias">
            <PersonDetails p={p} total={a.total} />
            <h3>Maior mensagem textual</h3>
            <blockquote className="longest-message">
              {p.longest || "Nenhuma mensagem textual."}
            </blockquote>
          </Panel>
          <div className="two-columns">
            <Panel title="Palavras favoritas">
              <Bars data={counts(p.wordCounts)} />
            </Panel>
            <Panel title="Emojis favoritos">
              <Bars data={counts(p.emojiCounts)} />
            </Panel>
            <Panel title="Palavrões identificados">
              <Bars data={counts(p.profanityCounts)} />
            </Panel>
            <Panel title="Mídias por tipo">
              <Bars
                data={Object.entries(p.kinds)
                  .filter(([k]) => !["text", "system"].includes(k))
                  .map(([name, count]) => ({ name, count }))}
              />
            </Panel>
          </div>
          <Panel title="Evolução mensal">
            <ActivityChart
              data={Object.entries(p.months)
                .map(([name, count]) => ({ name, count }))
                .sort((x, y) => x.name.localeCompare(y.name))}
            />
          </Panel>
          <Panel title="Troféus conquistados">
            <div className="award-tags">
              {a.awards
                .filter((aw) =>
                  aw.ranking.some((r) => r.name === p.name && r.rank === 1),
                )
                .map((aw) => (
                  <span key={aw.id}>
                    {aw.icon} {aw.name}
                  </span>
                ))}
            </div>
          </Panel>
        </>
      ) : (
        <>
          <Panel
            title="Ranking de participação"
            subtitle="Selecione duas ou mais pessoas para comparar."
          >
            <div className="participants-table">
              {a.people.map((p, i) => (
                <div className="person-table-row" key={p.name}>
                  <input
                    type="checkbox"
                    aria-label={`Comparar ${p.name}`}
                    checked={selected.includes(p.name)}
                    onChange={() =>
                      setSelected(
                        selected.includes(p.name)
                          ? selected.filter((n) => n !== p.name)
                          : [...selected, p.name],
                      )
                    }
                  />
                  <span className="rank-position">
                    {a.people.findIndex((x) => x.messages === p.messages) + 1}
                  </span>
                  <Avatar name={p.name} index={i} />
                  <Link to={`/app/participants/${encodeURIComponent(p.name)}`}>
                    {p.name}
                    <small>{p.days} dias ativos</small>
                  </Link>
                  <strong>{number(p.messages)}</strong>
                  <span>
                    {((p.messages / Math.max(1, a.total)) * 100).toFixed(1)}%
                  </span>
                  <ChevronRight size={16} />
                </div>
              ))}
            </div>
          </Panel>
          {chosen.length >= 2 && (
            <Panel
              title="Lado a lado"
              subtitle="Diferença em mensagens em relação à primeira pessoa selecionada."
            >
              <div className="comparison-grid">
                {chosen.map((p) => {
                  const d = comparePeople(p, chosen[0]);
                  return (
                    <article key={p.name}>
                      <PersonDetails p={p} total={a.total} />
                      <p>
                        {d.absolute >= 0 ? "+" : ""}
                        {number(d.absolute)} mensagens ·{" "}
                        {d.percent === null
                          ? "Sem base"
                          : `${number(d.percent)}%`}
                      </p>
                    </article>
                  );
                })}
              </div>
            </Panel>
          )}
        </>
      )}
    </>
  );
}
export function Rankings() {
  const { analysis: a } = useChat(),
    [proportional, setProportional] = useState(false),
    [selected, setSelected] = useState("king");
  if (!a) return null;
  const awards = buildAwards(a.people, proportional),
    award = awards.find((aw) => aw.id === selected) || awards[0];
  return (
    <>
      <PageTitle
        title="Todo grupo tem suas lendas"
        subtitle="Troféus com personalidade. Critérios que você pode conferir."
      />
      <div className="section-controls">
        <label className="checkbox">
          <input
            type="checkbox"
            checked={proportional}
            onChange={(e) => setProportional(e.target.checked)}
          />{" "}
          Proporcional a 100 mensagens (mínimo de 20 mensagens)
        </label>
      </div>
      <div className="rankings-layout">
        <div className="award-grid">
          {awards.map((aw) => (
            <button
              key={aw.id}
              className={`award-card ${selected === aw.id ? "selected" : ""}`}
              onClick={() => setSelected(aw.id)}
            >
              <span>{aw.icon}</span>
              <h3>{aw.name}</h3>
              <p>
                {aw.ranking
                  .filter((r) => r.rank === 1)
                  .map((r) => r.name)
                  .join(" e ") || "Sem dados suficientes"}
              </p>
              <small>
                {aw.ranking.length
                  ? `${number(aw.ranking[0].value)} ${aw.unit}`
                  : "Critério mínimo não atingido"}
              </small>
            </button>
          ))}
        </div>
        <Panel
          title={`${award.icon} ${award.name}`}
          subtitle={award.description}
          className="award-detail"
        >
          <p>{award.phrase}</p>
          <div className="podium">
            {award.ranking
              .filter((r) => r.rank <= 3)
              .map((r) => (
                <div key={r.name} className={`podium-${r.rank}`}>
                  <span>
                    {r.rank === 1 ? "🥇" : r.rank === 2 ? "🥈" : "🥉"}
                  </span>
                  <strong>{r.name}</strong>
                  <small>
                    {number(r.value)} {award.unit}
                  </small>
                  <small>
                    {r.gap
                      ? `${number(r.gap)} de diferença`
                      : "Liderança / empate"}
                  </small>
                </div>
              ))}
          </div>
          <Bars
            data={award.ranking.map((r) => ({
              name: `${r.rank}. ${r.name}`,
              count: r.value,
            }))}
            limit={100}
          />
        </Panel>
      </div>
      <Panel
        title="Quadro geral de troféus"
        subtitle="Primeiros lugares; todos os empatados recebem um troféu."
      >
        <Bars data={a.medals} limit={100} />
      </Panel>
    </>
  );
}
export function Words() {
  const { analysis: a, chat, filters } = useChat(),
    [query, setQuery] = useState(""),
    [open, setOpen] = useState(false);
  const matches = useMemo(
    () =>
      query.trim()
        ? filterMessages(chat?.messages || [], filters).filter(
            (m) =>
              (m.kind === "text" || m.kind === "poll") &&
              normalize(m.text).includes(normalize(query.trim())),
          )
        : [],
    [query, chat, filters],
  );
  const searchStats = useMemo(() => {
    const authors: Record<string, number> = {},
      days: Record<string, number> = {};
    let occurrences = 0;
    const q = normalize(query.trim());
    if (!q) return { authors: [], days: [], occurrences };
    for (const m of matches) {
      const count = normalize(m.text).split(q).length - 1;
      occurrences += count;
      const name = canonicalName(m.author || "Sistema", filters.aliases);
      authors[name] = (authors[name] || 0) + count;
      days[m.day] = (days[m.day] || 0) + count;
    }
    return {
      authors: counts(authors),
      days: counts(days).sort((a, b) => a.name.localeCompare(b.name)),
      occurrences,
    };
  }, [query, matches, filters.aliases]);
  if (!a) return null;
  return (
    <>
      <PageTitle
        title="O vocabulário do grupo"
        subtitle="As palavras, as risadas e os emojis que viraram marca registrada."
      />
      <Panel
        title="O que o grupo anda falando?"
        subtitle="Busca por trecho, sem diferenciar maiúsculas ou acentos."
      >
        <div className="search-row">
          <input
            aria-label="Pesquisar palavra ou expressão"
            placeholder="Busque uma palavra, expressão ou emoji…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            className="button primary"
            disabled={!matches.length}
            onClick={() => setOpen(true)}
          >
            Ver mensagens
          </button>
        </div>
        {query && (
          <>
            <p>
              {number(searchStats.occurrences)} ocorrências em{" "}
              {number(matches.length)} mensagens.
            </p>
            <div className="two-columns">
              <Bars data={searchStats.authors} />
              <ActivityChart data={searchStats.days} />
            </div>
          </>
        )}
      </Panel>
      <Panel
        title="As palavras que mais aparecem"
        subtitle="Clique em uma palavra para investigar. Palavras comuns são removidas conforme o idioma."
      >
        <div className="word-cloud">
          {a.wordCounts.slice(0, 60).map((w, i) => (
            <button
              key={w.name}
              style={{ fontSize: `${Math.max(14, 38 - i * 0.6)}px` }}
              onClick={() => setQuery(w.name)}
              title={`${w.count} ocorrências`}
            >
              {w.name}
            </button>
          ))}
        </div>
      </Panel>
      <div className="two-columns">
        <Panel title="Palavras mais usadas">
          <Bars data={a.wordCounts} onPick={setQuery} />
        </Panel>
        <Panel title="O grupo em emojis">
          <Bars data={a.emojiCounts} onPick={setQuery} />
        </Panel>
        <Panel title="Expressões de duas e três palavras">
          <Bars data={a.phrases} onPick={setQuery} />
        </Panel>
        <Panel title="Uma risada puxa outra">
          <Bars data={a.laughCounts} />
        </Panel>
        <Panel
          title="Palavrões identificados"
          subtitle="Dicionário explícito; sem inferência sobre intenção."
        >
          <Bars data={a.profanityCounts} />
        </Panel>
        <Panel title="Domínios mais compartilhados">
          <Bars data={a.domains} />
        </Panel>
      </div>
      <Panel
        title="Palavras características"
        subtitle="Maior frequência relativa do participante em comparação ao restante do grupo (mínimo de 3 usos)."
      >
        <div className="characteristic-words">
          {a.people.map((p) => {
            const top = Object.entries(p.wordCounts)
              .filter(([, c]) => c >= 3)
              .map(([name, count]) => {
                const overall =
                  a.wordCounts.find((w) => w.name === name)?.count || count;
                return {
                  name,
                  count:
                    count /
                    Math.max(1, p.words) /
                    Math.max(
                      0.00001,
                      (overall - count) / Math.max(1, a.words - p.words),
                    ),
                };
              })
              .sort((x, y) => y.count - x.count)
              .slice(0, 4);
            return (
              <p key={p.name}>
                <strong>{p.name}</strong>
                <span>
                  {top.map((w) => w.name).join(" · ") || "Amostra insuficiente"}
                </span>
              </p>
            );
          })}
        </div>
      </Panel>
      {open && (
        <Messages
          title={`Busca: ${query}`}
          messages={matches}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
export function Interactions() {
  const { analysis: a } = useChat(),
    [type, setType] = useState<"mention" | "proximity">("mention");
  if (!a) return null;
  const edges = a.edges
    .filter((e) => e.type === type)
    .sort((x, y) => y.count - x.count);
  return (
    <>
      <PageTitle
        title="O vai e vem da conversa"
        subtitle="Padrões observáveis, sem adivinhar relações ou intenções."
      />
      <div className="notice">
        Menções explícitas são identificadas por @nome ou @telefone. Proximidade
        temporal considera autores diferentes em mensagens vizinhas com até 5
        minutos de intervalo. Isso não comprova resposta direta, amizade ou
        relacionamento.
      </div>
      <div className="two-columns">
        <Panel
          title="Conexões observáveis"
          subtitle="Até 24 participantes no grafo; todas as duplas aparecem na lista."
          action={
            <select
              aria-label="Tipo de interação"
              value={type}
              onChange={(e) => setType(e.target.value as typeof type)}
            >
              <option value="mention">Menções explícitas</option>
              <option value="proximity">Proximidade temporal</option>
            </select>
          }
        >
          <InteractionGraph
            edges={a.edges}
            names={a.people.map((p) => p.name)}
            type={type}
          />
        </Panel>
        <Panel
          title={
            type === "mention"
              ? "Quem menciona quem"
              : "Mensagens próximas no tempo"
          }
        >
          <Bars
            data={edges.map((e) => ({
              name: `${e.source} → ${e.target}`,
              count: e.count,
            }))}
            limit={30}
          />
        </Panel>
        <Panel
          title="Quem puxa assunto"
          subtitle="Primeira mensagem de cada sessão conforme intervalo configurado."
        >
          <Bars
            data={a.people
              .map((p) => ({ name: p.name, count: p.starters }))
              .sort((x, y) => y.count - x.count)}
          />
        </Panel>
        <Panel
          title="Quem retoma após o silêncio"
          subtitle="Primeira mensagem após pelo menos 6 horas sem mensagens."
        >
          <Bars
            data={a.people
              .map((p) => ({ name: p.name, count: p.resurrections }))
              .sort((x, y) => y.count - x.count)}
          />
        </Panel>
        <Panel title="Mais mencionados explicitamente">
          <Bars
            data={counts(
              a.edges
                .filter((e) => e.type === "mention")
                .reduce<Record<string, number>>((map, e) => {
                  map[e.target] = (map[e.target] || 0) + e.count;
                  return map;
                }, {}),
            )}
          />
        </Panel>
        <Panel
          title="Mudança na participação"
          subtitle="Diferença entre o último e o primeiro mês registrado de cada participante."
        >
          <div className="detail-metrics">
            {a.people.map((p) => {
              const months = Object.entries(p.months).sort((x, y) =>
                x[0].localeCompare(y[0]),
              );
              const delta =
                months.length > 1
                  ? months[months.length - 1][1] - months[0][1]
                  : 0;
              return (
                <div key={p.name}>
                  <span>{p.name}</span>
                  <strong>
                    {delta >= 0 ? "+" : ""}
                    {delta}
                  </strong>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>
    </>
  );
}
export function Media() {
  const { analysis: a } = useChat();
  if (!a) return null;
  const labels: Record<string, string> = {
    image: "Imagens",
    video: "Vídeos",
    audio: "Áudios",
    sticker: "Figurinhas",
    gif: "GIFs",
    document: "Documentos",
    media: "Mídia não identificada",
    poll: "Enquetes",
    deleted: "Mensagens apagadas",
  };
  return (
    <>
      <PageTitle
        title="Muito além do texto"
        subtitle="Mídias e eventos identificáveis no arquivo exportado."
      />
      <div className="notice">
        Arquivos de mídia não são abertos nem reproduzidos. Uma indicação
        genérica de “mídia omitida” não permite deduzir o tipo. Durações de
        áudios e conteúdo de anexos não estão disponíveis.
      </div>
      <div className="stat-grid">
        {Object.entries(labels).map(([key, label]) => (
          <article className="stat-card" key={key}>
            <span>{label}</span>
            <strong>{number(a.kinds[key as keyof typeof a.kinds])}</strong>
          </article>
        ))}
      </div>
      <Panel title="Quem compartilha o quê">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Participante</th>
                {Object.values(labels).map((l) => (
                  <th key={l}>{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {a.people.map((p) => (
                <tr key={p.name}>
                  <th>{p.name}</th>
                  {Object.keys(labels).map((k) => (
                    <td key={k}>
                      {number(p.kinds[k as keyof typeof p.kinds])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
export function Moments() {
  const { analysis: a, chat, filters, edits, setEdits } = useChat(),
    [limit, setLimit] = useState(10),
    [picked, setPicked] = useState<Session | null>(null),
    [showExcluded, setShowExcluded] = useState(false),
    [aiSession, setAiSession] = useState<Session | null>(null);
  if (!a) return null;
  const moments = a.sessions
    .filter((s) => showExcluded || !edits[s.id]?.excluded)
    .sort(
      (x, y) =>
        (edits[x.id]?.order ?? a.sessions.indexOf(x)) -
        (edits[y.id]?.order ?? a.sessions.indexOf(y)),
    )
    .slice(0, limit);
  const update = (id: string, patch: (typeof edits)[string]) =>
    setEdits({ ...edits, [id]: { ...edits[id], ...patch } });
  return (
    <>
      <PageTitle
        title="Tinha que estar no grupo"
        subtitle="Sessões selecionadas por volume, diversidade de participantes e sinais textuais."
      />
      <div className="section-controls">
        <select
          aria-label="Quantidade de momentos"
          value={limit}
          onChange={(e) => setLimit(+e.target.value)}
        >
          <option value="10">Top 10</option>
          <option value="20">Top 20</option>
          <option value="50">Top 50</option>
        </select>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={showExcluded}
            onChange={(e) => setShowExcluded(e.target.checked)}
          />{" "}
          Mostrar excluídos
        </label>
      </div>
      <div className="moment-grid">
        {moments.map((s, i) => {
          const edit = edits[s.id] || {};
          return (
            <article
              className={`panel moment-card ${edit.excluded ? "excluded" : ""}`}
              key={s.id}
            >
              <div className="moment-top">
                <span className="pill">
                  MOMENTO {String(i + 1).padStart(2, "0")}
                </span>
                <button
                  className="icon-button"
                  aria-label={
                    edit.favorite ? "Desfavoritar momento" : "Favoritar momento"
                  }
                  onClick={() => update(s.id, { favorite: !edit.favorite })}
                >
                  {edit.favorite ? "★" : "☆"}
                </button>
              </div>
              <small>
                {date(s.start)} · {number((s.end - s.start) / 60000)} min
              </small>
              <input
                aria-label="Título do momento"
                className="moment-title"
                value={
                  edit.title ??
                  `Uma conversa sobre ${s.words[0]?.name || "muita coisa"}`
                }
                onChange={(e) => update(s.id, { title: e.target.value })}
              />
              <textarea
                aria-label="Descrição do momento"
                placeholder="O que tornou esse momento especial?"
                value={edit.description || ""}
                onChange={(e) => update(s.id, { description: e.target.value })}
              />
              {edit.aiGenerated && (
                <small className="muted">
                  Narrativa sugerida por IA · editável por você
                </small>
              )}
              <button
                className="text-button ai-moment-button"
                disabled={!chat}
                onClick={() => setAiSession(s)}
              >
                <Sparkles size={15} /> Criar narrativa com IA
              </button>
              {!!edit.quotes?.length && (
                <details>
                  <summary>
                    Citações selecionadas ({edit.quotes.length})
                  </summary>
                  {edit.quotes.map((q) => (
                    <blockquote key={q.messageId}>
                      <strong>{q.author}</strong>
                      <p>{q.text}</p>
                    </blockquote>
                  ))}
                </details>
              )}
              <div className="moment-stats">
                <span>
                  <MessageCircle size={14} />
                  {s.count} mensagens
                </span>
                <span>
                  <Users size={14} />
                  {s.participants.length} pessoas
                </span>
                <span>😂 {s.laughs}</span>
              </div>
              <p className="muted">
                {s.words
                  .slice(0, 5)
                  .map((w) => w.name)
                  .join(" · ")}
              </p>
              <details>
                <summary>Por que este momento?</summary>
                <p>
                  Pontuação: {s.score}. Volume × (1 + log₂(participantes + 1)) +
                  2 × risadas + caixa alta + 3 × enquetes. {s.shouting}{" "}
                  mensagens em caixa alta e {s.polls} enquetes.
                </p>
              </details>
              <div className="moment-actions">
                <button
                  className="text-button"
                  disabled={!chat}
                  onClick={() => setPicked(s)}
                >
                  Revisitar conversa <ArrowRight size={14} />
                </button>
                <div>
                  <button
                    className="icon-button"
                    aria-label="Mover momento para cima"
                    disabled={!i}
                    onClick={() => {
                      const prev = moments[i - 1];
                      setEdits({
                        ...edits,
                        [s.id]: { ...edit, order: i - 1 },
                        [prev.id]: { ...edits[prev.id], order: i },
                      });
                    }}
                  >
                    ↑
                  </button>
                  <button
                    className="text-button"
                    onClick={() => update(s.id, { excluded: !edit.excluded })}
                  >
                    {edit.excluded ? "Restaurar" : "Excluir"}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {!moments.length && (
        <p className="empty">Nenhuma sessão selecionada para este período.</p>
      )}
      {aiSession && (
        <AIMoment
          messages={filterMessages(chat?.messages || [], filters)
            .filter(
              (m) =>
                m.timestamp >= aiSession.start && m.timestamp <= aiSession.end,
            )
            .map((m) => ({
              ...m,
              author: m.author
                ? canonicalName(m.author, filters.aliases)
                : null,
            }))}
          onClose={() => setAiSession(null)}
          onApply={(result) => {
            setEdits((current) => ({
              ...current,
              [aiSession.id]: {
                ...current[aiSession.id],
                title: result.title,
                description: result.summary,
                quotes: result.quotes,
                aiGenerated: true,
              },
            }));
            setAiSession(null);
          }}
        />
      )}
      {picked && (
        <Messages
          title={edits[picked.id]?.title || "Momento da conversa"}
          messages={filterMessages(chat?.messages || [], filters).filter(
            (m) => m.timestamp >= picked.start && m.timestamp <= picked.end,
          )}
          onClose={() => setPicked(null)}
        />
      )}
    </>
  );
}
