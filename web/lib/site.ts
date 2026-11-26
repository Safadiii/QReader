/** Non-text facts of the marketing site. The words live in site-copy.ts. */

/**
 * Places shown in the "trusted by" strip. These names are SAMPLES so the strip has
 * something to show. Replace them with real customers as they join (add `logo: "/logos/x.svg"` to show a logo).
 */
export const TRUSTED: { name: string; logo?: string }[] = [
  { name: "Element Coffee" },
  { name: "Alhay Coffee" },
  { name: "Abo Ali Coffee" },
  { name: "Mavi Fincan" },
  { name: "Kuru Çekirdek" },
  { name: "Sahil Simit" },
  { name: "Lokanta Dört" },
  { name: "Karakoy Roast" },
  { name: "Bahçe Bistro" },
  { name: "Çay Evi 34" },
  { name: "Fırın No.7" },
  { name: "Street Wok" },
];

export const CURRENCY = "₺";

export type PlanId = "free" | "basic" | "pro" | "custom";
/** Monthly price per branch; null = custom quote. */
export const PRICES: Record<PlanId, number | null> = { free: 0, basic: 700, pro: 1300, custom: null };
export const FEATURED: PlanId = "pro";

export const signupHref = (plan: string) => `/signup?plan=${plan}&next=/dashboard`;
export const CONTACT = "mailto:hello@qreader.app?subject=QReader";

/** Where a venue owner reaches us for help. Fill these in when the real number is decided; empty hides the button. */
export const SUPPORT = { whatsapp: "", phone: "", email: "hello@qreader.app" };
