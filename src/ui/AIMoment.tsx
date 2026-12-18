import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Sparkles, X } from "lucide-react";
import type { Message } from "../core/types";
import {
  defaultAIConnection,
  requestNarrative,
  selectAIExcerpt,
  type MomentNarrative,
} from "../services/ai";
export default function AIMoment({
  messages,
  onClose,
  onApply,
}: {
  messages: Message[];
  onClose: () => void;
  onApply: (result: MomentNarrative) => void;
}) {
  const [anonymous, setAnonymous] = useState(true),
    [excluded, setExcluded] = useState<number[]>([]),
    [consent, setConsent] = useState(false),
    [humor, setHumor] = useState("Descontraído"),
    [connection, setConnection] = useState(defaultAIConnection),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [result, setResult] = useState<MomentNarrative | null>(null);
  const abort = useRef<AbortController | null>(null),
    excerpt = useMemo(
      () => selectAIExcerpt(messages, anonymous),
      [messages, anonymous],
    ),
    selected = excerpt.filter((m) => !excluded.includes(m.id));
  useEffect(() => () => abort.current?.abort(), []);
  const generate = async () => {
    setBusy(true);
    setError("");
    setResult(null);
    const controller = new AbortController();
    abort.current = controller;
    const timeout = setTimeout(() => controller.abort(), 110000);
    try {
      setResult(
        await requestNarrative(
          { messages: selected, humor },
          consent,
          connection,
          controller.signal,
        ),
      );
    } catch (e) {
      setError(
        controller.signal.aborted
          ? "Solicitação cancelada ou tempo limite atingido."
          : e instanceof Error
            ? e.message
            : "Não foi possível gerar a narrativa.",
      );
    } finally {
      clearTimeout(timeout);
      setBusy(false);
    }
  };
  return (
    <div className="modal-backdrop">
      <section
        className="modal ai-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-title"
      >
        <button
          className="icon-button modal-close"
          aria-label="Fechar IA"
          onClick={onClose}
        >
          <X />
        </button>
        <span className="eyebrow">
          <Sparkles size={16} /> UMA NOVA FORMA DE RELEMBRAR
        </span>
        <h2 id="ai-title">Dê um título a essa história.</h2>
        <p>
          Revise o trecho abaixo. Somente as mensagens selecionadas serão
          enviadas à SunSaleAPI e ao provedor de IA ao clicar em gerar. A
          análise local continua funcionando sem IA.
        </p>
        {!result && (
          <>
            <div className="ai-options">
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={anonymous}
                  disabled={busy}
                  onChange={(e) => {
                    setAnonymous(e.target.checked);
                    setConsent(false);
                  }}
                />
                Trocar nomes dos autores por Participante 1, 2…
              </label>
              <label>
                Tom da narrativa
                <select
                  disabled={busy}
                  value={humor}
                  onChange={(e) => setHumor(e.target.value)}
                >
                  <option>Neutro</option>
                  <option>Descontraído</option>
                  <option>Zoação</option>
                </select>
              </label>
            </div>
            <p className="muted">
              A troca de autores não remove nomes ou informações pessoais
              escritos dentro das mensagens. Desmarque o que não deseja enviar.
            </p>
            <div className="ai-excerpt">
              {excerpt.map((m) => (
                <label key={m.id} className="ai-message">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={!excluded.includes(m.id)}
                    onChange={() => {
                      setExcluded(
                        excluded.includes(m.id)
                          ? excluded.filter((id) => id !== m.id)
                          : [...excluded, m.id],
                      );
                      setConsent(false);
                    }}
                  />
                  <span>
                    <strong>{m.author}</strong>
                    <span>{m.text}</span>
                  </span>
                </label>
              ))}
            </div>
            <p>
              {selected.length} mensagens selecionadas de {messages.length}{" "}
              registros da sessão. Limite da amostra: 120 mensagens / 32 mil
              caracteres; mensagens acima de 4 mil caracteres são omitidas.
            </p>
            <details className="ai-connection" open={!connection.projectToken}>
              <summary>Conexão com o projeto</summary>
              <label>
                Endereço da API
                <input
                  value={connection.baseUrl}
                  disabled={busy}
                  onChange={(e) => {
                    setConnection({ ...connection, baseUrl: e.target.value });
                    setConsent(false);
                  }}
                />
              </label>
              <label>
                Token do projeto
                <input
                  type="password"
                  autoComplete="off"
                  value={connection.projectToken}
                  disabled={busy}
                  onChange={(e) =>
                    setConnection({
                      ...connection,
                      projectToken: e.target.value,
                    })
                  }
                />
              </label>
              <small>
                Use o token gerado no cadastro de Projetos para a origem deste
                site. A chave OpenAI permanece no servidor. Estes campos não são
                salvos.
              </small>
            </details>
            <label className="checkbox ai-consent">
              <input
                type="checkbox"
                checked={consent}
                disabled={busy}
                onChange={(e) => setConsent(e.target.checked)}
              />
              Autorizo enviar somente este trecho à SunSaleAPI e ao provedor de
              IA para gerar a narrativa.
            </label>
            <div className="inline">
              <button
                className="button primary"
                disabled={
                  busy ||
                  !consent ||
                  selected.length < 2 ||
                  !connection.projectToken.trim()
                }
                onClick={generate}
              >
                <Sparkles size={16} />
                {busy ? "Gerando narrativa…" : "Gerar narrativa com IA"}
              </button>
              {busy && (
                <button
                  className="text-button"
                  onClick={() => abort.current?.abort()}
                >
                  Cancelar solicitação
                </button>
              )}
            </div>
          </>
        )}
        {error && (
          <p role="alert" className="warning">
            {error}
          </p>
        )}
        {result && (
          <div className="ai-result">
            <span className="pill">
              SUGESTÃO DA IA · REVISE ANTES DE APLICAR
            </span>
            <h3>{result.title}</h3>
            <p>{result.summary}</p>
            {result.quotes.map((q) => (
              <blockquote key={q.messageId}>
                <strong>{q.author}</strong>
                <p>{q.text}</p>
              </blockquote>
            ))}
            <div className="inline">
              <button
                className="button primary"
                onClick={() => onApply(result)}
              >
                <Check size={16} />
                Aplicar ao momento
              </button>
              <button
                className="button"
                onClick={() => {
                  setResult(null);
                  setConsent(false);
                }}
              >
                Revisar trecho
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
