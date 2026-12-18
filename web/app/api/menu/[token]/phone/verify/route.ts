import { menuPost, str } from "@/lib/menu-proxy";

/** Checks the code and returns a short-lived proof to send with the order. */
export const POST = menuPost("/menu/phone/verify", 15, 10 * 60_000, (b) => ({
  phone: str(b.phone, 24),
  code: str(b.code, 8),
}));
