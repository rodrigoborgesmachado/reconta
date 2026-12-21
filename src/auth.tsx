import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogIn, X } from "lucide-react";
import {
  fetchProfile,
  loadSession,
  login,
  recoverPassword,
  register,
  storeSession,
  type Profile,
  type Session,
} from "./services/auth";
interface Auth {
  session: Session | null;
  /** Perfil no pedidos; undefined enquanto confere. */
  profile: Profile | null | undefined;
  /** reconta-anual ativa. */
  hasKey: boolean;
  /** Abre a janela de login; `reason` explica por que a conta é necessária. */
  openLogin: (reason?: string) => void;
  /**
   * Analisar, salvar e a IA exigem conta + reconta-anual. Retorna true se pode seguir;
   * senão pede o login ou leva para /planos.
   */
  requireKey: (reason?: string) => boolean;
  refreshProfile: () => Promise<Profile | null>;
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
    [profile, setProfile] = useState<Profile | null | undefined>(undefined),
    [dialog, setDialog] = useState<string | null>(null),
    pendingKey = useRef(false),
    navigate = useNavigate();
  const update = useCallback((value: Session | null) => {
    storeSession(value);
    setSession(value);
    setProfile(undefined);
  }, []);
  const token = session?.token || "";
  const refreshProfile = useCallback(async () => {
    if (!token) return null;
    const value = await fetchProfile(token);
    if (!value) update(null);
    else setProfile(value);
    return value;
  }, [token, update]);
  useEffect(() => {
    if (!token) return;
    let active = true;
    fetchProfile(token)
      .then((value) => {
        if (!active) return;
        if (!value) update(null);
        else setProfile(value);
      })
      .catch(() => {
        if (active) setProfile(null);
      });
    return () => {
      active = false;
    };
  }, [token, update]);
  const hasKey = !!profile?.active;
  // Quem tentou analisar sem chave e acabou de entrar vai direto para /planos.
  useEffect(() => {
    if (!pendingKey.current || !session || profile === undefined) return;
    pendingKey.current = false;
    if (!profile?.active) navigate("/planos");
  }, [session, profile, navigate]);
  const openLogin = useCallback(
    (reason?: string) => setDialog(reason || ""),
    [],
  );
  const requireKey = useCallback(
    (reason?: string) => {
      if (hasKey) return true;
      pendingKey.current = true;
      if (!session)
        setDialog(
          reason ||
            "Entre ou crie sua conta para analisar suas conversas com a reconta-anual.",
        );
      else if (profile !== undefined) {
        pendingKey.current = false;
        navigate("/planos");
      }
      return false;
    },
    [hasKey, session, profile, navigate],
  );
  const logout = useCallback(() => update(null), [update]);
  const expire = useCallback(() => {
    update(null);
    setDialog("Sua sessão expirou. Entre novamente para continuar.");
  }, [update]);
  return (
    <Context.Provider
      value={{
        session,
        profile: session ? profile : null,
        hasKey,
        openLogin,
        requireKey,
        refreshProfile,
        logout,
        expire,
        signIn: update,
      }}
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
          "Com a conta e a reconta-anual você analisa, salva e compartilha suas conversas. Quem recebe o link lê sem precisar entrar."}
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
