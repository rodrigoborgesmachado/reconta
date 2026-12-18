import { useEffect, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { useChat } from "../state";
export default function SavedReport() {
  const { id } = useParams(),
    [search] = useSearchParams(),
    { restoreReport, serverToken, analysis } = useChat(),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!id) return;
    let active = true;
    setError("");
    restoreReport(id).catch((e) => {
      if (active) setError(e.message);
    });
    return () => {
      active = false;
    };
  }, [id, restoreReport, retry]);
  if (error)
    return (
      <main className="legacy-page">
        <h1>Não foi possível abrir o relatório</h1>
        <p role="alert">{error}</p>
        <button className="button" onClick={() => setRetry(retry + 1)}>
          Tentar novamente
        </button>
        <p>
          <Link to="/">Voltar ao início</Link>
        </p>
      </main>
    );
  if (id === serverToken && analysis)
    return (
      <Navigate
        to={`/app/${search.get("view") === "wrapped" ? "wrapped" : "overview"}?report=${encodeURIComponent(id)}`}
        replace
      />
    );
  return (
    <main className="processing" role="status">
      <span className="spinner" />
      <h2>Recuperando relatório salvo…</h2>
    </main>
  );
}
