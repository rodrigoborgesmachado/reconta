import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { readLegacyReport } from "../services/legacy";
import { ActivityChart, Bars } from "./Charts";
import { number } from "../core/stories";
import type { Count } from "../core/types";
const rows = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value)
    ? value.filter(
        (r): r is Record<string, unknown> => !!r && typeof r === "object",
      )
    : [];
const amount = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;
export default function Legacy() {
  const { id } = useParams(),
    location = useLocation(),
    [result, setResult] = useState<Record<string, unknown> | null>(null),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError("");
    readLegacyReport(
      id || "",
      location.pathname.endsWith("retrospective") ? 2 : 1,
      controller.signal,
    )
      .then(setResult)
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => controller.abort();
  }, [id, location.pathname, retry]);
  const people = rows(result?.dados ?? result?.pessoas),
    ranking = people
      .map((p) => ({
        name: String(p.nome ?? "Participante"),
        count: amount(p.qtMensagens ?? p.totalMensagens),
      }))
      .sort((a, b) => b.count - a.count),
    total =
      typeof result?.totalMensagens === "number"
        ? result.totalMensagens
        : ranking.reduce((n, p) => n + p.count, 0);
  const top = (key: string): Count[] =>
    rows(result?.[key]).map((r) => ({
      name: String(r.item ?? r.dia ?? `${r.hora}h`),
      count: amount(r.quantidade),
    }));
  return (
    <main className="legacy-page">
      <Link to="/">← WPP Group Data 2.0</Link>
      <h1>Relatório da versão anterior</h1>
      <p>
        Resultado salvo na SunSaleAPI, agora com gráficos e rankings. Para usar
        os filtros e as novas análises, importe novamente o TXT.
      </p>
      {error ? (
        <div className="warning" role="alert">
          <p>{error}</p>
          <button className="button" onClick={() => setRetry(retry + 1)}>
            Tentar novamente
          </button>
        </div>
      ) : result ? (
        <>
          <div className="stat-grid">
            <article className="stat-card">
              <span>Mensagens</span>
              <strong>{number(total)}</strong>
            </article>
            <article className="stat-card">
              <span>Participantes no relatório</span>
              <strong>{people.length}</strong>
            </article>
            <article className="stat-card">
              <span>Dias ativos</span>
              <strong>
                {typeof result.diasAtivos === "number"
                  ? number(result.diasAtivos)
                  : "—"}
              </strong>
            </article>
            <article className="stat-card">
              <span>Mais mensagens</span>
              <strong className="legacy-leader">
                {ranking[0]?.name || String(result.topMensagens ?? "—")}
              </strong>
            </article>
          </div>
          <div className="two-columns">
            <section className="panel">
              <div className="panel-heading">
                <h2>Ranking de mensagens</h2>
              </div>
              <Bars data={ranking} limit={100} />
            </section>
            {rows(result.dados).length > 0 ? (
              <section className="panel">
                <div className="panel-heading">
                  <h2>Mensagens nos últimos 30 dias do relatório original</h2>
                </div>
                <Bars
                  data={people.map((p) => ({
                    name: String(p.nome),
                    count: amount(p.qtUltimos30Dias),
                  }))}
                />
              </section>
            ) : (
              <section className="panel">
                <div className="panel-heading">
                  <h2>Dias mais movimentados</h2>
                </div>
                <Bars data={top("topDias")} />
              </section>
            )}
          </div>
          {rows(result.dados).length > 0 && (
            <div className="two-columns">
              {[
                ["Caracteres digitados", "qtCaracteres"],
                ["Dias úteis", "qtMensagensDuranteSemana"],
                ["Finais de semana", "qtMensagensFds"],
                [
                  "Madrugada · critério da versão anterior",
                  "qtMensagensMadrugada",
                ],
              ].map(([title, key]) => (
                <section className="panel" key={key}>
                  <div className="panel-heading">
                    <h2>{title}</h2>
                  </div>
                  <Bars
                    data={people
                      .map((p) => ({
                        name: String(p.nome),
                        count: amount(p[key]),
                      }))
                      .sort((a, b) => b.count - a.count)}
                  />
                </section>
              ))}
            </div>
          )}
          {rows(result.topHoras).length > 0 && (
            <section className="panel">
              <div className="panel-heading">
                <h2>Horários em destaque</h2>
              </div>
              <ActivityChart data={top("topHoras")} bar />
            </section>
          )}
          <div className="two-columns">
            {["topPalavras", "topEmojis"]
              .filter((k) => rows(result[k]).length > 0)
              .map((k) => (
                <section className="panel" key={k}>
                  <div className="panel-heading">
                    <h2>
                      {k === "topPalavras"
                        ? "Palavras favoritas"
                        : "Emojis favoritos"}
                    </h2>
                  </div>
                  <Bars data={top(k)} />
                </section>
              ))}
          </div>
          <details>
            <summary>Dados originais do relatório</summary>
            <pre>{JSON.stringify(result, null, 2)}</pre>
          </details>
        </>
      ) : (
        <p role="status">Consultando relatório…</p>
      )}
    </main>
  );
}
