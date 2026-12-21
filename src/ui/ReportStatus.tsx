import { useState } from "react";
import { Check, Copy, ExternalLink, LogIn, Save } from "lucide-react";
import { Link } from "react-router-dom";
import { useChat } from "../state";
import { useAuth } from "../auth";
import { reportLink } from "../services/reports";
export default function ReportStatus() {
  const {
      serverToken,
      remoteStatus,
      remoteError,
      saveRemote,
      canEdit,
      demo,
      analysis,
      chat,
      setError,
    } = useChat(),
    { session, openLogin } = useAuth(),
    [copied, setCopied] = useState(false);
  if (demo || !analysis) return null;
  // Quem abriu o link de outra pessoa só lê: sem salvar, sem login.
  const reader = !!serverToken && !chat && !canEdit;
  const needsLogin = !session && !reader;
  return (
    <section
      className={`report-status ${remoteStatus === "error" ? "report-save-error" : ""}`}
      aria-label="Salvamento do relatório"
    >
      <div>
        <strong>
          {reader
            ? "Relatório compartilhado"
            : needsLogin
              ? "Entre para salvar e compartilhar"
              : remoteStatus === "saving"
                ? "Salvando relatório…"
                : remoteStatus === "error"
                  ? "O relatório ainda não foi salvo"
                  : serverToken
                    ? "Relatório salvo na sua conta"
                    : "Salvar relatório"}
        </strong>
        <p>
          {reader
            ? "Você está vendo os resultados que alguém compartilhou com você. Para analisar uma conversa sua, importe o TXT."
            : needsLogin
              ? "A análise acontece neste dispositivo. Para gerar o link do relatório e guardá-lo em Meus relatórios, entre ou crie sua conta. Quem receber o link não precisa de conta."
              : remoteError ||
                (!chat
                  ? "Este link contém os resultados salvos. Importe o TXT para refazer filtros e consultar mensagens originais."
                  : "O relatório é salvo automaticamente após a importação e quando a retrospectiva é gerada. Depois de mudar filtros ou momentos, salve as alterações no mesmo link.")}
        </p>
      </div>
      <div className="report-actions">
        {serverToken && (
          <>
            <button
              className="button small"
              onClick={() =>
                navigator.clipboard
                  .writeText(reportLink(serverToken))
                  .then(() => setCopied(true))
                  .catch(() => setError("Não foi possível copiar o link."))
              }
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}{" "}
              {copied ? "Link copiado" : "Copiar link do relatório"}
            </button>
            <a
              className="button small"
              href={reportLink(serverToken, true)}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={14} /> Link da retrospectiva
            </a>
          </>
        )}
        {needsLogin ? (
          <button
            className="button small primary"
            onClick={() =>
              openLogin(
                "Entre ou crie sua conta para salvar o relatório e gerar o link de compartilhamento.",
              )
            }
          >
            <LogIn size={14} /> Entrar para salvar
          </button>
        ) : (
          !reader && (
            <button
              className="button small"
              disabled={remoteStatus === "saving"}
              onClick={() => saveRemote().catch(() => {})}
            >
              <Save size={14} />
              {remoteStatus === "error"
                ? "Tentar salvar novamente"
                : serverToken && canEdit
                  ? "Salvar alterações"
                  : "Salvar relatório"}
            </button>
          )
        )}
        {!chat && (
          <Link className="text-button" to="/">
            Importar conversa
          </Link>
        )}
      </div>
    </section>
  );
}
