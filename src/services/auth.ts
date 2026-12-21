// Login do Reconta pelo sunsale-pedidos (SSO do projeto em /public/{projectKey}).
// O pedidos guarda usuário e senha; aqui só fica o token da sessão.
export const pedidosConfig = {
  baseUrl:
    import.meta.env.VITE_PEDIDOS_API_URL ||
    "https://api-pedido.sunsalesystem.com.br",
  projectKey: import.meta.env.VITE_PEDIDOS_PROJECT_KEY || "reconta",
};
export interface Session {
  token: string;
  email: string;
  name: string;
}
const storageKey = "reconta-session";
const projectUrl = () =>
  `${pedidosConfig.baseUrl.replace(/\/$/, "")}/public/${encodeURIComponent(pedidosConfig.projectKey)}`;
const normalizeEmail = (email: string) => email.trim().toLowerCase();
const validEmail = (email: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
export function loadSession(): Session | null {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || "null");
    return value?.token && value?.email ? value : null;
  } catch {
    return null;
  }
}
export function storeSession(session: Session | null) {
  if (session) localStorage.setItem(storageKey, JSON.stringify(session));
  else localStorage.removeItem(storageKey);
}
async function call(path: string, init: RequestInit, fallback: string) {
  let response: Response;
  try {
    response = await fetch(`${projectUrl()}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init.headers },
    });
  } catch {
    throw new Error(
      "Não foi possível conectar ao servidor de contas. Tente novamente.",
    );
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.Message || fallback) as Error & {
      status?: number;
    };
    error.status = response.status;
    throw error;
  }
  return data;
}
function toSession(data: {
  Token?: string;
  User?: { Email?: string; Name?: string };
}): Session {
  if (!data?.Token || !data.User?.Email)
    throw new Error("O servidor retornou uma sessão inválida.");
  return {
    token: data.Token,
    email: normalizeEmail(data.User.Email),
    name: data.User.Name || "",
  };
}
export async function login(email: string, password: string) {
  if (!validEmail(email)) throw new Error("Informe um email válido.");
  if (!password) throw new Error("Informe sua senha.");
  return toSession(
    await call(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({
          UserName: normalizeEmail(email),
          Password: password,
        }),
      },
      "Não foi possível entrar.",
    ),
  );
}
export async function register(name: string, email: string, password: string) {
  if (!name.trim()) throw new Error("Informe seu nome.");
  if (!validEmail(email)) throw new Error("Informe um email válido.");
  if (password.length < 6)
    throw new Error("A senha deve ter ao menos 6 caracteres.");
  return toSession(
    await call(
      "/auth/register",
      {
        method: "POST",
        body: JSON.stringify({
          Name: name.trim(),
          Email: normalizeEmail(email),
          Password: password,
        }),
      },
      "Não foi possível criar a conta.",
    ),
  );
}
export async function recoverPassword(email: string) {
  if (!validEmail(email)) throw new Error("Informe um email válido.");
  await call(
    "/auth/recover",
    {
      method: "POST",
      body: JSON.stringify({
        Email: normalizeEmail(email),
        Returnurl: `${location.origin}/entrar`,
      }),
    },
    "Não foi possível solicitar a recuperação de senha.",
  );
}
/** A única oferta do Reconta: pagamento único que vale 365 dias. */
export const keyOffer = "reconta-anual";
export interface Profile {
  email: string;
  name: string;
  /** reconta-anual ativa. */
  active: boolean;
  expiresAt: string | null;
}
/** Confere a sessão e a reconta-anual no pedidos. Retorna null se o token não vale mais. */
export async function fetchProfile(
  token: string,
  signal?: AbortSignal,
): Promise<Profile | null> {
  try {
    const data = await call(
      "/me",
      { headers: { Authorization: `Bearer ${token}` }, signal },
      "Não foi possível conferir sua conta.",
    );
    return {
      email: normalizeEmail(data?.Email || ""),
      name: data?.Name || "",
      active: data?.Subscription?.Active === true,
      expiresAt: data?.Subscription?.Expiresat || null,
    };
  } catch (error) {
    if ((error as { status?: number }).status === 401) return null;
    throw error;
  }
}
export interface Offer {
  key: string;
  name: string;
  description: string;
  amount: number;
  durationDays: number;
}
export async function fetchKeyOffer(): Promise<Offer | null> {
  const data = await call("/offers", {}, "Não foi possível carregar o plano.");
  const offer = (Array.isArray(data) ? data : []).find(
    (o: { Key?: string }) => o.Key === keyOffer,
  );
  return offer
    ? {
        key: offer.Key,
        name: offer.Name,
        description: offer.Description || "",
        amount: Number(offer.Amount),
        durationDays: offer.Durationdays || 365,
      }
    : null;
}
/** Cria o pedido da reconta-anual e devolve o link de pagamento do pedidos. */
export async function startCheckout(token: string, coupon = "") {
  const data = await call(
    "/me/orders",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        Offerkey: keyOffer,
        Returnurl: `${location.origin}/planos?retorno=1`,
        ...(coupon.trim() && { Couponcode: coupon.trim().toUpperCase() }),
      }),
    },
    "Não foi possível iniciar o pagamento.",
  );
  if (!data?.Checkouturl)
    throw new Error("O servidor não retornou o link de pagamento.");
  return data.Checkouturl as string;
}
