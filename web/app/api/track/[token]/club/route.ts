import { backend } from "@/lib/backend";
import { cardSecret, cardCookie } from "@/lib/card-cookie";
import { clientKey, limiter } from "@/lib/ratelimit";
const limited = limiter(30, 60000);
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/track/[token]/club">,
) {
  if (limited(clientKey(request))) return new Response(null, { status: 429 });
  const { token } = await ctx.params;
  if (!request.headers.get("content-type")?.startsWith("application/json") || request.headers.get("sec-fetch-site")==="cross-site") return new Response(null,{status:403});
  const b = await request.json().catch(()=>null);
  if(!b) return new Response(null,{status:422});
  const device = cardSecret(request, b.device);
  if (!device) return new Response(null, { status: 422 });
  const path=b.standalone && /^[a-f0-9-]{36}$/.test(token)?"/club/"+token:"/track/" + encodeURIComponent(token) + "/club";
  const r = await backend(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      device,
      consent: b.consent,
      birthday: b.birthday,
      open: b.open,
      subscription:b.subscription,disablePush:b.disablePush, approve:b.approve,
    }),
  });
  return Response.json(r.ok ? await r.json() : {}, {
    status: r.status,
    headers: { "Cache-Control": "no-store", ...(r.ok?{"Set-Cookie":cardCookie(device,request)}:{}) },
  });
}
