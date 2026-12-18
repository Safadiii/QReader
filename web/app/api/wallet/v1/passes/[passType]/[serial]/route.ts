import { backend } from "@/lib/backend";
import { applePass, appleWalletReady, passTokenOk, siteOrigin, walletBalance, type WalletCard } from "@/lib/wallet";

const headers = { "Cache-Control": "no-store" };

/** Apple Wallet: the newest version of one pass, built from the card as it stands now. */
export async function GET(request: Request, ctx: RouteContext<"/api/wallet/v1/passes/[passType]/[serial]">) {
  const { passType, serial } = await ctx.params;
  if (!appleWalletReady() || passType !== process.env.APPLE_WALLET_PASS_TYPE_ID?.trim())
    return new Response(null, { status: 404, headers });
  if (!passTokenOk(request, serial)) return new Response(null, { status: 401, headers });

  let state;
  try {
    const res = await backend(`/wallet/cards/${encodeURIComponent(serial)}`);
    if (res.status === 404) return new Response(null, { status: 404, headers });
    if (!res.ok) return new Response(null, { status: 502, headers });
    state = await res.json();
  } catch {
    return new Response(null, { status: 502, headers });
  }

  // Nothing new since the copy the phone has: Apple expects 304 and stops there.
  const changed = Math.floor(Number(state.changed_at) || 0);
  const since = Date.parse(request.headers.get("if-modified-since") ?? "");
  if (changed && Number.isFinite(since) && changed * 1000 < since) return new Response(null, { status: 304, headers });

  const card: WalletCard = {
    ...walletBalance(state),
    storeId: String(state.store_id),
    storeName: String(state.store_name),
    code: String(state.code),
    stamps: Number(state.stamps) || 0,
    pending: Number(state.pending) || 0,
    goal: Number(state.goal) || 10,
    rewardName: String(state.reward_name || "Free coffee"),
    rewardReady: !!state.reward_ready,
    lang: state.lang === "en" ? "en" : "tr",
  };
  try {
    const file = await applePass(card, siteOrigin(request));
    return new Response(new Uint8Array(file), {
      headers: {
        ...headers,
        "Content-Type": "application/vnd.apple.pkpass",
        ...(changed ? { "Last-Modified": new Date(changed * 1000).toUTCString() } : {}),
      },
    });
  } catch (e) {
    console.error("wallet pass refresh failed", e);
    return new Response(null, { status: 500, headers });
  }
}
