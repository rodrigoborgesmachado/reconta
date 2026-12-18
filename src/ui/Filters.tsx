import { CalendarDays, ChevronDown, Settings2, Users, X } from "lucide-react";
import { useState } from "react";
import { useChat } from "../state";
import { canonicalName } from "../core/analysis";
export default function Filters() {
  const { filters, setFilters, chat, name, setName, options } = useChat(),
    [expanded, setExpanded] = useState(false),
    [source, setSource] = useState(""),
    [target, setTarget] = useState("");
  if (!chat)
    return (
      <div className="notice">
        Visualizando um relatório salvo. Os resultados e a retrospectiva estão
        disponíveis; importe o TXT para aplicar novos filtros.
      </div>
    );
  const names = [
    ...new Set(
      chat?.participants.map((n) => canonicalName(n, filters.aliases)),
    ),
  ];
  const preset = (value: string) => {
    const now = new Date(),
      year = now.getFullYear(),
      month = String(now.getMonth() + 1).padStart(2, "0"),
      today = `${year}-${month}-${String(now.getDate()).padStart(2, "0")}`;
    let start = "",
      end = "";
    if (value === "year") {
      start = `${year}-01-01`;
      end = today;
    }
    if (value === "previous") {
      start = `${year - 1}-01-01`;
      end = `${year - 1}-12-31`;
    }
    if (value === "month") {
      start = `${year}-${month}-01`;
      end = today;
    }
    if (value === "30") {
      const d = new Date(now);
      d.setDate(d.getDate() - 29);
      start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      end = today;
    }
    setFilters({ ...filters, start, end });
  };
  return (
    <div className="filter-wrap">
      <div className="filter-bar">
        <span className="filter-label">
          <Settings2 size={15} /> Filtros
        </span>
        <div className="filter-control">
          <CalendarDays size={15} />
          <select
            aria-label="Atalho de período"
            defaultValue="all"
            onChange={(e) => preset(e.target.value)}
          >
            <option value="all">Todo o período</option>
            <option value="year">Este ano</option>
            <option value="previous">Ano anterior</option>
            <option value="month">Este mês</option>
            <option value="30">Últimos 30 dias</option>
            <option value="custom">Personalizado</option>
          </select>
        </div>
        <label className="filter-control">
          <input
            aria-label="Data inicial"
            type="date"
            value={filters.start}
            max={filters.end || undefined}
            onChange={(e) => setFilters({ ...filters, start: e.target.value })}
          />
          <span>→</span>
          <input
            aria-label="Data final"
            type="date"
            value={filters.end}
            min={filters.start || undefined}
            onChange={(e) => setFilters({ ...filters, end: e.target.value })}
          />
        </label>
        <button className="button small" onClick={() => setExpanded(!expanded)}>
          <Users size={15} />
          {filters.participants.length
            ? `${filters.participants.length} selecionados`
            : "Todos os participantes"}
          <ChevronDown size={13} />
        </button>
        <button
          className="icon-button"
          aria-label="Configurar análise"
          onClick={() => setExpanded(!expanded)}
        >
          <Settings2 size={17} />
        </button>
        {(filters.start || filters.end || filters.participants.length > 0) && (
          <button
            className="text-button"
            onClick={() =>
              setFilters({ ...filters, start: "", end: "", participants: [] })
            }
          >
            <X size={14} /> Limpar
          </button>
        )}
      </div>
      {expanded && (
        <div className="filter-details">
          <label>
            Nome do grupo
            <input
              value={name}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Idioma das estatísticas
            <select
              value={filters.language}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  language: e.target.value as typeof filters.language,
                })
              }
            >
              <option value="pt">Português</option>
              <option value="en">English</option>
              <option value="es">Español</option>
            </select>
          </label>
          <label>
            Intervalo entre sessões (min)
            <input
              type="number"
              min="1"
              max="1440"
              value={filters.sessionMinutes}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  sessionMinutes: Math.max(
                    1,
                    Math.min(1440, +e.target.value || 30),
                  ),
                })
              }
            />
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={filters.excludeSystem}
              onChange={(e) =>
                setFilters({ ...filters, excludeSystem: e.target.checked })
              }
            />{" "}
            Excluir eventos de sistema
          </label>
          <div className="participant-checks">
            {names.map((n) => (
              <label className="checkbox" key={n}>
                <input
                  type="checkbox"
                  checked={
                    !filters.participants.length ||
                    filters.participants.includes(n)
                  }
                  onChange={() => {
                    const current = filters.participants.length
                      ? filters.participants
                      : names;
                    const next = current.includes(n)
                      ? current.filter((x) => x !== n)
                      : [...current, n];
                    setFilters({
                      ...filters,
                      participants: next.length ? next : ["__none__"],
                    });
                  }}
                />
                {n}
              </label>
            ))}
          </div>
          <div className="merge-form">
            <select
              aria-label="Nome original"
              value={source}
              onChange={(e) => setSource(e.target.value)}
            >
              <option value="">Unificar participante…</option>
              {chat?.participants.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
            <input
              aria-label="Nome unificado"
              placeholder="Nome unificado"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
            <button
              className="button small"
              disabled={!source || !target.trim() || source === target.trim()}
              onClick={() => {
                setFilters({
                  ...filters,
                  aliases: { ...filters.aliases, [source]: target.trim() },
                  participants: [],
                });
                setSource("");
                setTarget("");
              }}
            >
              Unificar
            </button>
            <button
              className="text-button"
              onClick={() =>
                setFilters({ ...filters, aliases: {}, participants: [] })
              }
            >
              Desfazer unificações
            </button>
          </div>
          <small>
            Fuso de origem: {options.timezone}. Horários preservados conforme
            exportados, sem conversão automática.
          </small>
        </div>
      )}
    </div>
  );
}
