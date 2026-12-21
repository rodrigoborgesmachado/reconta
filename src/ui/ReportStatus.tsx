import { useState } from "react";
import { Check, Copy, ExternalLink, Save } from "lucide-react";
import { Link } from "react-router-dom";
import { useChat } from "../state";
import { reportLink } from "../services/reports";
export default function ReportStatus() {
  const {
      serverToken,
      remoteStatus,
      remoteError,
      saveRemote,
      demo,
      analysis,
      chat,
      setError,
    } = useChat(),
    [copied, setCopied] = useState(false);
  if (demo || !analysis) return null;
  return (
    <section
      className={`report-status ${remoteStatus === "error" ? "report-save-error" : ""}`}
      aria-label="Salvamento do relatório"
    >
      <div>
        <strong>
          {remoteStatus === "saving"
            ? "Salvando relatório na API…"
            : remoteStatus === "error"
              ? "O relatório ainda não foi salvo"
              : serverToken
                ? "Relatório salvo na SunSaleAPI"
                : "Salvar relatório"}
        </strong>
        <p>
          {remoteError ||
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
        <button
          className="button small"
          disabled={remoteStatus === "saving"}
          onClick={() => saveRemote().catch(() => {})}
        >
          <Save size={14} />
          {remoteStatus === "error"
            ? "Tentar salvar novamente"
            : serverToken
              ? "Salvar alterações"
              : "Salvar na API"}
        </button>
        {!chat && (
          <Link className="text-button" to="/">
            Importar conversa
          </Link>
        )}
      </div>
    </section>
  );
}
