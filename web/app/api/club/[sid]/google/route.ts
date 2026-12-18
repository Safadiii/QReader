import { backend, isUuid } from "@/lib/backend";
import { cardSecret } from "@/lib/card-cookie";
import { googleSaveUrl } from "@/lib/wallet";
import { limiter, clientKey } from "@/lib/ratelimit";
const limit = limiter(8, 60000);
export async function GET(
  req: Request,
  ctx: RouteContext<"/api/club/[sid]/google">,
) {
  const { sid } = await ctx.params;
  const device = cardSecret(req, null);
  if (!device || !isUuid(sid)) return new Response(null, { status: 403 });
  if (limit(clientKey(req))) return new Response(null, { status: 429 });
  try {
    const result = await backend("/club/" + sid, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ device }),
    });
    if (!result.ok) return new Response(null, { status: result.status });
    const member = await result.json();
    if (!member.google) return new Response(null, { status: 503 });
    const url = await googleSaveUrl({ storeId: sid, code: member.code });
    return new Response(null, {
      status: 303,
      headers: {
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        Location: url,
      },
    });
  } catch {
    return new Response("Google Wallet unavailable", { status: 502 });
  }
}
