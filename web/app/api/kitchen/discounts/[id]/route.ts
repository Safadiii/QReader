import { isUuid } from "@/lib/backend";
import { storeProxy } from "@/lib/store-proxy";

/** Switch a code on or off: { active }. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/kitchen/discounts/[id]">) {
  const { id } = await ctx.params;
  const b = await request.json().catch(() => null);
  if (!isUuid(id) || !b) return Response.json({ error: "Invalid request." }, { status: 422 });
  return storeProxy(request, "manager", `/discounts/${id}`, { method: "PATCH", body: { active: Boolean(b.active) } });
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/kitchen/discounts/[id]">) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return Response.json({ error: "Invalid request." }, { status: 422 });
  return storeProxy(request, "manager", `/discounts/${id}`, { method: "DELETE" });
}
