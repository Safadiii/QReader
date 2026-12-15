import { reloadTo } from "@/lib/navigate";
import { isCustomerLanguage, type Language } from "@/lib/design";
/**
 * Where the customer-facing screen gets its data: this app's /api/display
 * route, which asks the backend for the store's newest order and its QR.
 */

export type DisplayOrder = {
  id: string;
  orderNumber: number;
  /** Unguessable token from `qr_codes.token`. Never the order id or number. */
  token: string;
  /** What the QR encodes: the customer's tracking page for this order. */
  trackingUrl: string;
  /** True once a customer has opened the tracking page. */
  scanned: boolean;
};

export type DisplayData = {
  order: DisplayOrder | null;
  /** The venue's saved language, even when no order is waiting. */
  default_language: Language | null;
};

/** The current order and venue language. Throws if offline. */
export async function fetchDisplayData(token?: string, includeLanguage = false): Promise<DisplayData> {
  // Opened from its link: the link is the key. Otherwise the staff member's sign-in is.
  const endpoint = token ? `/api/screen/${encodeURIComponent(token)}/data` : "/api/display";
  const res = await fetch(includeLanguage ? `${endpoint}?include_language=1` : endpoint, {
    cache: "no-store",
  });
  if (res.status === 401 && !token) reloadTo("/login?next=/display");
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Display request failed (${res.status})`);
  return {
    order: body.order ?? null,
    default_language: isCustomerLanguage(body.default_language) ? body.default_language : null,
  };
}

/** Keep the original helper for other callers. */
export async function fetchCurrentOrder(token?: string): Promise<DisplayOrder | null> {
  return (await fetchDisplayData(token)).order;
}

/** Reports a scan the way a customer's phone would (demo button). */
export async function simulateScan(token: string) {
  await fetch(`/api/track/${encodeURIComponent(token)}/scan`, { method: "POST" });
}
