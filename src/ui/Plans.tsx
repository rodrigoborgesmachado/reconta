import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, KeyRound, RefreshCw } from "lucide-react";
import { useAuth } from "../auth";
import { fetchKeyOffer, startCheckout, type Offer } from "../services/auth";
import { PageShell } from "./Institutional";
const money = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString("pt-BR") : "";
const benefits = [
  "Analise quantas conversas quiser durante 1 ano",
  "Relatórios salvos na sua conta, com link para o grupo",
  "Retrospectiva com lembranças da conversa geradas por IA",
  "Quem recebe o link lê de graça, sem criar conta",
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
  return (
    <PageShell title="reconta-anual">
      <div className="plan-page">
        <div>
          <span className="eyebrow">RECONTA-ANUAL</span>
          <h1>Uma chave, um ano inteiro de histórias.</h1>
          <p>
            Para analisar suas conversas, salvar os relatórios e gerar a
            retrospectiva, ative a reconta-anual. É um pagamento único, sem
            renovação automática: depois de 1 ano, você decide se quer ativar de
            novo. A demonstração e a leitura de relatórios pelo link continuam
            gratuitas.
          </p>
        </div>
        <section className="plan-card" aria-label="reconta-anual">
          <KeyRound size={30} />
          <h2>{offer?.name || "Reconta Chave"}</h2>
          <strong className="plan-price">
            {offer ? money(offer.amount) : offer === null ? "—" : "…"}
            <small> / {offer?.durationDays || 365} dias</small>
          </strong>
          <ul>
            {benefits.map((b) => (
              <li key={b}>
                <Check size={16} /> {b}
              </li>
            ))}
          </ul>
          {hasKey ? (
            <>
              <p className="success" role="status">
                <Check size={16} /> Sua chave está ativa
                {profile?.expiresAt
                  ? ` até ${formatDate(profile.expiresAt)}`
                  : ""}
                .
              </p>
              <Link className="button primary" to="/">
                Analisar uma conversa
              </Link>
            </>
          ) : (
            <>
              {returning && session && (
                <p className="muted" role="status">
                  Estamos conferindo seu pagamento. Assim que ele for
                  confirmado, a chave é liberada aqui.
                </p>
              )}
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
              </button>
              {session && (
                <button
                  className="text-button"
                  disabled={checking}
                  onClick={() => void check()}
                >
                  <RefreshCw size={14} />
                  {checking ? "Conferindo…" : "Já paguei, conferir"}
                </button>
              )}
            </>
          )}
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          <p className="auth-terms">
            Pagamento processado com segurança pelo SunSale Pedidos. Veja os{" "}
            <Link to="/termos">termos de uso</Link>.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
