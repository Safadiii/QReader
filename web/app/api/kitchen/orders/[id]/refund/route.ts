import { isUuid } from "@/lib/backend";
import { storeProxy } from "@/lib/store-proxy";

/** A manager records a refund: { full } or { amount_cents }, and a reason. */
export async function POST(request: Request, ctx: RouteContext<"/api/kitchen/orders/[id]/refund">) {
  const { id } = await ctx.params;
  const b = await request.json().catch(() => null);
  if (!isUuid(id) || !b) return Response.json({ error: "Invalid request." }, { status: 422 });
  const amount = Math.round(Number(b.amount_cents));
  return storeProxy(request, "manager", `/orders/${id}/refund`, {
    method: "POST",
    body: {
      full: Boolean(b.full),
      amount_cents: Number.isFinite(amount) && amount > 0 ? amount : null,
      reason: String(b.reason ?? "").slice(0, 120),
    },
  });
}
