import { SIGN_IN, backend, staffSession } from "@/lib/backend";
import { problem } from "@/lib/problem";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Every café with its plan, for the alocup team. The backend checks the caller is an admin. */
export async function GET(request: Request) {
  const me = await staffSession(request);
  if (!me) return json(SIGN_IN, 401);
  try {
    const res = await backend(`/admin/stores?actor_id=${me.userId}`);
    if (!res.ok) return json({ error: await problem(res) }, res.status === 403 ? 403 : 502);
    return json({ stores: await res.json() });
  } catch {
    return json({ error: "Backend unreachable." }, 502);
  }
}
