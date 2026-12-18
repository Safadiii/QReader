import { cartLines, cents, menuPost, str } from "@/lib/menu-proxy";

/** The server's numbers for a cart: subtotal, discount, tip, total. */
export const POST = menuPost("/menu/quote", 90, 10 * 60_000, (b) => ({
  lines: cartLines(b.lines),
  discount_code: b.discount_code ? str(b.discount_code, 24) : null,
  tip_cents: cents(b.tip_cents),
}));
