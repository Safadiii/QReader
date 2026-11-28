"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import "./forms.css";
import "./billing.css";
import { useLang } from "@/lib/i18n";
import { CURRENCY, PRICES, SUPPORT, type PlanId } from "@/lib/site";
import { HOME_COPY } from "@/components/site/alocup/copy";
import { daysLeft, usePlan } from "./usePlan";

const ORDER: PlanId[] = ["free", "basic", "pro", "custom"];
const PAID = new Set<PlanId>(["basic", "pro", "custom"]);

/**
 * Plan and billing. Plans, prices and features are the website's (lib/site.ts + the homepage copy).
 * Online payment is not connected yet: an owner asks for a plan, the alocup team confirms and sets it.
 * Nothing here unlocks a paid plan from the browser.
 */
export function BillingView() {
  const { t, lang } = useLang();
  const params = useSearchParams();
  const { plan, setPlan } = usePlan();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const copy = HOME_COPY[lang].pricing;
  const asked = params.get("plan") as PlanId | null;
  const highlight = asked && PAID.has(asked) ? asked : null;
  const money = (n: number) => `${n.toLocaleString("tr-TR")} ${CURRENCY}`;

  const request = async (id: PlanId | null) => {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/plan/request", {
      method: id ? "POST" : "DELETE",
      headers: { "Content-Type": "application/json" },
      body: id ? JSON.stringify({ plan: id }) : undefined,
    }).catch(() => null);
    const body = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) setPlan(body);
    else setError(body.error ?? t("Kaydedilemedi.", "Could not save."));
    setBusy(false);
  };

  const name = (id: PlanId) => copy.plans[id].name;
  const source = plan
    ? {
        comp: t("alocup ekibi tarafından tanımlandı", "Given by the alocup team", "ممنوحة من فريق alocup"),
        trial: t(`Pro deneme · ${daysLeft(plan.trial_ends_at)} gün kaldı`, `Pro trial · ${daysLeft(plan.trial_ends_at)} days left`, `تجربة برو · بقي ${daysLeft(plan.trial_ends_at)} يوماً`),
        paid: t("Ücretli plan", "Paid plan", "خطة مدفوعة"),
        free: t("Ücretsiz plan", "Free plan", "الخطة المجانية"),
      }[plan.source]
    : "";

  const meter = (used: number, limit: number | null, label: string) => (
    <div className="bl-meter">
      <div className="bl-meterTop">
        <span>{label}</span>
        <b dir="ltr">
          {used}
          {limit !== null ? ` / ${limit}` : ""}
        </b>
      </div>
      {limit !== null ? (
        <span className="bl-bar" data-full={used >= limit}>
          <span style={{ width: `${Math.min(100, Math.round((used / Math.max(limit, 1)) * 100))}%` }} />
        </span>
      ) : (
        <small>{t("Sınırsız", "Unlimited", "غير محدود")}</small>
      )}
    </div>
  );

  return (
    <main className="fm-page bl-page" data-wide="true">
      <h1 className="fm-title">{t("Plan ve fatura", "Plan & billing", "الخطة والفوترة")}</h1>
      <p className="fm-sub">
        {t("Planınız, bu ayki kullanımınız ve plan değişikliği.", "Your plan, this month's usage, and changing plan.", "خطتك واستخدامك هذا الشهر وتغيير الخطة.")}
      </p>

      {error && <div className="fm-notice">{error}</div>}

      {plan && (
        <section className="fm-card bl-current">
          <div className="bl-now">
            <span className="bl-kicker">{t("Şu anki plan", "Current plan", "الخطة الحالية")}</span>
            <b className="bl-planname">{name(plan.plan)}</b>
            <span className="bl-source" data-source={plan.source}>
              {source}
            </span>
            {plan.source === "trial" && (
              <p className="fm-help">
                {t(
                  `Deneme bitince ${name(plan.stored_plan)} planına geçersiniz. Ayarlarınız silinmez; Pro özellikleri misafirler için kapanır.`,
                  `When the trial ends you move to ${name(plan.stored_plan)}. Your settings are kept; Pro features switch off for guests.`,
                  `عند انتهاء التجربة تنتقل إلى خطة ${name(plan.stored_plan)}. تبقى إعداداتك محفوظة، وتتوقف ميزات برو للضيوف.`,
                )}
              </p>
            )}
          </div>
          <div className="bl-usage" aria-label={t("Bu ayki kullanım", "This month's usage", "استخدام هذا الشهر")}>
            {meter(plan.usage.orders_this_month, plan.usage.orders_limit, t("Bu ayki siparişler", "Orders this month", "طلبات هذا الشهر"))}
            {meter(plan.usage.staff, plan.usage.staff_limit, t("Personel hesapları", "Staff accounts", "حسابات الموظفين"))}
            <div className="bl-meter">
              <div className="bl-meterTop">
                <span>{t("Şubeler", "Branches", "الفروع")}</span>
                <b dir="ltr">{plan.usage.branches}</b>
              </div>
              <small>{t("Şube başına fiyatlandırılır", "Priced per branch", "يُسعَّر لكل فرع")}</small>
            </div>
          </div>
        </section>
      )}

      {plan?.requested && (
        <section className="fm-card bl-request" role="status">
          <b>
            {t(`${name(plan.requested)} planı istendi`, `You asked for ${name(plan.requested)}`, `طلبت خطة ${name(plan.requested)}`)}
          </b>
          <p className="fm-help">
            {t(
              "Online ödeme henüz bağlı değil. alocup ekibi sizinle iletişime geçip planı ve ödemeyi onaylayacak; o zamana kadar planınız değişmez.",
              "Online payment isn't connected yet. The alocup team will contact you to confirm the plan and payment; until then your plan stays as it is.",
              "الدفع الإلكتروني غير مربوط بعد. سيتواصل معك فريق alocup لتأكيد الخطة والدفع؛ وحتى ذلك الحين تبقى خطتك كما هي.",
            )}
          </p>
          <div>
            <button type="button" className="fm-ghost" disabled={busy} onClick={() => void request(null)}>
              {t("İsteği geri al", "Withdraw request", "سحب الطلب")}
            </button>
          </div>
        </section>
      )}

      <section className="bl-plans" aria-label={t("Planlar", "Plans", "الخطط")}>
        {ORDER.map((id) => {
          const p = copy.plans[id];
          const price = PRICES[id];
          const isCurrent = plan?.plan === id;
          const isHighlight = highlight === id;
          return (
            <article key={id} className="bl-plan" data-current={isCurrent} data-highlight={isHighlight}>
              <div className="bl-planhead">
                <h2>{p.name}</h2>
                {isCurrent && <span className="bl-tag">{t("Şu an", "Current", "الحالية")}</span>}
                {!isCurrent && isHighlight && <span className="bl-tag" data-kind="picked">{t("Seçtiğiniz", "Your pick", "اختيارك")}</span>}
              </div>
              <p className="bl-price">
                {price === null ? copy.custom : price === 0 ? copy.free : <span dir="ltr">{money(price)}</span>}
                {price !== null && price > 0 && <small>{copy.perMonth}</small>}
              </p>
              <p className="bl-tagline">{p.tag}</p>
              <ul>
                {p.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              {PAID.has(id) && !isCurrent && (
                <button
                  type="button"
                  className={isHighlight ? "fm-primary" : "fm-ghost"}
                  disabled={busy || plan?.requested === id}
                  onClick={() => void request(id)}
                >
                  {plan?.requested === id ? t("İstendi", "Requested", "تم الطلب") : t("Bu planı iste", "Ask for this plan", "اطلب هذه الخطة")}
                </button>
              )}
            </article>
          );
        })}
      </section>

      <p className="fm-help bl-foot">
        {t(
          "Fiyatlar şube başına aylıktır, KDV dahildir. Sorularınız için: ",
          "Prices are per branch per month, tax included. Questions: ",
          "الأسعار شهرية لكل فرع وشاملة الضريبة. للاستفسار: ",
        )}
        <a href={`mailto:${SUPPORT.email}?subject=alocup%20plan`} dir="ltr">
          {SUPPORT.email}
        </a>
      </p>
    </main>
  );
}
