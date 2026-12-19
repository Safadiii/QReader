/** Non-text facts of the website (plans, prices, contact). The words live in components/site/alocup/copy.ts. */

export const CURRENCY = "₺";

/**
 * The alocup app's number in the App Store, from App Store Connect. The App Clip comes first; while
 * this is empty the order page does not mention the app at all.
 */
export const APP_STORE_ID = "6845253531";

export type PlanId = "free" | "basic" | "pro" | "custom";
/** Monthly price per branch; null = custom quote. */
export const PRICES: Record<PlanId, number | null> = { free: 0, basic: 800, pro: 1600, custom: null };
/** What a year costs when paid up front: 10 months for 12 ("2 months free"); null = no yearly price. */
export const YEARLY_TOTAL: Record<PlanId, number | null> = { free: null, basic: 8000, pro: 16000, custom: null };
/** The same, spread per month (what the price card shows large). */
export const yearlyMonthly = (id: PlanId): number | null => (YEARLY_TOTAL[id] ? Math.round(YEARLY_TOTAL[id]! / 12) : null);
/** What a year saves against paying monthly. */
export const yearlySaving = (id: PlanId): number => {
  const m = PRICES[id], y = YEARLY_TOTAL[id];
  return m && y ? m * 12 - y : 0;
};
export const FEATURED: PlanId = "pro";

/** Sign-up keeps the plan picked on the website and its language (the dashboard opens in it). */
export const signupHref = (plan: string, lang?: string) => `/signup?plan=${plan}${lang ? `&lang=${lang}` : ""}&next=/dashboard`;

/**
 * Where a venue owner reaches us. The WhatsApp Business number comes from NEXT_PUBLIC_WHATSAPP_NUMBER
 * (digits with country code, e.g. "905321234567"). While it's empty every WhatsApp button stays hidden
 * and "Demo" falls back to email.
 */
export const SUPPORT = { whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "", phone: "", email: "hello@alocup.com" };

/** wa.me link with a ready-typed first message, or null while no number is set. */
export const waHref = (text: string) =>
  SUPPORT.whatsapp ? `https://wa.me/${SUPPORT.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(text)}` : null;

/** "Book a demo": WhatsApp when we have a number (what Turkish owners use), email otherwise. */
export const demoHref = (text: string, subject: string) =>
  waHref(text) ?? `mailto:${SUPPORT.email}?subject=${encodeURIComponent(subject)}`;

/** Social profiles for the footer. Leave a link empty until it exists: the icon shows but isn't clickable. */
export const SOCIAL = { instagram: "", tiktok: "" };

/**
 * The company behind alocup, shown on the contact page and in the distance sales agreement (Turkish payment
 * providers such as iyzico and the Consumer Law require the seller's identity). FILL THESE IN with the
 * registered details before applying: a field left empty is simply not shown.
 */
export const COMPANY = {
  name: "Faisal Alnajjar", // registered title (sole proprietor)
  taxOffice: "", // vergi dairesi
  taxNo: "", // vergi kimlik no / TCKN
  mersis: "", // optional
  address: "Ortabayir Mah. Dereboyu Cad. No:80 Daire:15", // full registered address
  phone: "+90 538 371 41 54",
};

/** Plan prices are shown in Turkish lira; true when the listed prices already include 20% VAT (KDV). */
export const PRICES_INCLUDE_VAT = true;
