import { backend, staffAtLeast } from "@/lib/backend";
import { withLinks, type BackendBranch } from "@/lib/branches";
import { problem } from "@/lib/problem";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The store's branches with their screens and links. Everyone signed in can read them (the orders page needs the names). */
export async function GET(request: Request) {
  const auth = await staffAtLeast(request, "staff");
  if ("denied" in auth) return auth.denied;
  const { storeId, userId } = auth.member;
  try {
    const res = await backend(`/stores/${storeId}/branches?actor_id=${userId}`);
    if (!res.ok) return json({ error: await problem(res) }, res.status);
    return json({ branches: ((await res.json()) as BackendBranch[]).map((b) => withLinks(b, request)) });
  } catch {
    return json({ error: "Backend unreachable." }, 502);
  }
}

/** Add a branch: { name, mode, whatsapp_number? }. */
export async function POST(request: Request) {
  const auth = await staffAtLeast(request, "manager");
  if ("denied" in auth) return auth.denied;
  const { storeId, userId } = auth.member;
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: "Send the branch details." }, 400);
  try {
    const res = await backend(`/stores/${storeId}/branches?actor_id=${userId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: body.name, mode: body.mode, whatsapp_number: body.whatsapp_number ?? null }),
    });
    if (!res.ok) return json({ error: await problem(res) }, res.status);
    return json({ branch: withLinks((await res.json()) as BackendBranch, request) }, 201);
  } catch {
    return json({ error: "Backend unreachable." }, 502);
  }
}
