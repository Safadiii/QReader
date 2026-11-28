import { storeProxy } from "@/lib/store-proxy";

/** The owner's setup guide: what is really set up, and what was skipped or hidden. */
export async function GET(request: Request) {
  return storeProxy(request, "manager", "/setup");
}

export async function PUT(request: Request) {
  const body = await request.json().catch(() => ({}));
  const pick = (k: string) => (typeof body?.[k] === "string" ? body[k] : undefined);
  return storeProxy(request, "manager", "/setup", {
    method: "PUT",
    body: { skip: pick("skip"), unskip: pick("unskip"), confirm: pick("confirm"), hidden: typeof body?.hidden === "boolean" ? body.hidden : undefined },
  });
}
