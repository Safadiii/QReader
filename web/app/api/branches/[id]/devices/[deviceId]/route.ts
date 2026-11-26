import { backend, isUuid, staffAtLeast } from "@/lib/backend";
import { withLinks, type BackendBranch } from "@/lib/branches";
import { problem } from "@/lib/problem";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Remove a screen. Its link stops working at once. */
export async function DELETE(request: Request, ctx: RouteContext<"/api/branches/[id]/devices/[deviceId]">) {
  const { id, deviceId } = await ctx.params;
  if (!isUuid(id) || !isUuid(deviceId)) return json({ error: "Not found." }, 404);
  const auth = await staffAtLeast(request, "manager");
  if ("denied" in auth) return auth.denied;
  const { storeId, userId } = auth.member;
  try {
    const res = await backend(`/stores/${storeId}/branches/${id}/devices/${deviceId}?actor_id=${userId}`, { method: "DELETE" });
    if (!res.ok) return json({ error: await problem(res) }, res.status);
    return json({ branch: withLinks((await res.json()) as BackendBranch, request) });
  } catch {
    return json({ error: "Backend unreachable." }, 502);
  }
}
