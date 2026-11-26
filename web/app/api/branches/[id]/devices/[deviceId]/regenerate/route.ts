import { backend, isUuid, staffAtLeast } from "@/lib/backend";
import { withLinks, type BackendBranch } from "@/lib/branches";
import { problem } from "@/lib/problem";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** New link for a screen (lost iPad, leaked link). The old one stops working. */
export async function POST(request: Request, ctx: RouteContext<"/api/branches/[id]/devices/[deviceId]/regenerate">) {
  const { id, deviceId } = await ctx.params;
  if (!isUuid(id) || !isUuid(deviceId)) return json({ error: "Not found." }, 404);
  const auth = await staffAtLeast(request, "manager");
  if ("denied" in auth) return auth.denied;
  const { storeId, userId } = auth.member;
  try {
    const res = await backend(`/stores/${storeId}/branches/${id}/devices/${deviceId}/regenerate?actor_id=${userId}`, { method: "POST" });
    if (!res.ok) return json({ error: await problem(res) }, res.status);
    return json({ branch: withLinks((await res.json()) as BackendBranch, request) });
  } catch {
    return json({ error: "Backend unreachable." }, 502);
  }
}
