import { SIGN_IN, backend, isUuid, staffSession } from "@/lib/backend";
import { problem } from "@/lib/problem";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const PLANS = new Set(["free", "basic", "pro", "custom"]);

/** Set a café's plan: { plan, comp, trialDays? }. Admins only (checked by the backend). */
export async function PUT(request: Request, ctx: RouteContext<"/api/admin/stores/[id]">) {
  const me = await staffSession(request);
  if (!me) return json(SIGN_IN, 401);
  const { id } = await ctx.params;
  if (!isUuid(id)) return json({ error: "Not found" }, 404);
  const body = await request.json().catch(() => null);
  if (!PLANS.has(body?.plan) || typeof body?.comp !== "boolean") return json({ error: "Pick a plan." }, 422);
  const trial = body.trialDays === null || body.trialDays === undefined ? null : Number(body.trialDays);
  if (trial !== null && (!Number.isInteger(trial) || trial < 0 || trial > 90)) return json({ error: "Trial days: 0 to 90." }, 422);
  try {
    const res = await backend(`/admin/stores/${id}/plan?actor_id=${me.userId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: body.plan, comp: body.comp, trial_days: trial }),
    });
    if (!res.ok) return json({ error: await problem(res) }, [403, 404, 422].includes(res.status) ? res.status : 502);
    return json({ store: await res.json() });
  } catch {
    return json({ error: "Backend unreachable." }, 502);
  }
}
