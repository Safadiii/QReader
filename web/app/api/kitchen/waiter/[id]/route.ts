import { isUuid } from "@/lib/backend";
import { storeProxy } from "@/lib/store-proxy";

/** A waiter went to the table: the call is done. */
export async function POST(request: Request, ctx: RouteContext<"/api/kitchen/waiter/[id]">) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return Response.json({ error: "Invalid request." }, { status: 422 });
  return storeProxy(request, "staff", `/waiter-calls/${id}/done`, { method: "POST" });
}
