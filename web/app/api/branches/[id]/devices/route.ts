import { backend, isUuid, staffAtLeast } from "@/lib/backend";
import { withLinks, type BackendBranch } from "@/lib/branches";
import { problem } from "@/lib/problem";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Add a screen to a branch: { name, kind: "display" | "waiting" }. */
export async function POST(request: Request, ctx: RouteContext<"/api/branches/[id]/devices">) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return json({ error: "Not found." }, 404);
  const auth = await staffAtLeast(request, "manager");
  if ("denied" in auth) return auth.denied;
  const { storeId, userId } = auth.member;
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: "Send the screen details." }, 400);
  try {
    const res = await backend(`/stores/${storeId}/branches/${id}/devices?actor_id=${userId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: body.name, kind: body.kind }),
    });
    if (!res.ok) return json({ error: await problem(res) }, res.status);
    return json({ branch: withLinks((await res.json()) as BackendBranch, request) }, 201);
  } catch {
    return json({ error: "Backend unreachable." }, 502);
  }
}
