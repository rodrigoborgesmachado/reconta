import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownToLine, Check, Copy, Image, ShieldCheck } from "lucide-react";
import { useChat } from "../state";
import { number } from "../core/stories";
import { buildRetrospective } from "../core/retrospective";
import { useRetrospective } from "./useRetrospective";
import { PageTitle, Panel } from "./Dashboard";
import {
  download,
  exportCard,
  exportStats,
  exportStories,
  shareText,
} from "../services/export";
import type { Analysis } from "../core/types";
import { applyWrappedCreative, wrappedSourceKey } from "../core/wrapped";
import { anonymizeReport } from "../core/privacy";
export default function Export() {
  const { chat, filters, name, edits, setError, storySettings, wrappedAI } =
      useChat(),
    [anonymous, setAnonymous] = useState(true),
    [hideMessages, setHideMessages] = useState(true),
    [ratio, setRatio] = useState<"square" | "story" | "wide">("square"),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(""),
    [excluded, setExcluded] = useState<string[]>([]),
    [type, setType] = useState("summary"),
    card = useRef<HTMLDivElement>(null);
  const scope = useRetrospective(),
    a = scope?.analysis;
  const exportFilters = useMemo(
    () =>
      scope?.year
        ? {
            ...filters,
            start: a?.start || `${scope.year}-01-01`,
            end: a?.end || `${scope.year}-12-31`,
            participants: [],
          }
        : filters,
    [filters, scope?.year, a?.start, a?.end],
  );
  const [safePerson, setSafePerson] = useState("");
  const [safe, setSafe] = useState<Analysis | null>(null);
  useEffect(() => {
    if (!chat) {
      setSafe(a ? (anonymous ? anonymizeReport(a) : a) : null);
      setSafePerson(
        scope?.person
          ? anonymous
            ? a?.people.some((p) => p.name === scope.person)
              ? `Participante ${a.people.findIndex((p) => p.name === scope.person) + 1}`
              : "Participante sem mensagens"
            : scope.person
          : "",
      );
      return;
    }
    setSafe(null);
    const worker = new Worker(
      new URL("../workers/analysis.worker.ts", import.meta.url),
      { type: "module" },
    );
    worker.onmessage = (e) => {
      if (e.data.type === "analysis") {
        setSafe(e.data.result);
        setSafePerson(e.data.viewer || "");
      }
      if (e.data.type === "error") setError(e.data.message);
    };
    worker.onerror = () => setError("Não foi possível preparar a exportação.");
    worker.postMessage({
      id: 1,
      type: "export",
      messages: chat.messages,
      filters: exportFilters,
      viewer:
        scope?.person && !excluded.includes(scope.person) ? scope.person : "",
      anonymous,
      excluded,
    });
    return () => worker.terminate();
  }, [a, chat, exportFilters, anonymous, excluded, setError, scope?.person]);
  const stories = useMemo(
    () =>
      safe
        ? applyWrappedCreative(
            buildRetrospective(
              safe,
              anonymous ? "Meu grupo" : name,
              storySettings.humor,
              anonymous || hideMessages
                ? Object.fromEntries(
                    Object.entries(edits).map(([id, edit]) => [
                      id,
                      {
                        excluded: edit.excluded,
                        order: edit.order,
                        favorite: edit.favorite,
                      },
                    ]),
                  )
                : edits,
              filters,
              scope?.year || "",
              safePerson,
            ),
            excluded.length ||
              (anonymous && !wrappedAI?.anonymous) ||
              (hideMessages && !!wrappedAI?.memories)
              ? null
              : wrappedAI,
            wrappedSourceKey(
              buildRetrospective(
                a!,
                name,
                storySettings.humor,
                edits,
                filters,
                scope?.year || "",
                scope?.person,
              ),
              storySettings.humor,
            ),
            wrappedSourceKey(
              buildRetrospective(
                a!,
                name,
                storySettings.humor,
                edits,
                filters,
                scope?.year || "",
              ),
              storySettings.humor,
            ),
          ).filter(
            (s) =>
              !storySettings.hidden.includes(s.id) &&
              (!hideMessages || !s.id.startsWith("moment-")) &&
              (!(hideMessages || anonymous || storySettings.hideQuotes) ||
                !s.id.startsWith("quote-")),
          )
        : [],
    [
      a,
      safe,
      anonymous,
      hideMessages,
      name,
      edits,
      storySettings,
      wrappedAI,
      filters,
      safePerson,
      scope?.year,
      scope?.person,
      excluded,
    ],
  );
  if (!a || !safe) return <p role="status">Preparando prévia privada…</p>;
  const run = async (action: () => void | Promise<void>, message: string) => {
    setBusy(true);
    setDone("");
    try {
      await action();
      setDone(message);
    } catch {
      setError(
        "Não foi possível exportar. Tente novamente ou escolha outro formato.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageTitle
        title="As histórias boas a gente compartilha"
        subtitle={`Retrospectiva ${scope?.year || "do período salvo"}${scope?.person ? ` · ${scope.person}` : " · visão do grupo"}. Confira as opções antes de baixar.`}
      />
      <div className="export-layout">
        <Panel
          title="Você escolhe o que sai daqui"
          subtitle="As opções de privacidade valem para todos os formatos."
        >
          <label className="checkbox">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous(e.target.checked)}
            />{" "}
            Anonimizar participantes e nome do grupo
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={hideMessages}
              onChange={(e) => setHideMessages(e.target.checked)}
            />{" "}
            Ocultar momentos e textos personalizados
          </label>
          {!!wrappedAI?.memories && (
            <p className="muted">
              Para exportar as lembranças geradas a partir da conversa, desative
              a anonimização e a opção de ocultar momentos/textos. Confira o
              conteúdo antes de compartilhar.
            </p>
          )}
          <details>
            <summary>Remover participantes da exportação</summary>
            {!chat && (
              <p className="muted">
                Reimporte o TXT para recalcular os resultados sem participantes
                específicos. A anonimização continua disponível neste relatório.
              </p>
            )}
            {a.people.map((p) => (
              <label className="checkbox" key={p.name}>
                <input
                  type="checkbox"
                  checked={excluded.includes(p.name)}
                  disabled={!chat}
                  onChange={() =>
                    setExcluded(
                      excluded.includes(p.name)
                        ? excluded.filter((n) => n !== p.name)
                        : [...excluded, p.name],
                    )
                  }
                />
                {p.name}
              </label>
            ))}
          </details>
          <label>
            Proporção do card
            <select
              value={ratio}
              onChange={(e) => setRatio(e.target.value as typeof ratio)}
            >
              <option value="square">1:1 · Publicação</option>
              <option value="story">9:16 · Story</option>
              <option value="wide">16:9 · Apresentação</option>
            </select>
          </label>
          <label>
            Conteúdo do card
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="summary">Resumo geral</option>
              <option value="ranking">Ranking de mensagens</option>
            </select>
          </label>
          <div className="export-actions">
            <button
              className="button primary"
              disabled={busy}
              onClick={() =>
                run(
                  () =>
                    card.current ? exportCard(card.current) : Promise.reject(),
                  "PNG exportado.",
                )
              }
            >
              <Image size={16} /> Baixar card PNG
            </button>
            <button
              className="button"
              disabled={busy}
              onClick={() =>
                run(
                  () => exportStories(stories, "zip", ratio),
                  "Sequência de imagens exportada.",
                )
              }
            >
              <ArrowDownToLine size={16} /> Stories em PNG (ZIP)
            </button>
            <button
              className="button"
              disabled={busy}
              onClick={() =>
                run(
                  () => exportStories(stories, "pdf", ratio),
                  "PDF exportado.",
                )
              }
            >
              <ArrowDownToLine size={16} /> Retrospectiva PDF
            </button>
            <button
              className="button"
              disabled={busy}
              onClick={() => exportStats(safe, "csv", false)}
            >
              Estatísticas CSV
            </button>
            <button
              className="button"
              disabled={busy}
              onClick={() => exportStats(safe, "json", false)}
            >
              Estatísticas JSON
            </button>
            <button
              className="button"
              disabled={busy}
              onClick={() =>
                run(
                  () => navigator.clipboard.writeText(shareText(stories)),
                  "Texto copiado para o WhatsApp.",
                )
              }
            >
              <Copy size={16} /> Copiar para WhatsApp
            </button>
            <button
              className="text-button"
              disabled={busy}
              onClick={() =>
                download(
                  new Blob([shareText(stories)], {
                    type: "text/plain;charset=utf-8",
                  }),
                  "reconta-retrospectiva.txt",
                )
              }
            >
              Baixar retrospectiva em texto
            </button>
          </div>
          {busy && <p role="status">Gerando exportação localmente…</p>}
          {done && (
            <p className="success" role="status">
              <Check size={16} />
              {done}
            </p>
          )}
        </Panel>
        <div>
          <div className="preview-label">
            <ShieldCheck size={15} /> PRÉVIA DA EXPORTAÇÃO
          </div>
          <div ref={card} className={`export-preview ratio-${ratio}`}>
            <span className="eyebrow">RECONTA · WRAPPED</span>
            <span className="export-star">✳</span>
            <h2>{anonymous ? "Meu grupo" : name}</h2>
            <p>
              {safe.start} → {safe.end}
            </p>
            {type === "summary" ? (
              <>
                <strong className="export-total">{number(safe.total)}</strong>
                <p>mensagens. Uma história inteira.</p>
                <div className="export-numbers">
                  <span>
                    <strong>{safe.people.length}</strong> pessoas
                  </span>
                  <span>
                    <strong>{number(safe.words)}</strong> palavras
                  </span>
                  <span>
                    <strong>{safe.activeDays}</strong> dias de papo
                  </span>
                </div>
              </>
            ) : (
              <div className="export-ranking">
                {safe.people.slice(0, 5).map((p, i) => (
                  <p key={p.name}>
                    <span>
                      {i + 1}. {p.name}
                    </span>
                    <strong>{number(p.messages)}</strong>
                  </p>
                ))}
              </div>
            )}
            <small>Suas conversas merecem um replay.</small>
          </div>
          <p className="muted">
            Prévia do card PNG. As demais exportações usam o mesmo recorte e as
            mesmas opções de privacidade.
          </p>
        </div>
      </div>
    </>
  );
}
