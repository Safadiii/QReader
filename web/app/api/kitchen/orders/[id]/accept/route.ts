import { isUuid } from "@/lib/backend";
import { storeProxy } from "@/lib/store-proxy";

/** Staff accept a phone order that was waiting for an answer. */
export async function POST(request: Request, ctx: RouteContext<"/api/kitchen/orders/[id]/accept">) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return Response.json({ error: "Invalid request." }, { status: 422 });
  return storeProxy(request, "staff", `/orders/${id}/accept`, { method: "POST" });
}
