import { menuPost, str } from "@/lib/menu-proxy";

/** A guest at a table asks for a waiter. */
export const POST = menuPost("/waiter", 6, 10 * 60_000, (b) => ({ bill:b.bill===true, branch_id: b.branch_id || null, table_label: str(b.table_label, 20) }));
