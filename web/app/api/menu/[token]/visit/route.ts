import { menuPost } from "@/lib/menu-proxy";

export const POST = menuPost("/menu/visit", 60, 60_000, b => ({visitor:b.visitor}));
