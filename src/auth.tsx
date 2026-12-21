import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import { LogIn, X } from "lucide-react";
import {
  fetchProfile,
  loadSession,
  login,
  recoverPassword,
  register,
  storeSession,
  type Session,
} from "./services/auth";
interface Auth {
  session: Session | null;
  /** Abre a janela de login; `reason` explica por que a conta é necessária. */
  openLogin: (reason?: string) => void;
  logout: () => void;
  signIn: (session: Session) => void;
  /** Sessão recusada pela API (token vencido): sai e pede login de novo. */
  expire: () => void;
}
const Context = createContext<Auth | null>(null);
export function useAuth() {
  const auth = useContext(Context);
  if (!auth) throw new Error("AuthProvider ausente");
  return auth;
}
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession),
    [dialog, setDialog] = useState<string | null>(null);
  const update = useCallback((value: Session | null) => {
    storeSession(value);
    setSession(value);
  }, []);
  useEffect(() => {
    const token = session?.token;
    if (!token) return;
    const controller = new AbortController();
    fetchProfile(token, controller.signal)
      .then((profile) => {
        if (!profile) update(null);
      })
      .catch(() => {});
    return () => controller.abort();
    // Confere a sessão salva só ao abrir o site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const openLogin = useCallback(
    (reason?: string) => setDialog(reason || ""),
    [],
  );
  const logout = useCallback(() => update(null), [update]);
  const expire = useCallback(() => {
    update(null);
    setDialog("Sua sessão expirou. Entre novamente para continuar.");
  }, [update]);
  return (
    <Context.Provider
      value={{ session, openLogin, logout, expire, signIn: update }}
    >
      {children}
      {dialog !== null && (
        <div className="modal-backdrop">
          <section
            className="modal auth-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-title"
          >
            <button
              className="icon-button modal-close"
              aria-label="Fechar"
              onClick={() => setDialog(null)}
            >
              <X />
            </button>
            <AuthForm
              reason={dialog}
              onDone={(value) => {
                update(value);
                setDialog(null);
              }}
            />
          </section>
        </div>
      )}
    </Context.Provider>
  );
}
type Mode = "login" | "register" | "recover";
export function AuthForm({
  reason,
  onDone,
}: {
  reason?: string;
  onDone: (session: Session) => void;
}) {
  const [mode, setMode] = useState<Mode>("login"),
    [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const change = (next: Mode) => {
    setMode(next);
    setError("");
    setNotice("");
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "recover") {
        await recoverPassword(email);
        setNotice(
          "Se o email estiver cadastrado, você vai receber um link para criar uma nova senha.",
        );
      } else
        onDone(
          mode === "login"
            ? await login(email, password)
            : await register(name, email, password),
        );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível continuar.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="auth-form" onSubmit={submit}>
      <LogIn size={30} />
      <h2 id="auth-title">
        {mode === "login"
          ? "Entrar no Reconta"
          : mode === "register"
            ? "Criar sua conta"
            : "Recuperar senha"}
      </h2>
      <p className="muted">
        {reason ||
          "A conta guarda seus relatórios. Quem recebe o link lê sem precisar entrar."}
      </p>
      {mode === "register" && (
        <label>
          Nome
          <input
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
      )}
      <label>
        Email
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </label>
      {mode !== "recover" && (
        <label>
          Senha
          <input
            type="password"
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            minLength={mode === "register" ? 6 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
      )}
      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="success" role="status">
          {notice}
        </p>
      )}
      <button className="button primary" type="submit" disabled={busy}>
        {busy
          ? "Aguarde…"
          : mode === "login"
            ? "Entrar"
            : mode === "register"
              ? "Criar conta"
              : "Enviar link"}
      </button>
      <div className="auth-switch">
        {mode === "login" ? (
          <>
            <button
              type="button"
              className="text-button"
              onClick={() => change("register")}
            >
              Criar conta
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => change("recover")}
            >
              Esqueci minha senha
            </button>
          </>
        ) : (
          <button
            type="button"
            className="text-button"
            onClick={() => change("login")}
          >
            Já tenho conta
          </button>
        )}
      </div>
      {mode === "register" && (
        <p className="auth-terms">
          Ao criar a conta você concorda com os{" "}
          <Link to="/termos" target="_blank">
            termos de uso
          </Link>{" "}
          e a{" "}
          <Link to="/privacidade" target="_blank">
            política de privacidade
          </Link>
          .
        </p>
      )}
    </form>
  );
}
