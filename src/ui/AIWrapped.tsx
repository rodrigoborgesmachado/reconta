import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Sparkles, X } from "lucide-react";
import { useChat } from "../state";
import { buildRetrospective } from "../core/retrospective";
import { anonymizeReport } from "../core/privacy";
import { wrappedSourceKey } from "../core/wrapped";
import {
  defaultAIConnection,
  requestWrappedCards,
  wrappedFacts,
} from "../services/ai";
import type {
  Analysis,
  Story,
  WrappedCardCopy,
  WrappedCreative,
} from "../core/types";
export default function AIWrapped({
  stories,
  analysis: a,
  year,
  person,
  onClose,
  onApply,
}: {
  stories: Story[];
  analysis: Analysis;
  year: string;
  person: string;
  onClose: () => void;
  onApply: (creative: WrappedCreative) => void;
}) {
  const { filters, storySettings } = useChat(),
    [anonymous, setAnonymous] = useState(true),
    [consent, setConsent] = useState(false),
    [connection, setConnection] = useState(defaultAIConnection),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [result, setResult] = useState<WrappedCardCopy[] | null>(null),
    abort = useRef<AbortController | null>(null);
  const sourceKey = wrappedSourceKey(stories, storySettings.humor);
  const facts = useMemo(() => {
    if (!a) return [];
    const safe = anonymous
      ? buildRetrospective(
          anonymizeReport(a),
          "Meu grupo",
          storySettings.humor,
          {},
          filters,
          year,
          person
            ? a.people.some((p) => p.name === person)
              ? `Participante ${a.people.findIndex((p) => p.name === person) + 1}`
              : "Participante sem mensagens"
            : "",
        )
      : stories;
    return wrappedFacts(safe).filter(
      (s) => !storySettings.hidden.includes(s.id),
    );
  }, [a, anonymous, filters, stories, storySettings, year, person]);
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
        await requestWrappedCards(
          facts,
          storySettings.humor,
          consent,
          connection,
          controller.signal,
        ),
      );
    } catch (e) {
      setError(
        controller.signal.aborted
          ? "Geração cancelada ou tempo limite atingido."
          : e instanceof Error
            ? e.message
            : "Não foi possível criar os cards.",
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
        aria-labelledby="wrapped-ai-title"
      >
        <button
          className="icon-button modal-close"
          aria-label="Fechar criação de cards"
          onClick={onClose}
        >
          <X />
        </button>
        <span className="eyebrow">
          <Sparkles size={16} /> SUA RETROSPECTIVA, COM MAIS PERSONALIDADE
        </span>
        <h2 id="wrapped-ai-title">Deixe a IA dar o tom.</h2>
        <p>
          A IA sugere títulos, comentários, cores e composições para os cards
          selecionados. Os números e participantes continuam vindo das suas
          estatísticas.
        </p>
        {!result ? (
          <>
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
              Ocultar nomes do grupo e dos participantes no envio
            </label>
            <p className="muted">
              Não serão enviadas mensagens, citações ou trechos da conversa. Tom
              escolhido: {storySettings.humor}.
            </p>
            <details className="ai-facts" open>
              <summary>
                Ver estatísticas que serão enviadas ({facts.length} cards)
              </summary>
              <div className="ai-excerpt">
                {facts.map((f) => (
                  <article key={f.id}>
                    <strong>{f.title}</strong>
                    <p>{f.value}</p>
                    <small>{f.detail}</small>
                  </article>
                ))}
              </div>
            </details>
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
                A chave OpenAI permanece no servidor. Os campos de conexão não
                são salvos.
              </small>
            </details>
            <label className="checkbox ai-consent">
              <input
                type="checkbox"
                checked={consent}
                disabled={busy}
                onChange={(e) => setConsent(e.target.checked)}
              />
              Autorizo enviar somente estas estatísticas à SunSaleAPI e ao
              provedor de IA para criar os cards.
            </label>
            <div className="inline">
              <button
                className="button primary"
                disabled={
                  busy ||
                  !consent ||
                  !facts.length ||
                  !connection.projectToken.trim()
                }
                onClick={generate}
              >
                <Sparkles size={16} />
                {busy ? "Criando cards…" : "Gerar cards com IA"}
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
        ) : (
          <>
            <p>
              Revise as sugestões. Ao aplicar, apenas o texto de apresentação e
              o estilo dos cards serão alterados.
            </p>
            <div className="creative-preview-grid">
              {result.map((copy) => (
                <article
                  key={copy.id}
                  className={`creative-preview story-${copy.color} layout-${copy.layout}`}
                >
                  <small>{facts.find((f) => f.id === copy.id)?.title}</small>
                  <h3>{copy.title}</h3>
                  <strong>
                    {stories.find((s) => s.id === copy.id)?.value}
                  </strong>
                  <p>{copy.commentary}</p>
                </article>
              ))}
            </div>
            <div className="inline">
              <button
                className="button primary"
                onClick={() => onApply({ sourceKey, anonymous, cards: result })}
              >
                <Check size={16} />
                Aplicar à retrospectiva
              </button>
              <button
                className="button"
                onClick={() => {
                  setResult(null);
                  setConsent(false);
                }}
              >
                Revisar envio
              </button>
            </div>
            <p className="muted">
              Depois de aplicar, use “Salvar nova versão” para guardar os cards
              no link do relatório.
            </p>
          </>
        )}
        {error && (
          <p role="alert" className="warning">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
