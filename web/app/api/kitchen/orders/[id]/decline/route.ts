import { isUuid } from "@/lib/backend";
import { storeProxy } from "@/lib/store-proxy";

/** Staff turn a phone order down: { reason }. The guest's order is cancelled. */
export async function POST(request: Request, ctx: RouteContext<"/api/kitchen/orders/[id]/decline">) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return Response.json({ error: "Invalid request." }, { status: 422 });
  const b = await request.json().catch(() => ({}));
  return storeProxy(request, "staff", `/orders/${id}/decline`, {
    method: "POST",
    body: { reason: String(b?.reason ?? "").slice(0, 120) },
  });
}
