import { backend } from "@/lib/backend";
import { cardCookie, cardSecret } from "@/lib/card-cookie";
import { clientKey, limiter } from "@/lib/ratelimit";
import { appleWalletReady, googleWalletReady, walletTicket } from "@/lib/wallet";

const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
const tooMany = limiter(30, 60_000);

/** The customer's phone opened its order: returns its stamp card (and counts this order's stamp). */
export async function POST(request: Request, ctx: RouteContext<"/api/track/[token]/loyalty">) {
  const { token } = await ctx.params;
  if (tooMany(clientKey(request))) return Response.json({ error: "slow" }, { status: 429, headers });
  const body = await request.json().catch(() => null);
  const device = cardSecret(request, body?.device);
  if (!device) return Response.json({ error: "invalid" }, { status: 422, headers });
  try {
    const res = await backend(`/track/${encodeURIComponent(token)}/loyalty`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ device }),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) return Response.json({ error: "unavailable" }, { status: res.status, headers });
    // `device` goes back so the page can refill its own copy if the browser wiped it.
    // `wallet` says which "Add to Wallet" buttons this server can serve.
    const wallet = { apple: appleWalletReady(), google: googleWalletReady() };
    // `walletTicket` makes the "Add to Wallet" link name this very card, whichever browser opens it.
    const ticket = wallet.apple || wallet.google ? (out.enabled && out.code ? walletTicket(token, String(out.code)) : "") : "";
    return Response.json({ ...out, device, wallet, ...(ticket ? { walletTicket: ticket } : {}) }, { headers: { ...headers, "Set-Cookie": cardCookie(device, request) } });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 502, headers });
  }
}
