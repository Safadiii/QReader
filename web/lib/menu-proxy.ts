import "server-only";
import { backend } from "@/lib/backend";
import { readPosterToken } from "@/lib/poster";
import { clientKey, limiter } from "@/lib/ratelimit";

const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

/**
 * A guest's request from the public menu, passed to the café the menu link belongs to.
 * `max` hits per `windowMs` for each guest and café; the body is built by `build`, so the backend only
 * ever sees the fields we name (and short ones).
 */
export function menuPost(path: string, max: number, windowMs: number, build: (b: Record<string, unknown>) => unknown) {
  const tooMany = limiter(max, windowMs);
  return async (request: Request, ctx: { params: Promise<{ token: string }> }) => {
    const { token } = await ctx.params;
    const storeId = readPosterToken(token);
    if (!storeId) return Response.json({ detail: "This menu link isn't valid." }, { status: 404, headers });
    if (tooMany(`${clientKey(request)}:${storeId}`)) {
      return Response.json({ detail: "Too many tries. Please wait a little." }, { status: 429, headers });
    }
    const b = await request.json().catch(() => null);
    if (!b || typeof b !== "object") return Response.json({ detail: "Invalid request." }, { status: 422, headers });
    try {
      const res = await backend(`/stores/${storeId}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(build(b as Record<string, unknown>)),
      });
      return Response.json(await res.json().catch(() => ({})), { status: res.status, headers });
    } catch {
      return Response.json({ detail: "Can't reach the café right now." }, { status: 502, headers });
    }
  };
}

export const str = (v: unknown, max: number) => String(v ?? "").slice(0, max);
export const cents = (v: unknown) => Math.max(0, Math.min(10_000_000, Math.round(Number(v) || 0)));
export const cartLines = (v: unknown) =>
  (Array.isArray(v) ? v : []).slice(0, 40).map((l: Record<string, unknown>) => ({
    choices: l.choices ?? [],
    item_id: String(l.item_id ?? ""),
    qty: Math.max(1, Math.min(20, Math.round(Number(l.qty) || 1))),
  }));
