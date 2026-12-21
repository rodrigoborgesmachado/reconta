import { lazy, Suspense, useEffect, useState } from "react";
import {
  BrowserRouter,
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  ChevronDown,
  CircleHelp,
  Clapperboard,
  Download,
  Fingerprint,
  FolderOpen,
  GitCompareArrows,
  LayoutDashboard,
  Menu,
  MessageCircle,
  Moon,
  Plus,
  Save,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  Type,
  Users,
  X,
} from "lucide-react";
import { ChatProvider, useChat } from "./state";
import Landing from "./ui/Landing";
import { useDialogAccessibility } from "./ui/accessibility";
import Filters from "./ui/Filters";
import ReportStatus from "./ui/ReportStatus";
import SavedReport from "./ui/SavedReport";
import Seo from "./ui/Seo";
import { AuthProvider } from "./auth";
import { LoginPage, MyReports } from "./ui/Account";
import Plans from "./ui/Plans";
import {
  About,
  AccountButton,
  Contact,
  Privacy,
  Terms,
} from "./ui/Institutional";
const Overview = lazy(() =>
    import("./ui/Dashboard").then((m) => ({ default: m.Overview })),
  ),
  ActivityPage = lazy(() =>
    import("./ui/Dashboard").then((m) => ({ default: m.Activity })),
  ),
  Participants = lazy(() =>
    import("./ui/Dashboard").then((m) => ({ default: m.Participants })),
  ),
  Rankings = lazy(() =>
    import("./ui/Dashboard").then((m) => ({ default: m.Rankings })),
  ),
  Words = lazy(() =>
    import("./ui/Dashboard").then((m) => ({ default: m.Words })),
  ),
  Interactions = lazy(() =>
    import("./ui/Dashboard").then((m) => ({ default: m.Interactions })),
  ),
  Moments = lazy(() =>
    import("./ui/Dashboard").then((m) => ({ default: m.Moments })),
  );
const Wrapped = lazy(() => import("./ui/Wrapped")),
  Export = lazy(() => import("./ui/Export")),
  Legacy = lazy(() => import("./ui/Legacy"));
const navigation = [
  { path: "overview", name: "Visão geral", icon: LayoutDashboard },
  { path: "activity", name: "Atividade", icon: Activity },
  { path: "participants", name: "Participantes", icon: Users },
  { path: "rankings", name: "Rankings e prêmios", icon: Trophy },
  { path: "words", name: "Palavras e emojis", icon: Type },
  { path: "interactions", name: "Interações", icon: GitCompareArrows },
  { path: "moments", name: "Momentos", icon: Clapperboard },
];
function Layout() {
  const {
      chat,
      name,
      demo,
      analysis,
      busy,
      progress,
      status,
      clear,
      save,
      setError,
      serverToken,
      restoreReport,
    } = useChat(),
    [menu, setMenu] = useState(false),
    [saved, setSaved] = useState(false),
    [theme, setTheme] = useState(
      () => localStorage.getItem("wpp-theme") || "light",
    ),
    [settings, setSettings] = useState(false),
    [remoteLoadError, setRemoteLoadError] = useState(""),
    location = useLocation(),
    navigate = useNavigate();
  const queryToken = new URLSearchParams(location.search).get("report");
  useEffect(() => {
    if (queryToken && !chat && !analysis && !busy && !remoteLoadError)
      restoreReport(queryToken).catch((e) => setRemoteLoadError(e.message));
  }, [queryToken, chat, analysis, busy, remoteLoadError, restoreReport]);
  useEffect(() => {
    if (serverToken && analysis && !busy && queryToken !== serverToken) {
      const params = new URLSearchParams(location.search);
      params.set("report", serverToken);
      navigate(
        { pathname: location.pathname, search: params.toString() },
        { replace: true },
      );
    }
  }, [
    serverToken,
    analysis,
    busy,
    queryToken,
    location.pathname,
    location.search,
    navigate,
  ]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("wpp-theme", theme);
  }, [theme]);
  useEffect(() => setMenu(false), [location.pathname]);
  const title =
    navigation.find((n) => location.pathname.includes(n.path))?.name ||
    (location.pathname.endsWith("wrapped")
      ? "Retrospectiva"
      : "Exportar e compartilhar");
  if (remoteLoadError)
    return (
      <main className="legacy-page">
        <h1>Não foi possível abrir o relatório</h1>
        <p role="alert">{remoteLoadError}</p>
        <button className="button" onClick={() => setRemoteLoadError("")}>
          Tentar novamente
        </button>
        <p>
          <Link to="/">Voltar ao início</Link>
        </p>
      </main>
    );
  if (!chat && !analysis && !busy && !queryToken)
    return <Navigate to="/" replace />;
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menu ? "open" : ""}`}>
        <Link to="/" className="brand">
          <span className="brand-icon">
            <MessageCircle size={22} />
          </span>
          <span>
            Reconta
            <small>CONVERSAS QUE CONTAM.</small>
          </span>
        </Link>
        <div className="workspace-card">
          <span className="workspace-emoji">☕</span>
          <div>
            <strong>{name}</strong>
            <small>
              {demo
                ? "Dados de demonstração"
                : chat
                  ? "Conversa importada"
                  : "Relatório salvo"}{" "}
              · {chat?.participants.length || analysis?.people.length || 0}{" "}
              pessoas
            </small>
          </div>
          <ChevronDown size={14} />
        </div>
        <span className="nav-section-label">EXPLORE SUA CONVERSA</span>
        <nav>
          {navigation.map((n) => (
            <NavLink
              key={n.path}
              to={{ pathname: `/app/${n.path}`, search: location.search }}
            >
              <n.icon size={18} />
              <span>{n.name}</span>
              {n.path === "overview" && <span className="nav-active-dot" />}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-divider" />
        <NavLink
          to={{ pathname: "/app/wrapped", search: location.search }}
          className="wrapped-link"
        >
          <Sparkles size={18} />
          <span>Retrospectiva</span>
          <span className="new-badge">NOVO</span>
        </NavLink>
        <NavLink
          to={{ pathname: "/app/export", search: location.search }}
          className="export-link"
        >
          <Download size={17} />
          Exportar e compartilhar
        </NavLink>
        <div className="sidebar-bottom">
          <div className="local-badge">
            <ShieldCheck size={18} />
            <div>
              <strong>Relatórios por link.</strong>
              <small>Quem recebe o link lê sem conta.</small>
            </div>
          </div>
          <Link className="new-chat" to="/">
            <Plus size={16} /> Analisar outra conversa
          </Link>
          <Link className="text-button my-reports-link" to="/meus-relatorios">
            <FolderOpen size={15} /> Meus relatórios
          </Link>
          <div className="sidebar-controls">
            <button
              className="icon-button"
              aria-label="Alternar tema"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            >
              {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            </button>
            <button className="text-button" onClick={() => setSettings(true)}>
              <Settings2 size={15} /> Preferências
            </button>
          </div>
        </div>
      </aside>
      {menu && (
        <button
          className="sidebar-scrim"
          aria-label="Fechar navegação"
          onClick={() => setMenu(false)}
        />
      )}
      <div className="app-body">
        <header className="app-header">
          <div>
            <button
              className="icon-button menu-toggle"
              aria-label="Abrir navegação"
              onClick={() => setMenu(!menu)}
            >
              <Menu />
            </button>
            <span className="breadcrumb">
              Meu workspace <span>/</span> <strong>{title}</strong>
            </span>
          </div>
          <div>
            <span className="private-chip">
              <span className="live-dot" /> Leitura livre pelo link
            </span>
            <Link
              className="icon-button"
              to="/#como-funciona"
              aria-label="Ajuda"
            >
              <CircleHelp size={18} />
            </Link>
            <AccountButton compact />
          </div>
        </header>
        <main className="dashboard-content">
          {demo && (
            <div className="demo-notice">
              <span>
                <Sparkles size={14} /> MODO DEMONSTRAÇÃO · Dados inteiramente
                fictícios para você explorar.
              </span>
              <Link to="/">
                Analisar minha conversa <ArrowLeft size={14} />
              </Link>
            </div>
          )}
          <div className="dashboard-kicker">
            <span>
              <MessageCircle size={14} /> {name}
            </span>
            <span>
              <Fingerprint size={14} /> Acesso pelo link do relatório
            </span>
          </div>
          <Filters />
          <ReportStatus />
          {chat?.warnings.map((w) => (
            <div className="warning" key={w}>
              {w}
            </div>
          ))}
          {busy ? (
            <div className="processing" role="status">
              <span className="spinner" />
              <h2>{status || "Preparando sua história…"}</h2>
              <p>O processamento acontece neste dispositivo.</p>
              <progress max="100" value={progress} />
            </div>
          ) : analysis ? (
            <Suspense fallback={<p role="status">Carregando…</p>}>
              <Routes>
                <Route path="overview" element={<Overview />} />
                <Route path="activity" element={<ActivityPage />} />
                <Route path="participants" element={<Participants />} />
                <Route path="participants/:person" element={<Participants />} />
                <Route path="rankings" element={<Rankings />} />
                <Route path="words" element={<Words />} />
                <Route path="interactions" element={<Interactions />} />
                <Route
                  path="media"
                  element={<Navigate to="/app/overview" replace />}
                />
                <Route path="moments" element={<Moments />} />
                <Route path="wrapped" element={<Wrapped />} />
                <Route path="export" element={<Export />} />
                <Route path="*" element={<Navigate to="overview" replace />} />
              </Routes>
            </Suspense>
          ) : (
            <div className="empty">
              Nenhum dado disponível. Ajuste os filtros ou importe uma conversa.
            </div>
          )}
          <footer className="dashboard-footer">
            <span>
              RECONTA <span>2.0</span>
            </span>
            <span>Feito de conversas. Feito para pessoas.</span>
            <span>
              <ShieldCheck size={13} />{" "}
              <Link to="/privacidade">Privacidade</Link> ·{" "}
              <Link to="/termos">Termos</Link>
            </span>
          </footer>
        </main>
      </div>
      {settings && (
        <div className="modal-backdrop">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
          >
            <button
              className="icon-button modal-close"
              aria-label="Fechar preferências"
              onClick={() => setSettings(false)}
            >
              <X />
            </button>
            <h2 id="settings-title">Privacidade e armazenamento</h2>
            <p>
              Com sua conta, o relatório é salvo após a importação e fica em
              Meus relatórios; quem recebe o link lê sem precisar entrar. A
              cópia local abaixo é opcional e inclui o arquivo processado e suas
              edições neste navegador.
            </p>
            <button
              className="button"
              disabled={!chat}
              onClick={() =>
                save()
                  .then(() => setSaved(true))
                  .catch(() =>
                    setError("Não foi possível salvar no navegador."),
                  )
              }
            >
              <Save size={16} />
              {saved ? "Cópia local salva" : "Salvar conversa neste navegador"}
            </button>
            <button
              className="button danger"
              onClick={() =>
                clear()
                  .then(() => navigate("/"))
                  .catch((e) => setError(e.message))
              }
            >
              <Trash2 size={16} /> Limpar todos os dados locais
            </button>
            <p className="muted">
              O link recupera o relatório e a retrospectiva. As mensagens
              originais não são salvas no servidor; para consultá-las depois,
              guarde uma cópia local ou reimporte o TXT. Limpar dados locais não
              exclui relatórios da API.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
function Notices() {
  useDialogAccessibility();
  const { error, setError } = useChat();
  return error ? (
    <div className="error-toast" role="alert">
      <span>{error}</span>
      <button
        className="icon-button"
        aria-label="Fechar erro"
        onClick={() => setError("")}
      >
        <X size={17} />
      </button>
    </div>
  ) : null;
}
/** Rotas e provedores sem o roteador: o build usa com StaticRouter (scripts/prerender.mjs). */
export function AppContent() {
  return (
    <AuthProvider>
      <ChatProvider>
        <Seo />
        <a href="#main-content" className="skip-link">
          Pular para o conteúdo
        </a>
        <div id="main-content">
          <Suspense fallback={<p role="status">Carregando…</p>}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/app/*" element={<Layout />} />
              <Route path="/relatorio/:id" element={<Legacy />} />
              <Route path="/relatorio/:id/v2" element={<SavedReport />} />
              <Route path="/relatorio/:id/retrospective" element={<Legacy />} />
              <Route path="/contatos" element={<Contact />} />
              <Route path="/sobre" element={<About />} />
              <Route path="/privacidade" element={<Privacy />} />
              <Route path="/termos" element={<Terms />} />
              <Route path="/entrar" element={<LoginPage />} />
              <Route path="/meus-relatorios" element={<MyReports />} />
              <Route path="/planos" element={<Plans />} />
              <Route
                path="*"
                element={
                  <main className="legacy-page">
                    <h1>Página não encontrada</h1>
                    <Link to="/">Voltar ao início</Link>
                  </main>
                }
              />
            </Routes>
          </Suspense>
        </div>
        <Notices />
      </ChatProvider>
    </AuthProvider>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
