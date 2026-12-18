import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Count, Edge } from "../core/types";
import { number } from "../core/stories";
export function ActivityChart({
  data,
  bar = false,
  onPick,
}: {
  data: Count[];
  bar?: boolean;
  onPick?: (name: string) => void;
}) {
  const Chart = bar ? BarChart : AreaChart;
  return (
    <div
      className="chart"
      role="img"
      aria-label="Gráfico de mensagens por período"
    >
      <ResponsiveContainer width="100%" height="100%">
        <Chart
          data={data}
          margin={{ top: 15, right: 10, left: -15, bottom: 0 }}
          onClick={(state) => {
            const name = state?.activeLabel;
            if (name && onPick) onPick(String(name));
          }}
        >
          <defs>
            <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#679d53" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#679d53" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            stroke="var(--border)"
            vertical={false}
            strokeDasharray="3 5"
          />
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            minTickGap={35}
            tick={{ fill: "var(--muted)", fontSize: 11 }}
            tickFormatter={(v) =>
              /^\d{4}-\d{2}$/.test(v)
                ? new Date(v + "-02").toLocaleDateString("pt-BR", {
                    month: "short",
                    timeZone: "UTC",
                  })
                : v
            }
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted)", fontSize: 11 }}
          />
          <Tooltip
            contentStyle={{
              border: "1px solid var(--border)",
              borderRadius: 12,
              background: "var(--surface)",
              color: "var(--text)",
            }}
            formatter={(value) => [number(Number(value) || 0), "Mensagens"]}
          />
          {bar ? (
            <Bar
              dataKey="count"
              fill="#8cba73"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          ) : (
            <Area
              type="monotone"
              isAnimationActive={false}
              dataKey="count"
              stroke="#6b9f57"
              strokeWidth={2.5}
              fill="url(#activityFill)"
            />
          )}
        </Chart>
      </ResponsiveContainer>
    </div>
  );
}
export function Bars({
  data,
  limit = 10,
  onPick,
}: {
  data: Count[];
  limit?: number;
  onPick?: (name: string) => void;
}) {
  const max = Math.max(1, ...data.slice(0, limit).map((d) => d.count));
  return (
    <div className="bars">
      {data.slice(0, limit).map((d, i) => (
        <button
          className="bar-row"
          key={d.name}
          onClick={() => onPick?.(d.name)}
          disabled={!onPick}
        >
          <span className="bar-label">
            <i>{String(i + 1).padStart(2, "0")}</i>
            {d.name}
          </span>
          <span className="bar-track">
            <span style={{ width: `${(d.count / max) * 100}%` }} />
          </span>
          <strong>{number(d.count)}</strong>
        </button>
      ))}
      {!data.length && <p className="empty">Nenhum registro neste período.</p>}
    </div>
  );
}
export function Calendar({
  data,
  onPick,
}: {
  data: Count[];
  onPick: (day: string) => void;
}) {
  const end = data[data.length - 1]?.name;
  if (!end) return <p className="empty">Sem atividade para exibir.</p>;
  const map = new Map(data.map((d) => [d.name, d.count])),
    max = Math.max(1, ...data.map((d) => d.count));
  const last = Date.parse(end),
    start = last - 363 * 86400000;
  return (
    <>
      <div
        className="calendar"
        aria-label="Calendário de atividade, últimos 364 dias do período"
      >
        {Array.from({ length: 364 }, (_, i) => {
          const day = new Date(start + i * 86400000).toISOString().slice(0, 10),
            count = map.get(day) || 0;
          return (
            <button
              key={day}
              aria-label={`${day}: ${count} mensagens`}
              title={`${day}: ${count} mensagens`}
              onClick={() => onPick(day)}
              style={{
                background: count
                  ? `color-mix(in srgb, var(--green) ${25 + (count / max) * 75}%, var(--surface))`
                  : "var(--subtle)",
              }}
            />
          );
        })}
      </div>
      <div className="calendar-legend">
        <span>Últimos 364 dias do período · clique para explorar</span>
        <span>
          Menos <i /> <i /> <i /> Mais
        </span>
      </div>
    </>
  );
}
export function Heatmap({ data }: { data: number[][] }) {
  const max = Math.max(1, ...data.flat());
  return (
    <div
      className="heatmap"
      role="img"
      aria-label="Mapa de atividade por dia da semana e horário"
    >
      {[1, 2, 3, 4, 5, 6, 0].map((day) => (
        <div key={day}>
          <span>{["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][day]}</span>
          {data[day].map((n, h) => (
            <span
              className="heat-cell"
              key={h}
              title={`${h}h: ${n} mensagens`}
              style={{
                background: n
                  ? `color-mix(in srgb, var(--green) ${20 + (n / max) * 80}%, var(--surface))`
                  : "var(--subtle)",
              }}
            />
          ))}
        </div>
      ))}
      <div className="heat-hours">
        <span />
        {Array.from({ length: 24 }, (_, h) => (
          <small key={h}>{h % 4 === 0 ? `${h}h` : ""}</small>
        ))}
      </div>
    </div>
  );
}
export function InteractionGraph({
  edges,
  names,
  type,
}: {
  edges: Edge[];
  names: string[];
  type: Edge["type"];
}) {
  const visible = names.slice(0, 24);
  const coords = new Map(
    visible.map((n, i) => [
      n,
      {
        x: 250 + Math.cos((i / visible.length) * Math.PI * 2) * 175,
        y: 220 + Math.sin((i / visible.length) * Math.PI * 2) * 170,
      },
    ]),
  );
  const rows = edges.filter(
    (e) => e.type === type && coords.has(e.source) && coords.has(e.target),
  );
  const max = Math.max(1, ...rows.map((e) => e.count));
  return (
    <svg
      className="network"
      viewBox="0 0 500 440"
      role="img"
      aria-label={
        type === "mention"
          ? "Grafo de menções explícitas"
          : "Grafo de proximidade temporal"
      }
    >
      {rows.map((e, i) => (
        <line
          key={i}
          x1={coords.get(e.source)!.x}
          y1={coords.get(e.source)!.y}
          x2={coords.get(e.target)!.x}
          y2={coords.get(e.target)!.y}
          stroke="var(--green)"
          strokeOpacity={0.2 + (e.count / max) * 0.5}
          strokeWidth={1 + (e.count / max) * 8}
        >
          <title>
            {e.source} → {e.target}: {e.count}
          </title>
        </line>
      ))}
      {visible.map((name, i) => {
        const c = coords.get(name)!;
        return (
          <g key={name} tabIndex={0}>
            <title>{name}</title>
            <circle
              cx={c.x}
              cy={c.y}
              r="22"
              fill={["#d5e9bc", "#e6daf5", "#f5dcc4"][i % 3]}
            />
            <text
              x={c.x}
              y={c.y + 5}
              textAnchor="middle"
              fill="#253522"
              fontSize="12"
              fontWeight="700"
            >
              {name
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")}
            </text>
            <text
              x={c.x}
              y={c.y + 40}
              textAnchor="middle"
              fill="var(--text)"
              fontSize="11"
            >
              {name.split(" ")[0]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
