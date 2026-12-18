import { backend } from "@/lib/backend";
import { cardSecret } from "@/lib/card-cookie";
import { clientKey, limiter } from "@/lib/ratelimit";
const limited = limiter(30, 60000);
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/track/[token]/club">,
) {
  if (limited(clientKey(request))) return new Response(null, { status: 429 });
  const { token } = await ctx.params;
  const b = await request.json();
  const device = cardSecret(request, b.device);
  if (!device) return new Response(null, { status: 422 });
  const r = await backend("/track/" + encodeURIComponent(token) + "/club", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      device,
      consent: b.consent,
      birthday: b.birthday,
      open: b.open,
    }),
  });
  return Response.json(r.ok ? await r.json() : {}, {
    status: r.status,
    headers: { "Cache-Control": "no-store" },
  });
}
