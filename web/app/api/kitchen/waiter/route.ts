import { storeProxy } from "@/lib/store-proxy";

/** Tables waiting for a waiter right now. */
export async function GET(request: Request) {
  return storeProxy(request, "staff", "/waiter-calls");
}
