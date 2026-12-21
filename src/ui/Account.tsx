import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  Copy,
  ExternalLink,
  KeyRound,
  LogOut,
  Plus,
  Trash2,
} from "lucide-react";
import { AuthForm, useAuth } from "../auth";
import {
  deleteReport,
  listMyReports,
  reportLink,
  ReportError,
  type ReportSummary,
} from "../services/reports";
import { PageShell } from "./Institutional";
const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};
/** Página de login (também é o retorno do link de redefinição de senha). */
export function LoginPage() {
  const { session, signIn } = useAuth(),
    [done, setDone] = useState(false);
  if (session && done) return <Navigate to="/meus-relatorios" replace />;
  return (
    <PageShell>
      <div className="auth-page">
        {session && !done ? (
          <>
            <h1>Você já está conectado</h1>
            <p>
              Entrou como <strong>{session.email}</strong>.
            </p>
            <Link className="button primary" to="/meus-relatorios">
              Ver meus relatórios
            </Link>
          </>
        ) : (
          <AuthForm
            onDone={(value) => {
              signIn(value);
              setDone(true);
            }}
          />
        )}
      </div>
    </PageShell>
  );
}
export function MyReports() {
  const { session, profile, hasKey, openLogin, logout, expire } = useAuth(),
    navigate = useNavigate(),
    [reports, setReports] = useState<ReportSummary[] | null>(null),
    [error, setError] = useState(""),
    [copied, setCopied] = useState("");
  const token = session?.token || "";
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setError("");
    listMyReports(token, controller.signal)
      .then(setReports)
      .catch((e) => {
        if (controller.signal.aborted) return;
        if (e instanceof ReportError && e.status === 401) expire();
        else setError(e.message);
      });
    return () => controller.abort();
  }, [token, expire]);
  if (!session)
    return (
      <PageShell>
        <h1>Meus relatórios</h1>
        <p>Entre na sua conta para ver os relatórios que você salvou.</p>
        <button className="button primary" onClick={() => openLogin()}>
          Entrar
        </button>
      </PageShell>
    );
  const remove = async (report: ReportSummary) => {
    if (
      !window.confirm(
        `Excluir "${report.name}"? O link deixa de abrir para todo mundo que o recebeu.`,
      )
    )
      return;
    try {
      await deleteReport(report.id, token);
      setReports((list) => list?.filter((r) => r.id !== report.id) || null);
    } catch (e) {
      if (e instanceof ReportError && e.status === 401) expire();
      else
        setError(e instanceof Error ? e.message : "Não foi possível excluir.");
    }
  };
  return (
    <PageShell>
      <div className="account-head">
        <div>
          <h1>Meus relatórios</h1>
          <p>
            Conectado como <strong>{session.email}</strong>. Quem recebe o link
            de um relatório lê sem precisar de conta.
          </p>
          <p>
            {hasKey ? (
              <>
                <KeyRound size={14} /> reconta-anual ativa
                {profile?.expiresAt
                  ? ` até ${new Date(profile.expiresAt).toLocaleDateString("pt-BR")}`
                  : ""}
                .
              </>
            ) : profile === undefined ? (
              "Conferindo sua reconta-anual…"
            ) : (
              <>
                Sua conta não tem a reconta-anual ativa.{" "}
                <Link to="/planos">Ativar agora</Link>
              </>
            )}
          </p>
        </div>
        <div className="account-actions">
          <Link className="button primary" to="/">
            <Plus size={16} /> Analisar conversa
          </Link>
          <button
            className="button"
            onClick={() => {
              logout();
              navigate("/");
            }}
          >
            <LogOut size={16} /> Sair
          </button>
        </div>
      </div>
      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}
      {reports === null && !error && <p role="status">Carregando…</p>}
      {reports?.length === 0 && (
        <p className="empty">
          Você ainda não salvou relatórios. Importe uma conversa para começar.
        </p>
      )}
      {!!reports?.length && (
        <ul className="report-list">
          {reports.map((report) => (
            <li key={report.id}>
              <div>
                <Link to={`/relatorio/${encodeURIComponent(report.id)}/v2`}>
                  <strong>{report.name}</strong>
                </Link>
                <small>
                  Criado em {formatDate(report.created)} · atualizado em{" "}
                  {formatDate(report.updated)}
                </small>
              </div>
              <div className="report-list-actions">
                <button
                  className="button small"
                  onClick={() =>
                    navigator.clipboard
                      .writeText(reportLink(report.id))
                      .then(() => setCopied(report.id))
                      .catch(() => setError("Não foi possível copiar o link."))
                  }
                >
                  <Copy size={14} />
                  {copied === report.id ? "Link copiado" : "Copiar link"}
                </button>
                <Link
                  className="button small"
                  to={`/relatorio/${encodeURIComponent(report.id)}/v2`}
                >
                  <ExternalLink size={14} /> Abrir
                </Link>
                <button
                  className="icon-button"
                  aria-label={`Excluir ${report.name}`}
                  onClick={() => void remove(report)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
