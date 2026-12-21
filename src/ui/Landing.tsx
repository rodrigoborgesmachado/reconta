import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  Check,
  FileText,
  Fingerprint,
  LockKeyhole,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trophy,
  Upload,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useChat } from "../state";
import { AccountButton, SiteFooter } from "./Institutional";
import { useAuth } from "../auth";
export default function Landing() {
  const { importFile, startDemo, options, setOptions, restore, setError } =
      useChat(),
    { requireKey } = useAuth(),
    navigate = useNavigate(),
    input = useRef<HTMLInputElement>(null),
    [drag, setDrag] = useState(false),
    [device, setDevice] = useState("Android"),
    [instructions, setInstructions] = useState(false);
  // Analisar a própria conversa exige conta + reconta-anual; a demonstração é livre.
  const pick = () => {
    if (requireKey()) input.current?.click();
  };
  const open = (file: File | undefined) => {
    if (file && requireKey()) {
      importFile(file);
      navigate("/app/overview");
    }
  };
  return (
    <div className="landing">
      <nav className="landing-nav">
        <a className="brand" href="/">
          <span className="brand-icon">
            <MessageCircle size={22} />
          </span>{" "}
          Reconta
        </a>
        <div>
          <a href="#como-funciona">Como funciona</a>
          <Link to="/planos">Planos</Link>
          <AccountButton />
          <button className="button small" onClick={pick}>
            Analisar conversa <ArrowRight size={15} />
          </button>
        </div>
      </nav>
      <main>
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow pill">
              <span className="live-dot" /> CADA GRUPO TEM UMA HISTÓRIA
            </span>
            <h1>
              Descubra a história por trás das suas <span>conversas.</span>
              <svg viewBox="0 0 340 15" aria-hidden="true">
                <path d="M3 10 Q160 -5 337 8" />
              </svg>
            </h1>
            <p>
              Transforme suas conversas do WhatsApp em estatísticas, rankings,
              curiosidades e retrospectivas inesquecíveis.
            </p>
            <div className="hero-actions">
              <button className="button primary" onClick={pick}>
                <Upload size={18} /> Analisar minha conversa{" "}
                <ArrowRight size={17} />
              </button>
              <button
                className="button"
                onClick={() => {
                  startDemo();
                  navigate("/app/overview");
                }}
              >
                Explorar demonstração
              </button>
            </div>
            <div className="hero-trust">
              <span>
                <Check size={14} /> Quem recebe o link lê de graça
              </span>
              <span>
                <LockKeyhole size={14} /> Relatórios na sua conta
              </span>
            </div>
          </div>
          <div
            className="hero-art"
            aria-label="Prévia ilustrativa de estatísticas"
          >
            <div className="art-label">
              <span className="live-dot" /> SEU GRUPO, EM OUTRA PERSPECTIVA
            </div>
            <div className="preview-card">
              <div className="preview-head">
                <span className="avatar">☕</span>
                <div>
                  <strong>Café & Conversa</strong>
                  <small>Prévia ilustrativa · dados fictícios</small>
                </div>
                <span className="pill">2026 ↗</span>
              </div>
              <div className="preview-total">
                <span>O papo rendeu.</span>
                <strong>
                  28.492<span>↗</span>
                </strong>
                <small>mensagens, muitas histórias.</small>
              </div>
              <div className="mini-chart">
                {[25, 40, 31, 60, 42, 76, 51, 69, 46, 85, 72, 100].map(
                  (h, i) => (
                    <i key={i} style={{ height: `${h}%` }} />
                  ),
                )}
              </div>
              <div className="preview-footer">
                <span>
                  <i className="live-dot" /> Um ano inteiro de conexão
                </span>
                <MessageCircle size={16} />
              </div>
            </div>
            <div className="floating-card trophy-float">
              <span>🏆</span>
              <div>
                <small>A voz do grupo</small>
                <strong>Pode vir buscar o troféu.</strong>
              </div>
            </div>
            <div className="floating-card emoji-float">
              😂 🔥 ☕ <span>O grupo em 3 emojis.</span>
            </div>
            <span className="art-spark">✳</span>
          </div>
        </section>
        <div className="feature-strip">
          <span>
            <ShieldCheck /> Privacidade em primeiro lugar
          </span>
          <span>
            <BarChart3 /> Insights que surpreendem
          </span>
          <span>
            <Trophy /> Rankings com personalidade
          </span>
          <span>
            <Sparkles /> Sua própria retrospectiva
          </span>
        </div>
        <section className="import-section" id="analisar">
          <div>
            <span className="eyebrow">DO ARQUIVO À HISTÓRIA</span>
            <h2>
              Seu grupo tem muito
              <br />
              para contar.
            </h2>
            <p>
              Exporte uma conversa, selecione o arquivo e deixe os números
              puxarem assunto.
            </p>
            <div className="steps">
              <span>01</span>
              <div>
                <strong>Exporte a conversa</strong>
                <p>Sem mídia é mais leve. O texto já tem muita história.</p>
              </div>
              <span>02</span>
              <div>
                <strong>Importe aqui ao lado</strong>
                <p>TXT ou ZIP. O relatório fica salvo por link.</p>
              </div>
              <span>03</span>
              <div>
                <strong>Explore, descubra, compartilhe</strong>
                <p>Estatísticas e retrospectivas do seu jeito.</p>
              </div>
            </div>
            <button
              className="text-button"
              onClick={() => setInstructions(true)}
            >
              Como exportar no Android e iPhone <ArrowRight size={16} />
            </button>
          </div>
          <div
            className={`upload-zone ${drag ? "dragging" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              open(e.dataTransfer.files[0]);
            }}
          >
            <div className="upload-icon">
              <Upload size={26} />
            </div>
            <h3>O começo de uma boa história.</h3>
            <p>
              Arraste sua conversa para cá
              <br />
              ou selecione um arquivo do seu dispositivo.
            </p>
            <button className="button primary" onClick={pick}>
              <FileText size={16} /> Selecionar conversa
            </button>
            <small>Arquivos .txt ou .zip · até 250 MB</small>
            <details>
              <summary>Configurações da importação</summary>
              <label>
                Idioma
                <select
                  value={options.language}
                  onChange={(e) =>
                    setOptions({
                      ...options,
                      language: e.target.value as typeof options.language,
                    })
                  }
                >
                  <option value="pt">Português</option>
                  <option value="en">English</option>
                  <option value="es">Español</option>
                </select>
              </label>
              <label>
                Ordem das datas
                <select
                  value={options.dateOrder}
                  onChange={(e) =>
                    setOptions({
                      ...options,
                      dateOrder: e.target.value as typeof options.dateOrder,
                    })
                  }
                >
                  <option value="auto">Detectar automaticamente</option>
                  <option value="DMY">Dia / mês / ano</option>
                  <option value="MDY">Mês / dia / ano</option>
                  <option value="YMD">Ano / mês / dia</option>
                </select>
              </label>
              <label>
                Fuso de origem
                <input
                  value={options.timezone}
                  onChange={(e) =>
                    setOptions({ ...options, timezone: e.target.value })
                  }
                />
              </label>
              <small>
                O TXT não informa fuso. Horários são preservados como
                exportados.
              </small>
            </details>
            <button
              className="text-button muted"
              onClick={() => {
                if (!requireKey()) return;
                restore()
                  .then(() => navigate("/app/overview"))
                  .catch((e) => setError(e.message));
              }}
            >
              Abrir conversa salva neste navegador
            </button>
            <div className="upload-privacy">
              <LockKeyhole size={13} /> Analisar exige a{" "}
              <Link to="/planos">reconta-anual</Link>; a demonstração é livre.
            </div>
          </div>
        </section>
        <section className="discover-section" id="como-funciona">
          <span className="eyebrow">MUITO ALÉM DE CONTAR MENSAGENS</span>
          <h2>Os números. As pessoas. As resenhas.</h2>
          <div className="discover-grid">
            <article>
              <div className="feature-icon">
                <BarChart3 />
              </div>
              <h3>Um raio-X das conversas</h3>
              <p>
                Descubra os dias mais agitados, os horários favoritos e a
                evolução do grupo.
              </p>
              <span>Atividade que vira descoberta ↗</span>
            </article>
            <article>
              <div className="feature-icon purple">
                <Trophy />
              </div>
              <h3>Todo grupo tem suas lendas</h3>
              <p>
                Do rei da risada ao podcaster. Premiações com critérios claros e
                personalidade.
              </p>
              <span>Quem leva o troféu? ↗</span>
            </article>
            <article className="wrapped-promo">
              <Sparkles />
              <span className="eyebrow">RECONTA · RETROSPECTIVA</span>
              <h3>
                Foi só uma conversa.
                <br />
                Virou uma história.
              </h3>
              <button
                className="text-button"
                onClick={() => {
                  startDemo();
                  navigate("/app/wrapped");
                }}
              >
                Experimente a retrospectiva <ArrowRight size={16} />
              </button>
            </article>
          </div>
        </section>
        <section className="privacy-section" id="privacidade">
          <div className="privacy-seal">
            <Fingerprint size={52} />
          </div>
          <div>
            <span className="eyebrow">SUAS CONVERSAS SÃO SUAS.</span>
            <h2>
              O que acontece no grupo,
              <br />
              vira um relatório para guardar.
            </h2>
            <p>
              A conversa é analisada no seu dispositivo. Com sua conta, o
              relatório é salvo e fica em Meus relatórios; quem recebe o link vê
              os resultados e a retrospectiva sem precisar entrar. O TXT e o
              histórico completo das mensagens não são enviados nesse
              salvamento. Ao começar a retrospectiva, trechos selecionados são
              enviados à IA para relembrar histórias. Lembranças e citações
              escolhidas passam a fazer parte do relatório quando você salva uma
              nova versão. Saiba mais na{" "}
              <Link to="/privacidade">política de privacidade</Link>.
            </p>
            <div className="hero-trust">
              <span>
                <ShieldCheck size={15} /> Análise no navegador
              </span>
              <span>
                <LockKeyhole size={15} /> Resultados salvos por link
              </span>
            </div>
          </div>
        </section>
        <SiteFooter />
      </main>
      <input
        ref={input}
        aria-label="Selecionar arquivo de conversa"
        type="file"
        accept=".txt,.zip"
        hidden
        onChange={(e) => open(e.target.files?.[0])}
      />
      {instructions && (
        <div className="modal-backdrop">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-help"
          >
            <button
              className="icon-button modal-close"
              aria-label="Fechar instruções"
              onClick={() => setInstructions(false)}
            >
              <X />
            </button>
            <Smartphone size={32} />
            <h2 id="export-help">Leve a conversa com você.</h2>
            <div className="segmented">
              {["Android", "iPhone"].map((d) => (
                <button
                  key={d}
                  className={device === d ? "active" : ""}
                  onClick={() => setDevice(d)}
                >
                  {d}
                </button>
              ))}
            </div>
            <ol className="help-steps">
              {(device === "Android"
                ? [
                    "Abra a conversa ou grupo no WhatsApp.",
                    "Toque em ⋮ → Mais → Exportar conversa.",
                    "Selecione “Sem mídia” e salve o arquivo.",
                  ]
                : [
                    "Abra a conversa e toque no nome do contato ou grupo.",
                    "Role até “Exportar conversa”.",
                    "Selecione “Sem mídia” e “Salvar em Arquivos”.",
                  ]
              ).map((s, i) => (
                <li key={s}>
                  <span>{i + 1}</span>
                  {s}
                  {i < 2 && <ArrowDown size={16} />}
                </li>
              ))}
            </ol>
            <button
              className="button primary"
              onClick={() => {
                setInstructions(false);
                pick();
              }}
            >
              Já tenho meu arquivo <ArrowRight size={16} />
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
