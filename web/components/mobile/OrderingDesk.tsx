"use client";

import { useCallback, useEffect, useState } from "react";
import "./ordering-desk.css";
import { useLang } from "@/lib/i18n";

type Code = {
  id: string;
  code: string;
  kind: "percent" | "fixed";
  value: number;
  min_cents: number;
  max_uses: number | null;
  uses: number;
  expires_at: string | null;
  active: boolean;
};
type Refund = { id: string; amount_cents: number; reason: string; created_at: string };
type PhoneOrder = {
  order_id: string;
  order_number: number;
  status: string;
  created_at: string;
  customer_name: string;
  phone: string | null;
  phone_verified: boolean;
  subtotal_cents: number;
  discount_cents: number;
  discount_code: string | null;
  tip_cents: number;
  total_cents: number;
  refunded_cents: number;
  accept_state: string;
  scheduled_for: string | null;
  lines: { name: string; qty: number }[];
  refunds: Refund[];
};

const fmt = (cents: number) => (cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2));
const toCents = (text: string) => Math.round((Number(text.replace(",", ".")) || 0) * 100);

/** Discount codes and the recent phone orders with refunds. Managers only. */
export function OrderingDesk() {
  const { t } = useLang();
  const [currency, setCurrency] = useState("₺");
  const [codes, setCodes] = useState<Code[] | null>(null);
  const [orders, setOrders] = useState<PhoneOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [code, setCode] = useState("");
  const [kind, setKind] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("");
  const [min, setMin] = useState("");
  const [uses, setUses] = useState("");
  const [until, setUntil] = useState("");

  const [open, setOpen] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    try {
      const [c, o] = await Promise.all([
        fetch("/api/kitchen/discounts", { cache: "no-store" }),
        fetch("/api/kitchen/phone-orders", { cache: "no-store" }),
      ]);
      const cb = await c.json().catch(() => ({}));
      const ob = await o.json().catch(() => ({}));
      if (!c.ok) throw new Error(cb.error ?? t("Yüklenemedi.", "Could not load."));
      setCodes(cb.items ?? []);
      if (o.ok) {
        setOrders(ob.items ?? []);
        if (ob.currency) setCurrency(ob.currency);
      } else setOrders([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("Yüklenemedi.", "Could not load."));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const id = setTimeout(() => void load(), 0);
    return () => clearTimeout(id);
  }, [load]);

  const call = async (url: string, method: string, body?: unknown) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error ?? t("İşlem yapılamadı.", "That didn't work."));
      await load();
      setBusy(false);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : t("İşlem yapılamadı.", "That didn't work."));
      setBusy(false);
      return false;
    }
  };

  const createCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await call("/api/kitchen/discounts", "POST", {
      code,
      kind,
      value: kind === "percent" ? Math.round(Number(value) || 0) : toCents(value),
      min_cents: toCents(min),
      max_uses: uses ? Math.round(Number(uses)) : null,
      expires_at: until ? new Date(`${until}T23:59:59`).toISOString() : null,
    });
    if (ok) {
      setCode("");
      setValue("");
      setMin("");
      setUses("");
      setUntil("");
    }
  };

  const refund = async (o: PhoneOrder, full: boolean) => {
    const ok = await call(`/api/kitchen/orders/${o.order_id}/refund`, "POST", {
      full,
      amount_cents: full ? null : toCents(amount),
      reason,
    });
    if (ok) {
      setOpen(null);
      setAmount("");
      setReason("");
    }
  };

  const day = (iso: string) => new Date(iso).toLocaleString([], { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <>
      <section className="fm-card ex-feature od">
        <header className="ex-head">
          <div>
            <h2>{t("İndirim kodları", "Discount codes")}</h2>
            <p className="fm-help">
              {t(
                "Müşteri menüde kodu yazar; indirim ürün tutarından düşer. Kodu kullanım sayısı, tarih ve alt tutarla sınırlayabilirsiniz.",
                "Guests type a code at the menu and the discount comes off the items. Limit a code by uses, date and minimum order.",
              )}
            </p>
          </div>
        </header>

        {error && <div className="fm-notice">{error}</div>}

        <form className="od-form" onSubmit={(e) => void createCode(e)}>
          <label>
            <span>{t("Kod", "Code")}</span>
            <input className="fm-input" value={code} maxLength={24} placeholder="WELCOME10" autoCapitalize="characters"
              onChange={(e) => setCode(e.target.value.replace(/[^A-Za-z0-9_-]/g, ""))} required minLength={3} />
          </label>
          <label>
            <span>{t("Tür", "Type")}</span>
            <select className="fm-input" value={kind} onChange={(e) => setKind(e.target.value as "percent" | "fixed")}>
              <option value="percent">{t("Yüzde (%)", "Percent (%)")}</option>
              <option value="fixed">{t(`Sabit tutar (${currency})`, `Fixed amount (${currency})`)}</option>
            </select>
          </label>
          <label>
            <span>{kind === "percent" ? t("İndirim %", "Percent off") : t(`İndirim (${currency})`, `Amount off (${currency})`)}</span>
            <input className="fm-input" value={value} inputMode="decimal" required
              onChange={(e) => setValue(e.target.value.replace(/[^0-9.,]/g, ""))} />
          </label>
          <label>
            <span>{t(`En az sipariş (${currency})`, `Minimum order (${currency})`)}</span>
            <input className="fm-input" value={min} inputMode="decimal" placeholder="0"
              onChange={(e) => setMin(e.target.value.replace(/[^0-9.,]/g, ""))} />
          </label>
          <label>
            <span>{t("En çok kullanım", "Max uses")}</span>
            <input className="fm-input" value={uses} inputMode="numeric" placeholder={t("Sınırsız", "Unlimited")}
              onChange={(e) => setUses(e.target.value.replace(/\D/g, ""))} />
          </label>
          <label>
            <span>{t("Son gün", "Last day")}</span>
            <input className="fm-input" type="date" value={until} onChange={(e) => setUntil(e.target.value)} />
          </label>
          <button className="fm-primary" disabled={busy}>{t("Kod oluştur", "Create code")}</button>
        </form>

        {codes && codes.length === 0 && <p className="mo-hint">{t("Henüz kod yok.", "No codes yet.")}</p>}
        {codes && codes.length > 0 && (
          <ul className="od-list">
            {codes.map((c) => (
              <li key={c.id} data-off={!c.active}>
                <div>
                  <b>{c.code}</b>
                  <span>
                    {c.kind === "percent" ? `%${c.value}` : `${fmt(c.value)} ${currency}`} {t("indirim", "off")}
                    {c.min_cents > 0 && ` · ${t("en az", "min")} ${fmt(c.min_cents)}`}
                    {c.expires_at && ` · ${t("son gün", "until")} ${new Date(c.expires_at).toLocaleDateString()}`}
                  </span>
                </div>
                <small>
                  {c.uses}
                  {c.max_uses ? ` / ${c.max_uses}` : ""} {t("kullanım", "used")}
                </small>
                <label className="ex-switch mo-mini">
                  <input type="checkbox" role="switch" checked={c.active} disabled={busy} aria-label={c.code}
                    onChange={(e) => void call(`/api/kitchen/discounts/${c.id}`, "PATCH", { active: e.target.checked })} />
                  <span aria-hidden />
                </label>
                <button className="fm-ghost" disabled={busy}
                  onClick={() => window.confirm(t(`${c.code} kodu silinsin mi?`, `Delete code ${c.code}?`)) && void call(`/api/kitchen/discounts/${c.id}`, "DELETE")}>
                  {t("Sil", "Delete")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="fm-card ex-feature od">
        <header className="ex-head">
          <div>
            <h2>{t("Telefon siparişleri ve iadeler", "Phone orders and refunds")}</h2>
            <p className="fm-help">
              {t(
                "Son 14 günün telefon siparişleri. İade burada kayıt altına alınır; parayı müşteriye siz geri ödersiniz (alocup parayı tutmaz).",
                "Phone orders from the last 14 days. A refund is recorded here; you pay the money back yourself (alocup never holds it).",
              )}
            </p>
          </div>
        </header>

        {orders && orders.length === 0 && <p className="mo-hint">{t("Son günlerde telefon siparişi yok.", "No phone orders in the last days.")}</p>}
        {orders && orders.length > 0 && (
          <ul className="od-orders">
            {orders.map((o) => {
              const left = o.total_cents - o.refunded_cents;
              return (
                <li key={o.order_id}>
                  <div className="od-top">
                    <b>#{o.order_number}</b>
                    <span>{day(o.created_at)}</span>
                    <em data-s={o.status}>{o.status}</em>
                    <strong>{fmt(o.total_cents)} {currency}</strong>
                  </div>
                  <p className="od-lines">{o.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}</p>
                  <p className="od-meta">
                    {o.customer_name && <span>{o.customer_name}</span>}
                    {o.phone && <span dir="ltr">{o.phone}{o.phone_verified ? " ✓" : ""}</span>}
                    {o.discount_cents > 0 && <span>{o.discount_code} −{fmt(o.discount_cents)}</span>}
                    {o.tip_cents > 0 && <span>{t("bahşiş", "tip")} {fmt(o.tip_cents)}</span>}
                    {o.scheduled_for && <span>{t("saat", "for")} {new Date(o.scheduled_for).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>}
                    {o.accept_state === "declined" && <span>{t("reddedildi", "declined")}</span>}
                  </p>
                  {o.refunds.map((r) => (
                    <p key={r.id} className="od-refund">
                      {t("İade", "Refunded")} {fmt(r.amount_cents)} {currency} · {day(r.created_at)}{r.reason && ` · ${r.reason}`}
                    </p>
                  ))}
                  {left > 0 && open !== o.order_id && (
                    <button className="fm-ghost" onClick={() => { setOpen(o.order_id); setAmount(""); setReason(""); }}>
                      {t("İade et", "Refund")}
                    </button>
                  )}
                  {left <= 0 && <p className="od-done">{t("Tamamen iade edildi", "Fully refunded")}</p>}
                  {open === o.order_id && (
                    <div className="od-refundForm">
                      <label>
                        <span>{t(`Tutar (${currency}, en fazla ${fmt(left)})`, `Amount (${currency}, at most ${fmt(left)})`)}</span>
                        <input className="fm-input" value={amount} inputMode="decimal"
                          onChange={(e) => setAmount(e.target.value.replace(/[^0-9.,]/g, ""))} />
                      </label>
                      <label>
                        <span>{t("Neden (isteğe bağlı)", "Reason (optional)")}</span>
                        <input className="fm-input" value={reason} maxLength={120} onChange={(e) => setReason(e.target.value)} />
                      </label>
                      <div className="od-btns">
                        <button className="fm-primary" disabled={busy || toCents(amount) <= 0 || toCents(amount) > left}
                          onClick={() => void refund(o, false)}>
                          {t("Kısmi iade", "Refund this amount")}
                        </button>
                        <button className="fm-ghost" disabled={busy}
                          onClick={() => window.confirm(t(`${fmt(left)} ${currency} tamamen iade edilsin mi?`, `Refund the full remaining ${fmt(left)} ${currency}?`)) && void refund(o, true)}>
                          {t(`Tamamını iade et (${fmt(left)})`, `Refund all (${fmt(left)})`)}
                        </button>
                        <button className="fm-ghost" onClick={() => setOpen(null)}>{t("Vazgeç", "Cancel")}</button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
