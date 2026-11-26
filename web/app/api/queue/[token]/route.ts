import { backend } from "@/lib/backend";
import { problem } from "@/lib/problem";
import { clientKey, limiter } from "@/lib/ratelimit";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const TOKEN = /^[\w-]{8,64}$/;
// A phone takes a number, not a hundred: stops someone flooding the queue with fake orders.
const tooMany = limiter(5, 10 * 60_000);

/** What the reception QR page needs: café name, branch name, how this branch serves. */
export async function GET(_request: Request, ctx: RouteContext<"/api/queue/[token]">) {
  const { token } = await ctx.params;
  if (!TOKEN.test(token)) return json({ error: "This link is no longer valid." }, 404);
  try {
    const res = await backend(`/branch-links/${encodeURIComponent(token)}`);
    if (!res.ok) return json({ error: "This link is no longer valid." }, 404);
    return json(await res.json());
  } catch {
    return json({ error: "Backend unreachable." }, 502);
  }
}

/** Take the next queue number. Returns the tracking token for the customer's page. */
export async function POST(request: Request, ctx: RouteContext<"/api/queue/[token]">) {
  const { token } = await ctx.params;
  if (!TOKEN.test(token)) return json({ error: "This link is no longer valid." }, 404);
  if (tooMany(`${token}:${clientKey(request)}`)) return json({ error: "Too many tries. Wait a few minutes." }, 429);
  try {
    const res = await backend(`/branch-links/${encodeURIComponent(token)}/queue`, { method: "POST" });
    if (!res.ok) return json({ error: await problem(res) }, res.status === 404 ? 404 : res.status);
    return json(await res.json(), 201);
  } catch {
    return json({ error: "Backend unreachable." }, 502);
  }
}
