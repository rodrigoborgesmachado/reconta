import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useMemo,
  type ReactNode,
} from "react";
import type {
  Analysis,
  Filters,
  MomentEdit,
  ParsedChat,
  ParseOptions,
  WrappedCreative,
  StorySettings,
} from "./core/types";
import { defaultFilters } from "./core/analysis";
import { defaultOptions } from "./core/parser";
import { demoChat } from "./core/demo";
import { clearStorage, loadChat, saveChat } from "./services/storage";
import {
  persistReport,
  fetchReport,
  listMyReports,
  ReportError,
} from "./services/reports";
import { useAuth } from "./auth";
import { cleanAnalysisWords } from "./core/editorial";
interface State {
  wrappedAI: WrappedCreative | null;
  setWrappedAI: React.Dispatch<React.SetStateAction<WrappedCreative | null>>;
  serverToken: string;
  remoteStatus: "idle" | "saving" | "saved" | "error" | "login";
  /** O usuário logado é o autor do relatório aberto (pode salvar alterações). */
  canEdit: boolean;
  remoteError: string;
  saveRemote: () => Promise<void>;
  restoreReport: (id: string) => Promise<void>;
  wrappedYears: Record<string, Analysis>;
  wrappedPerson: string;
  setWrappedPerson: React.Dispatch<React.SetStateAction<string>>;
  storySettings: StorySettings;
  setStorySettings: React.Dispatch<React.SetStateAction<StorySettings>>;
  chat: ParsedChat | null;
  analysis: Analysis | null;
  filters: Filters;
  setFilters: React.Dispatch<React.SetStateAction<Filters>>;
  options: ParseOptions;
  setOptions: React.Dispatch<React.SetStateAction<ParseOptions>>;
  name: string;
  setName: (name: string) => void;
  demo: boolean;
  busy: boolean;
  progress: number;
  status: string;
  error: string;
  setError: (text: string) => void;
  importFile: (file: File) => void;
  startDemo: () => void;
  clear: () => Promise<void>;
  save: () => Promise<void>;
  restore: () => Promise<void>;
  edits: Record<string, MomentEdit>;
  setEdits: React.Dispatch<React.SetStateAction<Record<string, MomentEdit>>>;
}
const Context = createContext<State | null>(null);
export function useChat() {
  const state = useContext(Context);
  if (!state) throw new Error("ChatProvider ausente");
  return state;
}
export function ChatProvider({ children }: { children: ReactNode }) {
  const { session, hasKey, expire } = useAuth();
  // Salvar exige conta + reconta-anual; sem elas o relatório espera.
  const authToken = session && hasKey ? session.token : "";
  const [canEdit, setCanEdit] = useState(false);
  const [wrappedYears, setWrappedYears] = useState<Record<string, Analysis>>(
    {},
  );
  const [wrappedPerson, setWrappedPerson] = useState("");
  const [wrappedAI, setWrappedAI] = useState<WrappedCreative | null>(null);
  const [serverToken, setServerToken] = useState(""),
    [remoteStatus, setRemoteStatus] = useState<State["remoteStatus"]>("idle"),
    [remoteError, setRemoteError] = useState("");
  const autoSavedChat = useRef<ParsedChat | null>(null),
    reportAttempt = useRef(0);
  const [storySettings, setStorySettings] = useState<StorySettings>({
    humor: "Descontraído",
    hidden: [] as string[],
    hideQuotes: true,
  });
  const [chat, setChat] = useState<ParsedChat | null>(null),
    [analysis, setAnalysis] = useState<Analysis | null>(null),
    [filters, setFilters] = useState(defaultFilters),
    [options, setOptions] = useState(defaultOptions),
    [name, setName] = useState("Meu grupo"),
    [demo, setDemo] = useState(false),
    [busy, setBusy] = useState(false),
    [progress, setProgress] = useState(0),
    [status, setStatus] = useState(""),
    [error, setError] = useState(""),
    [edits, setEdits] = useState<Record<string, MomentEdit>>({});
  const worker = useRef<Worker | null>(null),
    request = useRef(0),
    cachedChat = useRef<ParsedChat | null>(null);
  const getWorker = useCallback(() => {
    if (!worker.current) {
      worker.current = new Worker(
        new URL("./workers/analysis.worker.ts", import.meta.url),
        { type: "module" },
      );
      worker.current.onmessage = (event) => {
        const data = event.data;
        if (data.id !== request.current) return;
        if (data.type === "progress") {
          setProgress(data.value);
          setStatus(data.label);
        }
        if (data.type === "error") {
          setError(data.message);
          setBusy(false);
        }
        if (data.type === "imported") {
          cachedChat.current = data.result;
          setChat(data.result);
          setFilters({ ...defaultFilters, language: options.language });
          setEdits({});
        }
        if (data.type === "analysis") {
          setWrappedYears(data.years || {});
          setAnalysis(data.result);
          setBusy(false);
          setProgress(100);
        }
      };
      worker.current.onerror = () => {
        setError("O processamento foi interrompido. Tente um arquivo menor.");
        setBusy(false);
      };
    }
    return worker.current;
  }, [options.language]);
  useEffect(() => () => worker.current?.terminate(), []);
  useEffect(() => {
    if (!chat) return;
    const timeout = setTimeout(() => {
      setBusy(true);
      setAnalysis(null);
      const currentWorker = getWorker();
      currentWorker.postMessage({
        id: ++request.current,
        type: "analyze",
        messages: cachedChat.current === chat ? undefined : chat.messages,
        filters,
        options,
      });
      cachedChat.current = chat;
    }, 120);
    return () => clearTimeout(timeout);
  }, [chat, filters, options, getWorker]);
  const importFile = (file: File) => {
    setWrappedAI(null);
    setWrappedYears({});
    setWrappedPerson("");
    reportAttempt.current++;
    setServerToken("");
    setCanEdit(false);
    setRemoteStatus("idle");
    setRemoteError("");
    worker.current?.terminate();
    worker.current = null;
    cachedChat.current = null;
    setBusy(true);
    setError("");
    setProgress(0);
    setDemo(false);
    setAnalysis(null);
    setChat(null);
    setName(
      file.name
        .replace(/\.(txt|zip)$/i, "")
        .replace(/^WhatsApp (?:Chat with |com )/i, ""),
    );
    getWorker().postMessage({
      id: ++request.current,
      type: "import",
      file,
      options,
      filters,
    });
  };
  const startDemo = () => {
    setWrappedAI(null);
    setWrappedYears({});
    setWrappedPerson("");
    reportAttempt.current++;
    setServerToken("");
    setCanEdit(false);
    setRemoteStatus("idle");
    setRemoteError("");
    worker.current?.terminate();
    worker.current = null;
    cachedChat.current = null;
    request.current++;
    setAnalysis(null);
    setDemo(true);
    setError("");
    setName("Café & Conversa ☕");
    setFilters(defaultFilters);
    setEdits({});
    setChat(demoChat());
  };
  const clear = async () => {
    setWrappedAI(null);
    setWrappedYears({});
    setWrappedPerson("");
    await clearStorage();
    reportAttempt.current++;
    autoSavedChat.current = null;
    setServerToken("");
    setCanEdit(false);
    setRemoteStatus("idle");
    setRemoteError("");
    worker.current?.terminate();
    worker.current = null;
    cachedChat.current = null;
    request.current++;
    setName("Meu grupo");
    setOptions(defaultOptions);
    setStorySettings({ humor: "Descontraído", hidden: [], hideQuotes: true });
    setChat(null);
    setAnalysis(null);
    setFilters(defaultFilters);
    setEdits({});
    setDemo(false);
    setBusy(false);
    setError("");
  };
  const save = async () => {
    if (chat)
      await saveChat(chat, name, {
        filters,
        edits,
        options,
        storySettings,
        wrappedAI,
        wrappedYears,
      });
  };
  const restore = async () => {
    const stored = await loadChat();
    if (!stored) throw new Error("Nenhuma conversa salva neste navegador.");
    reportAttempt.current++;
    setServerToken("");
    setCanEdit(false);
    setRemoteStatus("idle");
    setRemoteError("");
    setDemo(false);
    setName(stored.name);
    setFilters(stored.settings?.filters || defaultFilters);
    setEdits(stored.settings?.edits || {});
    setWrappedAI(stored.settings?.wrappedAI || null);
    setOptions(stored.settings?.options || defaultOptions);
    setStorySettings(
      stored.settings?.storySettings || {
        humor: "Descontraído",
        hidden: [],
        hideQuotes: true,
      },
    );
    setWrappedPerson("");
    setChat(stored.chat);
  };
  const saveRemote = useCallback(async () => {
    if (!analysis || demo)
      throw new Error("Abra uma análise de conversa para salvar.");
    if (!authToken) {
      // Salvar e gerar o link exige a conta do Reconta (sunsale-pedidos).
      setRemoteStatus("login");
      setRemoteError("");
      throw new Error("Entre na sua conta para salvar o relatório.");
    }
    const attempt = ++reportAttempt.current;
    setRemoteStatus("saving");
    setRemoteError("");
    try {
      const token = await persistReport(
        analysis,
        name,
        {
          filters,
          edits,
          options,
          storySettings,
          wrappedAI,
          wrappedYears,
        },
        canEdit ? serverToken : "",
        authToken,
      );
      if (attempt !== reportAttempt.current) return;
      setServerToken(token);
      setCanEdit(true);
      setRemoteStatus("saved");
    } catch (error) {
      if (error instanceof ReportError && error.status === 401) expire();
      if (attempt === reportAttempt.current) {
        setRemoteStatus("error");
        setRemoteError(
          error instanceof Error ? error.message : "Não foi possível salvar.",
        );
      }
      throw error;
    }
  }, [
    analysis,
    demo,
    name,
    filters,
    edits,
    options,
    storySettings,
    wrappedAI,
    wrappedYears,
    serverToken,
    canEdit,
    authToken,
    expire,
  ]);
  // Salva sozinho depois da importação; sem conta, espera o login.
  useEffect(() => {
    if (!chat || !analysis || busy || demo || autoSavedChat.current === chat)
      return;
    if (!authToken) {
      if (!serverToken) setRemoteStatus("login");
      return;
    }
    autoSavedChat.current = chat;
    void saveRemote().catch(() => {});
  }, [chat, analysis, busy, demo, saveRemote, authToken, serverToken]);
  const autoSavedAI = useRef<WrappedCreative | null>(null);
  useEffect(() => {
    if (
      !chat ||
      !wrappedAI?.memories ||
      !serverToken ||
      !canEdit ||
      !authToken ||
      remoteStatus === "saving" ||
      autoSavedAI.current === wrappedAI
    )
      return;
    autoSavedAI.current = wrappedAI;
    void saveRemote().catch(() => {});
  }, [
    chat,
    wrappedAI,
    serverToken,
    canEdit,
    authToken,
    remoteStatus,
    saveRemote,
  ]);
  // Relatório aberto pelo link: só o autor logado pode salvar alterações.
  useEffect(() => {
    if (!serverToken || chat) return;
    if (!authToken) {
      setCanEdit(false);
      return;
    }
    const controller = new AbortController();
    listMyReports(authToken, controller.signal)
      .then((reports) => setCanEdit(reports.some((r) => r.id === serverToken)))
      .catch((error) => {
        if (error instanceof ReportError && error.status === 401) expire();
      });
    return () => controller.abort();
  }, [serverToken, chat, authToken, expire]);
  useEffect(() => {
    if (!authToken && chat) setCanEdit(false);
  }, [authToken, chat]);
  const restoreReport = useCallback(async (id: string) => {
    const attempt = ++reportAttempt.current;
    setBusy(true);
    setError("");
    setAnalysis(null);
    setWrappedYears({});
    setWrappedPerson("");
    setChat(null);
    worker.current?.terminate();
    worker.current = null;
    cachedChat.current = null;
    request.current++;
    try {
      const report = await fetchReport(id);
      if (attempt !== reportAttempt.current) return;
      setCanEdit(false);
      setName(report.name);
      setFilters(report.settings.filters);
      setEdits(report.settings.edits);
      setOptions(report.settings.options);
      setStorySettings(report.settings.storySettings);
      setWrappedAI(report.settings.wrappedAI || null);
      setDemo(false);
      setWrappedYears(report.settings.wrappedYears || {});
      setAnalysis(report.analysis);
      setServerToken(id);
      setRemoteStatus("saved");
      setRemoteError("");
    } finally {
      if (attempt === reportAttempt.current) setBusy(false);
    }
  }, []);
  const displayedAnalysis = useMemo(
    () => (analysis ? cleanAnalysisWords(analysis, filters) : null),
    [analysis, filters],
  );
  return (
    <Context.Provider
      value={{
        wrappedYears,
        wrappedPerson,
        setWrappedPerson,
        wrappedAI,
        setWrappedAI,
        serverToken,
        remoteStatus,
        canEdit,
        remoteError,
        saveRemote,
        restoreReport,
        storySettings,
        setStorySettings,
        chat,
        analysis: displayedAnalysis,
        filters,
        setFilters,
        options,
        setOptions,
        name,
        setName,
        demo,
        busy,
        progress,
        status,
        error,
        setError,
        importFile,
        startDemo,
        clear,
        save,
        restore,
        edits,
        setEdits,
      }}
    >
      {children}
    </Context.Provider>
  );
}
