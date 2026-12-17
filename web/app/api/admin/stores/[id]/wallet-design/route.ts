import { SIGN_IN, backend, isUuid, staffSession } from "@/lib/backend";
import { problem } from "@/lib/problem";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The team designed this café's Wallet logo: close the request. Admins only (checked by the backend). */
export async function DELETE(request: Request, ctx: RouteContext<"/api/admin/stores/[id]/wallet-design">) {
  const me = await staffSession(request);
  if (!me) return json(SIGN_IN, 401);
  const { id } = await ctx.params;
  if (!isUuid(id)) return json({ error: "Not found" }, 404);
  try {
    const res = await backend(`/admin/stores/${id}/wallet-design?actor_id=${me.userId}`, { method: "DELETE" });
    if (!res.ok) return json({ error: await problem(res) }, [403, 404].includes(res.status) ? res.status : 502);
    return json({ store: await res.json() });
  } catch {
    return json({ error: "Backend unreachable." }, 502);
  }
}
