import { backend } from "@/lib/backend";
import { cardSecret } from "@/lib/card-cookie";
import { clientKey, limiter } from "@/lib/ratelimit";
import { appleWalletReady, applePass, googleSaveUrl, googleWalletReady, siteOrigin, ticketCode, walletBalance, type WalletCard } from "@/lib/wallet";

const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
const tooMany = limiter(10, 60_000);

/**
 * "Add to Apple Wallet" / "Save to Google Wallet" for the stamp card of the phone that opened this order.
 * The card is found the same way the order page finds it: the order token plus this phone's card cookie.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/track/[token]/wallet/[kind]">) {
  const { token, kind } = await ctx.params;
  if (kind !== "apple" && kind !== "google") return Response.json({ error: "unknown" }, { status: 404, headers });
  if (tooMany(clientKey(request))) return Response.json({ error: "slow" }, { status: 429, headers });
  if (kind === "apple" ? !appleWalletReady() : !googleWalletReady())
    return Response.json({ error: "not_configured" }, { status: 503, headers });

  // The order page's link names the card in a signed ticket (Safari has no cookie for the app's card).
  // Without a ticket, fall back to the card of the browser that is asking.
  const ticket = ticketCode(new URL(request.url).searchParams.get("t"), token);
  const device = ticket ? null : cardSecret(request, null);
  if (!ticket && !device) return Response.json({ error: "no_card" }, { status: 422, headers });

  let card: WalletCard;
  try {
    const t = encodeURIComponent(token);
    if (ticket) {
      const orderRes = await backend(`/track/${t}`);
      if (!orderRes.ok) return Response.json({ error: "unavailable" }, { status: orderRes.status, headers });
      const order = await orderRes.json();
      const cardRes = await backend(`/wallet/cards/${encodeURIComponent(`${order.design?.store_id}-${ticket}`)}`);
      if (!cardRes.ok) return Response.json({ error: "no_card" }, { status: cardRes.status === 404 ? 404 : 502, headers });
      const s = await cardRes.json();
      card = {
        ...walletBalance(s),
        storeId: String(s.store_id),
        storeName: String(s.store_name),
        code: String(s.code),
        stamps: Number(s.stamps) || 0,
        pending: Number(s.pending) || 0,
        goal: Number(s.goal) || 10,
        rewardName: String(s.reward_name || "Free coffee"),
        rewardReady: !!s.reward_ready,
        lang: s.lang === "en" ? "en" : "tr",
      };
    } else {
      const [orderRes, cardRes] = await Promise.all([
        backend(`/track/${t}`),
        backend(`/track/${t}/loyalty`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ device }),
        }),
      ]);
      if (!orderRes.ok || !cardRes.ok) return Response.json({ error: "unavailable" }, { status: orderRes.ok ? cardRes.status : orderRes.status, headers });
      const order = await orderRes.json();
      const state = await cardRes.json();
      if (!state.enabled || !state.code) return Response.json({ error: "no_card" }, { status: 404, headers });
      card = {
        ...walletBalance(state),
        storeId: String(order.design?.store_id ?? "store"),
        storeName: String(order.store_name ?? "alocup"),
        code: String(state.code),
        stamps: Number(state.stamps) || 0,
        pending: Number(state.pending) || 0,
        goal: Number(state.goal) || 10,
        rewardName: String(state.reward_name || "Free coffee"),
        rewardReady: !!state.reward_ready,
        lang: order.design?.default_language === "en" ? "en" : "tr",
      };
    }
  } catch {
    return Response.json({ error: "unavailable" }, { status: 502, headers });
  }

  try {
    if (kind === "apple") {
      const file = await applePass(card, siteOrigin(request));
      return new Response(new Uint8Array(file), {
        headers: {
          ...headers,
          "Content-Type": "application/vnd.apple.pkpass",
          "Content-Disposition": `attachment; filename="alocup-${card.code}.pkpass"`,
        },
      });
    }
    const origin = siteOrigin(request);
    return Response.redirect(await googleSaveUrl(card, origin), 303);
  } catch (e) {
    console.error("wallet pass failed", e);
    return Response.json({ error: "pass_failed" }, { status: 500, headers });
  }
}
