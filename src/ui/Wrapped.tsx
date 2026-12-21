import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ChevronLeft,
  ChevronRight,
  Expand,
  Pause,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import { useChat } from "../state";
import { useAuth } from "../auth";
import { defaultAIConnection } from "../services/ai";
import { buildRetrospective } from "../core/retrospective";
import { useRetrospective } from "./useRetrospective";
import { exportCard } from "../services/export";
import { PageTitle, Panel } from "./Dashboard";
import AnimatedValue from "./AnimatedValue";
import { recallWindows, restoreRecapNames } from "../core/recall";
import { requestConversationRecap } from "../services/recap";
import type { Story, WrappedCreative } from "../core/types";
import { applyWrappedCreative, wrappedSourceKey } from "../core/wrapped";
export default function Wrapped() {
  const {
      demo,
      chat,
      wrappedPerson,
      setWrappedPerson,
      name,
      edits,
      setError,
      storySettings,
      setStorySettings,
      filters,
      wrappedAI,
      setWrappedAI,
    } = useChat(),
    { session, openLogin } = useAuth(),
    [active, setActive] = useState(false),
    [sourceStory, setSourceStory] = useState<Story | null>(null),
    [index, setIndex] = useState(0),
    [exporting, setExporting] = useState(false),
    [auto, setAuto] = useState(false),
    [elapsed, setElapsed] = useState(0),
    [generating, setGenerating] = useState(false),
    [generationError, setGenerationError] = useState(""),
    operation = useRef<AbortController | null>(null),
    creativeCache = useRef(new Map<string, WrappedCreative>()),
    card = useRef<HTMLDivElement>(null),
    content = useRef<HTMLDivElement>(null);
  const scope = useRetrospective(),
    a = scope?.analysis;
  const { humor, hidden, hideQuotes } = storySettings;
  const setHumor = (humor: string) =>
    setStorySettings((s) => ({ ...s, humor }));
  const setHidden = (hidden: string[]) =>
    setStorySettings((s) => ({ ...s, hidden }));
  const setHideQuotes = (hideQuotes: boolean) =>
    setStorySettings((s) => ({ ...s, hideQuotes }));
  const all = useMemo(
      () =>
        a
          ? buildRetrospective(
              a,
              name,
              humor,
              edits,
              filters,
              scope?.year || "",
              scope?.person,
            )
          : [],
      [a, name, humor, edits, filters, scope?.year, scope?.person],
    ),
    sourceKey = wrappedSourceKey(all, humor),
    contextKey = wrappedSourceKey(
      a
        ? buildRetrospective(a, name, humor, edits, filters, scope?.year || "")
        : [],
      humor,
    ),
    hasCreative =
      !!wrappedAI &&
      (wrappedAI.sourceKey === sourceKey ||
        (!!wrappedAI.memories && wrappedAI.contextKey === contextKey)),
    directed = applyWrappedCreative(all, wrappedAI, sourceKey, contextKey),
    stories = directed.filter(
      (s) =>
        !hidden.includes(s.id) && (!hideQuotes || !s.id.startsWith("quote-")),
    ),
    current = stories[Math.min(index, stories.length - 1)];
  const generationKey = JSON.stringify([sourceKey, hidden, hideQuotes]);
  useEffect(() => {
    operation.current?.abort();
    setGenerating(false);
    setGenerationError("");
    return () => operation.current?.abort();
  }, [generationKey]);
  const openStories = () => {
    setIndex(0);
    setActive(true);
    setAuto(false);
  };
  const start = async () => {
    setGenerationError("");
    if (demo || hasCreative) {
      openStories();
      return;
    }
    const cached = creativeCache.current.get(contextKey);
    if (cached) {
      setWrappedAI(cached);
      openStories();
      return;
    }
    if (chat && !session) {
      openLogin(
        "Entre ou crie sua conta para gerar a retrospectiva com lembranças da conversa.",
      );
      return;
    }
    operation.current?.abort();
    const controller = new AbortController();
    operation.current = controller;
    setGenerating(true);
    const timeout = setTimeout(() => controller.abort("timeout"), 200000);
    try {
      if (!chat || !scope?.year)
        throw new Error(
          "Para relembrar episódios da conversa, importe o TXT do ano escolhido. Este relatório guarda apenas estatísticas ou lembranças já geradas.",
        );
      const windows = recallWindows(
        chat.messages,
        a!,
        scope.year,
        filters,
        scope.person,
      );
      if (!windows.length)
        throw new Error(
          "Há pouco contexto neste arquivo para montar lembranças. Você ainda pode ver as estatísticas.",
        );
      const viewer =
        scope.person && a!.people.some((p) => p.name === scope.person)
          ? `Participante ${a!.people.findIndex((p) => p.name === scope.person) + 1}`
          : "";
      const recap = restoreRecapNames(
        await requestConversationRecap(
          windows,
          scope.year,
          humor,
          viewer,
          controller.signal,
          { ...defaultAIConnection, authToken: session?.token },
        ),
        a!,
      );
      if (controller.signal.aborted || operation.current !== controller) return;
      const creative: WrappedCreative = {
        sourceKey,
        contextKey,
        anonymous: false,
        cards: [
          {
            id: "cover",
            title: recap.openingTitle,
            commentary: recap.openingText,
            color: "lime",
            layout: "poster",
          },
          {
            id: "end",
            title: recap.closingTitle,
            commentary: recap.closingText,
            color: "pink",
            layout: "minimal",
          },
        ],
        memories: recap.memories,
      };
      if (creativeCache.current.size >= 8)
        creativeCache.current.delete(
          creativeCache.current.keys().next().value!,
        );
      creativeCache.current.set(contextKey, creative);
      setWrappedAI(creative);
      openStories();
    } catch (e) {
      if (
        operation.current === controller &&
        (!controller.signal.aborted || controller.signal.reason === "timeout")
      )
        setGenerationError(
          controller.signal.aborted
            ? "A preparação demorou demais. Tente novamente."
            : e instanceof Error
              ? e.message
              : "Não foi possível preparar sua retrospectiva.",
        );
    } finally {
      clearTimeout(timeout);
      if (operation.current === controller) setGenerating(false);
    }
  };
  useLayoutEffect(() => {
    const outer = card.current,
      inner = content.current;
    if (!active || !outer || !inner) return;
    const fit = () => {
      const style = getComputedStyle(outer);
      const width =
          outer.clientWidth -
          parseFloat(style.paddingLeft) -
          parseFloat(style.paddingRight),
        height =
          outer.clientHeight -
          parseFloat(style.paddingTop) -
          parseFloat(style.paddingBottom);
      const scale = Math.min(
        1,
        width / Math.max(1, inner.scrollWidth),
        height / Math.max(1, inner.scrollHeight),
      );
      inner.style.transform = `scale(${scale})`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(outer);
    observer.observe(inner);
    document.fonts.ready.then(fit);
    return () => observer.disconnect();
  }, [active, current?.id]);
  useEffect(() => {
    setElapsed(0);
    if (!active || !auto) return;
    const started = Date.now();
    const interval = setInterval(() => {
      const progress = Math.min(1, (Date.now() - started) / 8000);
      setElapsed(progress);
      if (progress >= 1) {
        if (index < stories.length - 1) setIndex((i) => i + 1);
        else setAuto(false);
      }
    }, 80);
    return () => clearInterval(interval);
  }, [active, auto, index, stories.length]);
  useEffect(() => {
    if (!active) return;
    const key = (e: KeyboardEvent) => {
      if (sourceStory) {
        if (e.key === "Escape") setSourceStory(null);
        return;
      }
      if (e.key === "ArrowRight")
        setIndex((i) => Math.min(stories.length - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
      if (e.key === "Escape") setActive(false);
      if (e.code === "Space") {
        e.preventDefault();
        setAuto((v) => !v);
      }
    };
    window.addEventListener("keydown", key);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = previous;
    };
  }, [active, stories.length, sourceStory]);
  if (!a) return null;
  return (
    <>
      <PageTitle
        title="A sua conversa merece um replay"
        subtitle="Escolha o ano e seu nome para combinar a história do grupo com a sua."
      />
      <div className="wrapped-setup">
        <div className="wrapped-intro">
          <span className="eyebrow">
            <Sparkles size={16} /> RECONTA · RETROSPECTIVA
          </span>
          <h2>
            Foi só uma conversa.
            <br />
            Virou uma história.
          </h2>
          <p>
            {name}
            {scope?.year ? ` · ${scope.year}` : ""} · {a.start} → {a.end}
          </p>
          <div className="wrapped-identity">
            <label>
              Ano da retrospectiva
              <select
                value={scope?.year || ""}
                disabled={!scope?.years.length}
                onChange={(e) => {
                  setStorySettings((s) => ({ ...s, year: e.target.value }));
                  setIndex(0);
                }}
              >
                {!scope?.years.length && (
                  <option value="">Período completo salvo</option>
                )}
                {scope?.years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Quem é você no grupo?
              <select
                value={wrappedPerson}
                onChange={(e) => {
                  setWrappedPerson(e.target.value);
                  setIndex(0);
                }}
              >
                <option value="">Ver somente o grupo</option>
                {scope?.people.map((person) => (
                  <option key={person} value={person}>
                    {person}
                  </option>
                ))}
              </select>
            </label>
            <p className="muted">
              Escolha seu nome para ver seus números junto dos destaques do
              grupo. Essa escolha é só sua e não altera a visão de outras
              pessoas no link.
            </p>
            <p className="muted">
              Dados disponíveis: {a.start} → {a.end}. O arquivo pode não conter
              o ano inteiro.
            </p>
            {!scope?.years.length && (
              <p className="notice">
                Este relatório antigo não tem estatísticas separadas por ano.
                Importe o TXT novamente para escolher um ano; por enquanto, a
                visão usa todo o período salvo.
              </p>
            )}
          </div>
          <p className="muted">
            Ao começar, a IA lê uma seleção de trechos do ano para relembrar
            histórias da conversa. Nomes de participantes e contatos
            identificáveis são substituídos no envio; o texto ainda pode conter
            informações pessoais. Ao salvar uma nova versão, as lembranças e os
            trechos citados ficam no relatório compartilhado.
          </p>
          <button
            className="button dark"
            disabled={!stories.length || generating}
            onClick={start}
          >
            <Expand size={17} />
            {generating
              ? "Preparando sua retrospectiva…"
              : "Começar retrospectiva"}
          </button>
          {generating && (
            <p role="status">Revisitando conversas e costurando lembranças…</p>
          )}
          {generationError && (
            <div role="alert">
              <p>{generationError}</p>
              <button className="text-button" onClick={openStories}>
                Ver versão com estatísticas
              </button>
            </div>
          )}
          <span className="giant-flower" aria-hidden="true">
            ✳
          </span>
        </div>
        <Panel
          title="Do seu jeito"
          subtitle="O ano vale só para a retrospectiva. Cada visitante escolhe a própria visão."
        >
          <label>
            Tom da narrativa
            <select value={humor} onChange={(e) => setHumor(e.target.value)}>
              <option>Neutro</option>
              <option>Descontraído</option>
              <option>Zoação</option>
            </select>
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={hideQuotes}
              onChange={(e) => setHideQuotes(e.target.checked)}
            />{" "}
            Ocultar frases avulsas da conversa
          </label>
          <div className="story-options">
            {directed.map((s) => (
              <label className="checkbox" key={s.id}>
                <input
                  type="checkbox"
                  checked={!hidden.includes(s.id)}
                  onChange={() =>
                    setHidden(
                      hidden.includes(s.id)
                        ? hidden.filter((id) => id !== s.id)
                        : [...hidden, s.id],
                    )
                  }
                />
                {s.eyebrow}
              </label>
            ))}
          </div>
          <p className="muted">
            Números calculados localmente. Títulos de momentos editados por você
            aparecem na retrospectiva.
          </p>
        </Panel>
      </div>
      <p className="notice">
        A retrospectiva combina lembranças dos trechos selecionados com alguns
        números do grupo. Ela não cobre necessariamente tudo o que aconteceu no
        ano. Momentos entram na retrospectiva somente quando você os favorita ou
        escreve um título/descrição.
      </p>
      {active && current && (
        <div
          className={`story-overlay story-${current.color}`}
          role="dialog"
          aria-modal="true"
          aria-label="Retrospectiva do grupo"
        >
          <div className="story-progress">
            {stories.map((s, i) => (
              <button
                key={s.id}
                className={i <= index ? "seen" : ""}
                aria-label={`Ir para tela ${i + 1}`}
                onClick={() => setIndex(i)}
              >
                <span
                  className="story-timebar"
                  style={{
                    width: `${i < index ? 100 : i === index ? (auto ? elapsed * 100 : 100) : 0}%`,
                  }}
                />
              </button>
            ))}
          </div>
          <div className="story-toolbar">
            <span>RECONTA / WRAPPED</span>
            <div>
              <button
                className="icon-button"
                aria-label={
                  auto ? "Pausar reprodução" : "Reproduzir automaticamente"
                }
                onClick={() => setAuto(!auto)}
              >
                {auto ? <Pause /> : <Play />}
              </button>
              <button
                className="icon-button"
                disabled={exporting}
                aria-label="Exportar tela como PNG"
                onClick={async () => {
                  if (!card.current) return;
                  setExporting(true);
                  try {
                    await exportCard(card.current);
                  } catch {
                    setError("Não foi possível exportar a imagem.");
                  } finally {
                    setExporting(false);
                  }
                }}
              >
                <ArrowDownToLine />
              </button>
              <button
                autoFocus
                className="icon-button"
                aria-label="Fechar retrospectiva"
                onClick={() => setActive(false)}
              >
                <X />
              </button>
            </div>
          </div>
          <button
            className="story-prev"
            aria-label="Tela anterior"
            disabled={!index}
            onClick={() => setIndex(index - 1)}
          >
            <ChevronLeft />
          </button>
          <div
            ref={card}
            className={`story-card story-${current.color} layout-${current.layout || "poster"} ${current.sources ? "memory-card" : ""}`}
            key={current.id}
            onTouchStart={(e) => {
              card.current?.setAttribute(
                "data-touch",
                String(e.touches[0].clientX),
              );
            }}
            onTouchEnd={(e) => {
              const start = +(card.current?.getAttribute("data-touch") || 0),
                delta = e.changedTouches[0].clientX - start;
              if (Math.abs(delta) > 40)
                setIndex((i) =>
                  Math.max(
                    0,
                    Math.min(stories.length - 1, i + (delta < 0 ? 1 : -1)),
                  ),
                );
            }}
          >
            <div ref={content} className="story-content">
              <span className="eyebrow">{current.eyebrow}</span>
              <h2>{current.title}</h2>
              {current.value && (
                <strong>
                  <AnimatedValue value={current.value} />
                </strong>
              )}
              <p>{current.detail}</p>
              {!!current.sources?.length && (
                <div className="memory-highlights">
                  {current.sources.slice(0, 4).map((q) => (
                    <blockquote key={q.messageId}>
                      <strong>{q.author}</strong> {q.text}
                    </blockquote>
                  ))}
                </div>
              )}
              {!!current.sources?.length && (
                <button
                  className="button small memory-source-button"
                  onClick={() => {
                    setAuto(false);
                    setSourceStory(current);
                  }}
                >
                  Ver a conversa inteira
                </button>
              )}
              {current.commentary && (
                <p className="story-commentary">{current.commentary}</p>
              )}
              <small>
                {index + 1} / {stories.length} · RECONTA
              </small>
            </div>
            <span className="story-decoration" aria-hidden="true">
              <span className="story-mark">✳</span>
            </span>
          </div>
          <button
            className="story-next"
            aria-label="Próxima tela"
            disabled={index >= stories.length - 1}
            onClick={() => setIndex(index + 1)}
          >
            <ChevronRight />
          </button>
          <p className="story-hint">
            Use ← → no teclado, deslize ou navegue pelos botões.
          </p>
        </div>
      )}
      {sourceStory && (
        <div className="memory-source-backdrop">
          <section
            className="modal memory-sources"
            role="dialog"
            aria-modal="true"
            aria-labelledby="memory-source-title"
          >
            <button
              autoFocus
              className="icon-button modal-close"
              aria-label="Fechar trecho da lembrança"
              onClick={() => setSourceStory(null)}
            >
              <X />
            </button>
            <span className="eyebrow">A CONVERSA COMPLETA</span>
            <h2 id="memory-source-title">{sourceStory.title}</h2>
            <p>
              Contatos podem estar ocultos e mensagens longas podem aparecer
              como fragmentos. As falas destacadas são as da lembrança.
            </p>
            {(sourceStory.conversation || sourceStory.sources)?.map((q) => (
              <blockquote
                key={q.messageId}
                className={
                  sourceStory.sources?.some((s) => s.messageId === q.messageId)
                    ? "highlight"
                    : ""
                }
              >
                <strong>{q.author}</strong>
                <p>{q.text}</p>
              </blockquote>
            ))}
          </section>
        </div>
      )}
    </>
  );
}
