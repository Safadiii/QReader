import { storeProxy } from "@/lib/store-proxy";

/** The café's request for the alocup team to design its Apple Wallet logo (Pro and Custom plans). */
export async function GET(request: Request) {
  return storeProxy(request, "staff", "/wallet-design");
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const note = typeof body?.note === "string" ? body.note.slice(0, 500) : "";
  return storeProxy(request, "manager", "/wallet-design", { method: "POST", body: { note } });
}

export async function DELETE(request: Request) {
  return storeProxy(request, "manager", "/wallet-design", { method: "DELETE" });
}
