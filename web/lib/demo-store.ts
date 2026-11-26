import "server-only";

/** The try-it demo's orders: in memory only, gone after a couple of hours. Nothing here touches real stores. */
export type DemoOrder = { id: string; num: number; shop: string; ready: boolean; seen: boolean; at: number };

const g = globalThis as unknown as { __demoOrders?: Map<string, DemoOrder>; __demoNum?: number };
const orders = (g.__demoOrders ??= new Map());
const TTL = 2 * 60 * 60 * 1000;

function sweep() {
  const now = Date.now();
  for (const [id, o] of orders) if (now - o.at > TTL) orders.delete(id);
  while (orders.size > 400) orders.delete(orders.keys().next().value as string);
}

export function createDemo(shop: string): DemoOrder {
  sweep();
  g.__demoNum = ((g.__demoNum ?? 1040) % 1999) + 1;
  const id = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => (b % 36).toString(36)).join("");
  const o = { id, num: g.__demoNum, shop, ready: false, seen: false, at: Date.now() };
  orders.set(id, o);
  return o;
}

export const getDemo = (id: string) => orders.get(id);
