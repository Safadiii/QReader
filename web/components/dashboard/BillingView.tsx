"use client";

import "./forms.css";
import { useLang } from "@/lib/i18n";
import { CURRENCY, PRICES, SUPPORT, type PlanId } from "@/lib/site";
import { COPY } from "@/lib/site-copy";

const ORDER: PlanId[] = ["free", "basic", "pro", "custom"];

/**
 * Billing. Online payment is not connected yet, so this shows the plans honestly and sends upgrades to a person.
 * Plan-specific limits and features will hang off the plan once it is stored per venue.
 */
export function BillingView() {
  const { t, lang } = useLang();
  const plans = COPY[lang === "en" ? "en" : "tr"].pricing.plans;
  const wa = SUPPORT.whatsapp.replace(/\D/g, "");
  const contact = wa ? `https://wa.me/${wa}` : `mailto:${SUPPORT.email}?subject=QReader%20plan`;
  return (
    <main className="fm-page">
      <h1 className="fm-title">{t("Faturalama", "Billing")}</h1>
      <p className="fm-sub">{t("Plan ve ödeme", "Plan and payment")}</p>

      <section className="fm-card">
        <h2>{t("Planlar", "Plans")}</h2>
        <p className="fm-help">
          {t(
            "Online ödeme henüz bağlı değil. Planını değiştirmek için bize yaz, hemen ayarlayalım.",
            "Online payment isn't connected yet. To change your plan, message us and we'll set it up.",
          )}
        </p>
        <ul className="bl-plans">
          {ORDER.map((id) => {
            const price = PRICES[id];
            return (
              <li key={id} data-free={id === "free"}>
                <div>
                  <b>{plans[id].name}</b>
                  <small>{plans[id].tag}</small>
                </div>
                <span>{price === null ? t("Özel", "Custom") : price === 0 ? t("Ücretsiz", "Free") : `${CURRENCY}${price.toLocaleString("tr-TR")} / ${t("ay", "mo")}`}</span>
                {id !== "free" && (
                  <a className="fm-ghost bl-btn" href={contact} target="_blank" rel="noreferrer">
                    {id === "custom" ? t("Bize yaz", "Talk to us") : t("Yükseltmek için yaz", "Message us to upgrade")}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
