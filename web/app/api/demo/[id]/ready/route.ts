import { backend, isUuid, type BackendOrder } from "@/lib/backend";
import { clientKey, limiter } from "@/lib/ratelimit";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const tooMany = limiter(60, 60 * 60 * 1000);

/** Marks a demo order Ready, standing in for the café's dashboard. Demo café orders only. */
export async function POST(request: Request, ctx: RouteContext<"/api/demo/[id]/ready">) {
  const store = process.env.DEMO_STORE_ID;
  if (!store) return json({ error: "The demo is not switched on." }, 404);
  if (tooMany(clientKey(request))) return json({ error: "Too many requests." }, 429);
  const { id } = await ctx.params;
  if (!isUuid(id)) return json({ error: "Invalid request." }, 422);
  try {
    const found = await backend(`/orders/${id}`);
    if (!found.ok) return json({ error: "Order not found." }, 404);
    let order = (await found.json()) as BackendOrder & { store_id: string };
    if (order.store_id !== store) return json({ error: "Order not found." }, 404);

    // pending -> preparing -> ready; anything further along is left alone.
    for (const [from, to] of [["pending", "preparing"], ["preparing", "ready"]] as const) {
      if (order.status !== from) continue;
      const res = await backend(`/orders/${id}/status?store_id=${store}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: to }),
      });
      if (!res.ok) return json({ error: "Could not update the order." }, 502);
      order = (await res.json()) as BackendOrder & { store_id: string };
    }
    return json({ status: order.status });
  } catch {
    return json({ error: "Backend unreachable." }, 502);
  }
}
