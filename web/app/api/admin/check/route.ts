import { backend, staffSession } from "@/lib/backend";

/** Whether the signed-in person is on the alocup team (ALOCUP_ADMIN_PHONES on the backend). */
export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  const me = await staffSession(request);
  if (!me) return Response.json({ admin: false }, { headers });
  try {
    const res = await backend(`/admin/check?actor_id=${me.userId}`);
    return Response.json(res.ok ? await res.json() : { admin: false }, { headers });
  } catch {
    return Response.json({ admin: false }, { headers });
  }
}
