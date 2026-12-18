import { backend } from "@/lib/backend";
import { clientKey, limiter } from "@/lib/ratelimit";

const limited = limiter(12, 60000);
export async function POST(request: Request, ctx: RouteContext<"/api/track/[token]/feedback">) {
  if (limited(clientKey(request))) return new Response(null, { status: 429 });
  const { token } = await ctx.params;
  const message = (await request.json().catch(() => null))?.message;
  if (typeof message !== "string" || !message.trim() || message.length > 500) return new Response(null, { status: 422 });
  try {
    const result = await backend("/track/" + encodeURIComponent(token) + "/feedback", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message }),
    });
    return Response.json({ ok: result.ok }, { status: result.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return new Response(null, { status: 502 });
  }
}
