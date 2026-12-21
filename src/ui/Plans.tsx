import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  FolderOpen,
  KeyRound,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../auth";
import { fetchKeyOffer, startCheckout, type Offer } from "../services/auth";
import { PageShell } from "./Institutional";
const money = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString("pt-BR") : "";
const benefits = [
  "Quantas conversas quiser durante 1 ano",
  "Relatórios salvos na sua conta, com link para o grupo",
  "Retrospectiva com lembranças geradas por IA",
  "Quem recebe o link lê de graça, sem conta",
];
const steps = [
  ["Entre ou crie sua conta", "Leva menos de um minuto."],
  ["Ative a chave", "Pagamento único, sem renovação automática."],
  ["Importe e compartilhe", "Envie o link do relatório para o grupo."],
];
const faq = [
  [
    "A chave renova sozinha?",
    "Não. É um pagamento único que vale 365 dias. Depois disso, você decide se quer ativar de novo.",
  ],
  [
    "Quem recebe o link precisa pagar?",
    "Não. Ler um relatório pelo link é gratuito e não exige conta.",
  ],
  [
    "E quando a chave vence?",
    "Seus relatórios continuam abrindo pelo link e você ainda pode vê-los e excluí-los em Meus relatórios.",
  ],
  [
    "Posso desistir da compra?",
    "Sim, em até 7 dias depois do pagamento, com devolução do valor. É só pedir pelo email de contato.",
  ],
];
/** Página da reconta-anual: pagamento único pelo sunsale-pedidos, vale 365 dias. */
export default function Plans() {
  const { session, profile, hasKey, openLogin, refreshProfile } = useAuth(),
    [search] = useSearchParams(),
    returning = search.get("retorno") === "1",
    [offer, setOffer] = useState<Offer | null | undefined>(undefined),
    [coupon, setCoupon] = useState(""),
    [busy, setBusy] = useState(false),
    [checking, setChecking] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    fetchKeyOffer()
      .then(setOffer)
      .catch((e) => {
        setOffer(null);
        setError(e.message);
      });
  }, []);
  // Voltando do pagamento: o pedidos pode levar alguns segundos para confirmar.
  useEffect(() => {
    if (!returning || !session || hasKey) return;
    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      void refreshProfile().catch(() => {});
      if (tries >= 6) clearInterval(timer);
    }, 5000);
    return () => clearInterval(timer);
  }, [returning, session, hasKey, refreshProfile]);
  const buy = async () => {
    if (!session) {
      openLogin("Entre ou crie sua conta para ativar a reconta-anual.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      location.assign(await startCheckout(session.token, coupon));
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Não foi possível iniciar o pagamento.",
      );
      setBusy(false);
    }
  };
  const check = async () => {
    setChecking(true);
    setError("");
    try {
      const value = await refreshProfile();
      if (value && !value.active)
        setError(
          "O pagamento ainda não foi confirmado. Alguns meios de pagamento levam um tempo para compensar; tente de novo em instantes.",
        );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível conferir.");
    } finally {
      setChecking(false);
    }
  };
  const price = offer ? money(offer.amount) : offer === null ? "—" : "…";
  return (
    <PageShell title="reconta-anual" wide>
      <div className="plan-page">
        <div className="plan-intro">
          <span className="eyebrow pill">
            <KeyRound size={13} /> RECONTA-ANUAL
          </span>
          <h1>
            Uma chave, um ano inteiro de <span>histórias.</span>
          </h1>
          <p className="plan-lead">
            Analise as conversas dos seus grupos, guarde os relatórios na sua
            conta e gere a retrospectiva com IA. A demonstração e a leitura dos
            relatórios pelo link continuam gratuitas.
          </p>
        </div>
        <section className="plan-card" aria-label="reconta-anual">
          <div className="plan-card-head">
            <span className="plan-icon">
              <KeyRound size={20} />
            </span>
            <div>
              <h2>{offer?.name || "Reconta Chave"}</h2>
              <small>Pagamento único</small>
            </div>
          </div>
          <div className="plan-price">
            <strong>{price}</strong>
            <span>
              por {offer?.durationDays || 365} dias
              <br />
              sem renovação automática
            </span>
          </div>
          {hasKey ? (
            <div className="plan-active" role="status">
              <Check size={18} />
              <div>
                <strong>Sua chave está ativa</strong>
                {profile?.expiresAt && (
                  <small>Válida até {formatDate(profile.expiresAt)}</small>
                )}
              </div>
            </div>
          ) : (
            returning &&
            session && (
              <p className="plan-note" role="status">
                Estamos conferindo seu pagamento. Assim que ele for confirmado,
                a chave é liberada aqui.
              </p>
            )
          )}
          {hasKey ? (
            <div className="plan-actions">
              <Link className="button primary" to="/">
                Analisar uma conversa <ArrowRight size={16} />
              </Link>
              <Link className="button" to="/meus-relatorios">
                <FolderOpen size={16} /> Meus relatórios
              </Link>
            </div>
          ) : (
            <div className="plan-actions">
              {session && (
                <label className="plan-coupon">
                  Cupom (opcional)
                  <input
                    value={coupon}
                    onChange={(e) => setCoupon(e.target.value)}
                    autoCapitalize="characters"
                  />
                </label>
              )}
              <button
                className="button primary"
                disabled={busy || offer === null}
                onClick={() => void buy()}
              >
                {busy
                  ? "Abrindo pagamento…"
                  : session
                    ? "Ativar a reconta-anual"
                    : "Entrar para ativar"}
                {!busy && <ArrowRight size={16} />}
              </button>
              {session && (
                <button
                  className="text-button plan-check"
                  disabled={checking}
                  onClick={() => void check()}
                >
                  <RefreshCw size={14} />
                  {checking ? "Conferindo…" : "Já paguei, conferir"}
                </button>
              )}
            </div>
          )}
          {error && !hasKey && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          <ul className="plan-benefits">
            {benefits.map((b) => (
              <li key={b}>
                <Check size={15} /> {b}
              </li>
            ))}
          </ul>
          <p className="plan-legal">
            <ShieldCheck size={14} /> Pagamento processado pelo SunSale Pedidos.
            Veja os <Link to="/termos">termos de uso</Link>.
          </p>
        </section>
        <ol className="plan-steps">
          {steps.map(([title, text], i) => (
            <li key={title}>
              <span>{i + 1}</span>
              <div>
                <strong>{title}</strong>
                <small>{text}</small>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <section className="plan-faq" aria-labelledby="plan-faq-title">
        <h2 id="plan-faq-title">Dúvidas frequentes</h2>
        <div>
          {faq.map(([q, a]) => (
            <article key={q}>
              <h3>{q}</h3>
              <p>{a}</p>
            </article>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
