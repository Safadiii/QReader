import { menuPost, str } from "@/lib/menu-proxy";

/** Sends the guest a WhatsApp code to prove their number. */
export const POST = menuPost("/menu/phone/code", 5, 10 * 60_000, (b) => ({ phone: str(b.phone, 24) }));
