import { backend } from "@/lib/backend";
import { clientKey, limiter } from "@/lib/ratelimit";

const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
const tooMany = limiter(6, 10 * 60_000);

/** The guest at a table taps "Call a waiter" on their order page. */
export async function POST(request: Request, ctx: RouteContext<"/api/track/[token]/waiter">) {
  const { token } = await ctx.params;
  if (tooMany(`${clientKey(request)}:${token.slice(0, 12)}`)) {
    return Response.json({ detail: "Too many tries. Please wait a little." }, { status: 429, headers });
  }
  try {
    const res = await backend(`/track/${encodeURIComponent(token)}/waiter?bill=${new URL(request.url).searchParams.get("bill")==="true"}`, { method: "POST" });
    return Response.json(await res.json().catch(() => ({})), { status: res.status, headers });
  } catch {
    return Response.json({ detail: "Backend unreachable." }, { status: 502, headers });
  }
}
