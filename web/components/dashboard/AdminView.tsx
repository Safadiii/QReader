"use client";

import { useCallback, useEffect, useState } from "react";
import "./forms.css";
import "./billing.css";
import { useLang } from "@/lib/i18n";
import { daysLeft, type PlanId, type PlanState } from "./usePlan";

type Cafe = PlanState & {
  store_id: string;
  name: string;
  owner: string | null;
  owner_phone: string | null;
  created_at: string;
  wallet_design_requested_at: string | null;
  wallet_design_note: string | null;
};

const PLANS: PlanId[] = ["free", "basic", "pro", "custom"];

/**
 * The alocup team's controls: every café, its plan, and buttons to give or stop access.
 * Only people listed in ALOCUP_ADMIN_PHONES (backend) can load or change this; the backend checks.
 */
export function AdminView() {
  const { t } = useLang();
  const [cafes, setCafes] = useState<Cafe[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/stores", { cache: "no-store" }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) setCafes(body.stores);
    else setError(res?.status === 403 ? t("Bu sayfa sadece alocup ekibi için.", "This page is for the alocup team only.", "هذه الصفحة لفريق alocup فقط.") : (body.error ?? "…"));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t only changes the wording
  }, []);

  useEffect(() => {
    const id = setTimeout(() => void load(), 0);
    return () => clearTimeout(id);
  }, [load]);

  const set = async (cafe: Cafe, change: { plan: PlanId; comp: boolean; trialDays?: number | null }, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(cafe.store_id);
    setError(null);
    const res = await fetch(`/api/admin/stores/${cafe.store_id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: change.plan, comp: change.comp, trialDays: change.trialDays ?? null }),
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) setCafes((list) => list?.map((c) => (c.store_id === cafe.store_id ? body.store : c)) ?? null);
    else setError(body.error ?? t("Kaydedilemedi.", "Could not save."));
    setBusy(null);
  };

  const designDone = async (cafe: Cafe) => {
    setBusy(cafe.store_id);
    const res = await fetch(`/api/admin/stores/${cafe.store_id}/wallet-design`, { method: "DELETE" }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) setCafes((list) => list?.map((c) => (c.store_id === cafe.store_id ? body.store : c)) ?? null);
    else setError(body.error ?? t("Kaydedilemedi.", "Could not save."));
    setBusy(null);
  };

  const planName = (id: PlanId) => ({ free: t("Ücretsiz", "Free", "مجاني"), basic: t("Temel", "Basic", "الأساسية"), pro: "Pro", custom: t("Zincir", "Chains", "السلاسل") })[id];
  const sourceName = (c: Cafe) =>
    ({
      comp: t("Hediye (ücretsiz)", "Given free", "ممنوحة مجاناً"),
      trial: t(`Deneme · ${daysLeft(c.trial_ends_at)} gün`, `Trial · ${daysLeft(c.trial_ends_at)} days`, `تجربة · ${daysLeft(c.trial_ends_at)} يوماً`),
      paid: t("Ücretli", "Paid", "مدفوعة"),
      free: t("Ücretsiz", "Free", "مجاني"),
    })[c.source];

  // Cafés that asked for something come first, so a request is never buried in the list.
  const asked = (c: Cafe) => (c.requested || c.wallet_design_requested_at ? 0 : 1);
  const shown = cafes
    ?.filter((c) => `${c.name} ${c.owner ?? ""} ${c.owner_phone ?? ""}`.toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => asked(a) - asked(b));

  return (
    <main className="fm-page" data-wide="true">
      <h1 className="fm-title">{t("Kafeler ve planlar", "Cafés & plans", "المقاهي والخطط")}</h1>
      <p className="fm-sub">
        {t(
          "alocup ekibi için. Bir kafeye tüm özellikleri ücretsiz verin, deneme başlatın ya da erişimi durdurun. Değişiklik anında geçerli olur.",
          "For the alocup team. Give a café every feature for free, start a trial, or stop access. Changes apply at once.",
          "لفريق alocup. امنح مقهى كل الميزات مجاناً، أو ابدأ تجربة، أو أوقف الوصول. تُطبَّق التغييرات فوراً.",
        )}
      </p>

      {error && <div className="fm-notice">{error}</div>}

      {cafes && (
        <label className="fm-field ad-search">
          <span>{t("Ara", "Search", "بحث")}</span>
          <input className="fm-input" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("Kafe, sahip veya telefon", "Café, owner or phone", "المقهى أو المالك أو الهاتف")} />
        </label>
      )}

      <div className="ad-list">
        {shown?.map((c) => (
          <section key={c.store_id} className="fm-card ad-cafe" aria-busy={busy === c.store_id}>
            <div className="ad-top">
              <div>
                <h2>{c.name}</h2>
                {/* The phone number is what this café signs in with: together with the name it says whose plan this is. */}
                <p className="ad-who">
                  <span className="ad-phone" dir="ltr">{c.owner_phone ?? "—"}</span>
                  <span className="fm-help">{c.owner ?? ""}</span>
                </p>
              </div>
              <div className="ad-plan">
                <b>{planName(c.plan)}</b>
                <span className="bl-source" data-source={c.source}>
                  {sourceName(c)}
                </span>
              </div>
            </div>

            <dl className="ad-facts">
              <div>
                <dt>{t("Bu ay sipariş", "Orders this month", "طلبات هذا الشهر")}</dt>
                <dd dir="ltr">{c.usage.orders_this_month}{c.usage.orders_limit !== null ? ` / ${c.usage.orders_limit}` : ""}</dd>
              </div>
              <div>
                <dt>{t("Personel", "Staff", "الموظفون")}</dt>
                <dd dir="ltr">{c.usage.staff}{c.usage.staff_limit !== null ? ` / ${c.usage.staff_limit}` : ""}</dd>
              </div>
              <div>
                <dt>{t("Şube", "Branches", "الفروع")}</dt>
                <dd dir="ltr">{c.usage.branches}</dd>
              </div>
              <div>
                <dt>{t("Kayıtlı plan", "Stored plan", "الخطة المحفوظة")}</dt>
                <dd>{planName(c.stored_plan)}</dd>
              </div>
              {c.requested && (
                <div className="ad-req">
                  <dt>{t("İstek", "Request", "طلب")}</dt>
                  <dd>{planName(c.requested)}</dd>
                </div>
              )}
              {c.wallet_design_requested_at && (
                <div className="ad-req">
                  <dt>{t("Wallet logo isteği", "Wallet logo request", "طلب شعار Wallet")}</dt>
                  <dd>{c.wallet_design_note || "—"}</dd>
                </div>
              )}
            </dl>

            <div className="ad-actions">
              <button type="button" className="fm-primary" disabled={busy !== null} onClick={() => void set(c, { plan: "pro", comp: true, trialDays: 0 })}>
                {t("Pro'yu ücretsiz ver", "Give Pro free", "امنح برو مجاناً")}
              </button>
              <button type="button" className="fm-ghost" disabled={busy !== null} onClick={() => void set(c, { plan: c.stored_plan, comp: false, trialDays: 14 })}>
                {t("14 gün Pro deneme", "14-day Pro trial", "تجربة برو 14 يوماً")}
              </button>
              {c.wallet_design_requested_at && (
                <button type="button" className="fm-ghost" disabled={busy !== null} onClick={() => void designDone(c)}>
                  {t("Wallet logosu hazır", "Wallet logo done", "شعار Wallet جاهز")}
                </button>
              )}
              {c.requested && (
                <button type="button" className="fm-ghost" disabled={busy !== null} onClick={() => void set(c, { plan: c.requested!, comp: false, trialDays: 0 }, t(`${c.name} (${c.owner_phone ?? "—"}) için ${planName(c.requested!)} planı onaylansın mı? Ödemenin geldiğinden emin olun.`, `Confirm ${planName(c.requested!)} for ${c.name} (${c.owner_phone ?? "—"})? Make sure their payment arrived.`, `تأكيد خطة ${planName(c.requested!)} لـ ${c.name} (${c.owner_phone ?? "—"})؟ تأكد من وصول الدفعة.`))}>
                  {t(`${planName(c.requested)} planını onayla (ödendi)`, `Confirm ${planName(c.requested)} (paid)`, `أكّد خطة ${planName(c.requested)} (مدفوعة)`)}
                </button>
              )}
              <button
                type="button"
                className="fm-ghost ad-stop"
                disabled={busy !== null}
                onClick={() =>
                  void set(
                    c,
                    { plan: "free", comp: false, trialDays: 0 },
                    t(`${c.name} (${c.owner_phone ?? "—"}) Ücretsiz plana geçsin mi? Ücretli özellikler misafirler için hemen kapanır.`, `Move ${c.name} (${c.owner_phone ?? "—"}) to Free? Paid features switch off for its guests at once.`, `نقل ${c.name} (${c.owner_phone ?? "—"}) إلى الخطة المجانية؟ ستتوقف الميزات المدفوعة لضيوفه فوراً.`),
                  )
                }
              >
                {t("Erişimi durdur (Ücretsiz)", "Stop access (Free)", "أوقف الوصول (مجاني)")}
              </button>
              <details className="ad-more">
                <summary>{t("Planı elle ayarla", "Set by hand", "اضبط يدوياً")}</summary>
                <ManualPlan cafe={c} disabled={busy !== null} onSave={(change) => void set(c, change)} planName={planName} />
              </details>
            </div>
          </section>
        ))}
        {shown && shown.length === 0 && <p className="fm-help">{t("Sonuç yok.", "No matches.", "لا نتائج.")}</p>}
      </div>
    </main>
  );
}

function ManualPlan({
  cafe,
  disabled,
  onSave,
  planName,
}: {
  cafe: Cafe;
  disabled: boolean;
  onSave: (change: { plan: PlanId; comp: boolean; trialDays: number | null }) => void;
  planName: (id: PlanId) => string;
}) {
  const { t } = useLang();
  const [plan, setPlan] = useState<PlanId>(cafe.stored_plan);
  const [comp, setComp] = useState(cafe.source === "comp");
  const [trial, setTrial] = useState("");
  return (
    <div className="ad-manual">
      <div className="fm-options" role="group" aria-label={t("Plan", "Plan", "الخطة")}>
        {PLANS.map((p) => (
          <button key={p} type="button" className="fm-option" aria-pressed={plan === p} onClick={() => setPlan(p)}>
            {planName(p)}
          </button>
        ))}
      </div>
      <label className="fm-check">
        <input type="checkbox" checked={comp} onChange={(e) => setComp(e.target.checked)} />
        {t("Ücretsiz ver (fatura yok)", "Give it free (no billing)", "امنحها مجاناً (بلا فوترة)")}
      </label>
      <label className="fm-field">
        <span>{t("Pro deneme günü (boş: değiştirme, 0: bitir)", "Pro trial days (empty: keep, 0: end)", "أيام تجربة برو (فارغ: إبقاء، 0: إنهاء)")}</span>
        <input className="fm-input" inputMode="numeric" dir="ltr" value={trial} onChange={(e) => setTrial(e.target.value.replace(/\D/g, "").slice(0, 2))} />
      </label>
      <div>
        <button type="button" className="fm-primary" disabled={disabled} onClick={() => onSave({ plan, comp, trialDays: trial === "" ? null : Number(trial) })}>
          {t("Kaydet", "Save")}
        </button>
      </div>
    </div>
  );
}
