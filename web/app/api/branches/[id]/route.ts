import { backend, isUuid, staffAtLeast } from "@/lib/backend";
import { withLinks, type BackendBranch } from "@/lib/branches";
import { problem } from "@/lib/problem";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Rename a branch or change how it serves customers. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/branches/[id]">) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return json({ error: "Not found." }, 404);
  const auth = await staffAtLeast(request, "manager");
  if ("denied" in auth) return auth.denied;
  const { storeId, userId } = auth.member;
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: "Send the branch details." }, 400);
  try {
    const res = await backend(`/stores/${storeId}/branches/${id}?actor_id=${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: body.name, mode: body.mode, whatsapp_number: body.whatsapp_number ?? null }),
    });
    if (!res.ok) return json({ error: await problem(res) }, res.status);
    return json({ branch: withLinks((await res.json()) as BackendBranch, request) });
  } catch {
    return json({ error: "Backend unreachable." }, 502);
  }
}

/** Remove a branch. Owner only. Its screens go with it; its orders stay. */
export async function DELETE(request: Request, ctx: RouteContext<"/api/branches/[id]">) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return json({ error: "Not found." }, 404);
  const auth = await staffAtLeast(request, "owner");
  if ("denied" in auth) return auth.denied;
  const { storeId, userId } = auth.member;
  try {
    const res = await backend(`/stores/${storeId}/branches/${id}?actor_id=${userId}`, { method: "DELETE" });
    if (!res.ok) return json({ error: await problem(res) }, res.status);
    return json({ ok: true });
  } catch {
    return json({ error: "Backend unreachable." }, 502);
  }
}
