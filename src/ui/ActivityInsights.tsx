import { useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Analysis } from "../core/types";
import { comparePeriods } from "../core/temporal";
import { number } from "../core/stories";
export default function ActivityInsights({
  analysis: a,
}: {
  analysis: Analysis;
}) {
  const [first, setFirst] = useState({ start: "", end: "" }),
    [second, setSecond] = useState({ start: "", end: "" }),
    [names, setNames] = useState(a.people.slice(0, 4).map((p) => p.name));
  const start = a.daily[0]?.name || "",
    end = a.daily.at(-1)?.name || "";
  const midpoint =
    start && end
      ? new Date(
          Date.parse(start) +
            Math.floor((Date.parse(end) - Date.parse(start)) / 86400000 / 2) *
              86400000,
        )
          .toISOString()
          .slice(0, 10)
      : "";
  const next = midpoint
    ? new Date(Date.parse(midpoint) + 86400000).toISOString().slice(0, 10)
    : "";
  const p1 = { start: first.start || start, end: first.end || midpoint },
    p2 = { start: second.start || next, end: second.end || end },
    valid = p1.start <= p1.end && p2.start <= p2.end,
    comparison = comparePeriods(a.daily, p1, p2);
  const series = a.people.filter((p) => names.includes(p.name)),
    chart = a.monthly.map((m) => ({
      month: m.name,
      ...Object.fromEntries(series.map((p) => [p.name, p.months[m.name] || 0])),
    }));
  return (
    <>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Comparação entre períodos</h2>
            <p>
              Escolha dois intervalos dentro do recorte atual. Compare totais e
              médias por dia.
            </p>
          </div>
        </div>
        <div className="period-comparison">
          {[
            { label: "Período A", period: p1, set: setFirst },
            { label: "Período B", period: p2, set: setSecond },
          ].map(({ label, period, set }) => (
            <fieldset key={label}>
              <legend>{label}</legend>
              <label>
                De
                <input
                  aria-label={`${label} início`}
                  type="date"
                  value={period.start}
                  onChange={(e) => set({ ...period, start: e.target.value })}
                />
              </label>
              <label>
                Até
                <input
                  aria-label={`${label} fim`}
                  type="date"
                  value={period.end}
                  onChange={(e) => set({ ...period, end: e.target.value })}
                />
              </label>
            </fieldset>
          ))}
        </div>
        {valid ? (
          <div className="detail-metrics">
            <div>
              <span>Mensagens · período A</span>
              <strong>{number(comparison.first)}</strong>
            </div>
            <div>
              <span>Mensagens · período B</span>
              <strong>{number(comparison.second)}</strong>
            </div>
            <div>
              <span>Diferença absoluta (B − A)</span>
              <strong>{number(comparison.difference)}</strong>
            </div>
            <div>
              <span>Variação</span>
              <strong>
                {comparison.percent === null
                  ? "Sem base de comparação"
                  : `${number(comparison.percent)}%`}
              </strong>
            </div>
            <div>
              <span>Média diária · A</span>
              <strong>{number(comparison.averageFirst)}</strong>
            </div>
            <div>
              <span>Média diária · B</span>
              <strong>{number(comparison.averageSecond)}</strong>
            </div>
          </div>
        ) : (
          <p className="warning">
            A data inicial de cada período deve ser anterior ou igual à final.
          </p>
        )}
      </section>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Cada voz ao longo do tempo</h2>
            <p>
              Compare a evolução mensal. Meses sem registro de um participante
              contam como zero.
            </p>
          </div>
        </div>
        <div className="participant-checks">
          {a.people.map((p) => (
            <label className="checkbox" key={p.name}>
              <input
                type="checkbox"
                checked={names.includes(p.name)}
                onChange={() =>
                  setNames(
                    names.includes(p.name)
                      ? names.filter((n) => n !== p.name)
                      : [...names, p.name],
                  )
                }
              />
              {p.name}
            </label>
          ))}
        </div>
        {series.length ? (
          <div
            className="chart evolution-chart"
            role="img"
            aria-label="Evolução mensal dos participantes"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chart}
                margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
              >
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 5" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 10, fill: "var(--muted)" }}
                />
                <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface)",
                    color: "var(--text)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {series.map((p, i) => (
                  <Line
                    key={p.name}
                    dataKey={p.name}
                    stroke={
                      [
                        "#6c9656",
                        "#a78bca",
                        "#cf9a50",
                        "#6798b6",
                        "#bf778c",
                        "#969041",
                      ][i % 6]
                    }
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="empty">Selecione pelo menos um participante.</p>
        )}
      </section>
    </>
  );
}
