import { backend } from "@/lib/backend";
import { createSession, sessionCookie } from "@/lib/session";

const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/** Signs in with the code from WhatsApp: { phone, code }. Sets the session cookie, like the password sign-in. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const phone = String(body?.phone ?? "");
  const code = String(body?.code ?? "").trim();
  if (!phone || !/^\d{6}$/.test(code)) return json({ error: "Enter the 6-digit code." }, 422);

  let res: Response;
  try {
    res = await backend("/auth/code/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, code }),
    });
  } catch {
    return json({ error: "Can't reach the server. Try again." }, 502);
  }
  if (res.status === 401 || res.status === 422) return json({ error: "Wrong or expired code." }, 401);
  if (!res.ok) return json({ error: "Sign-in is unavailable right now." }, 502);

  const staff = await res.json();
  const value = await createSession({ userId: staff.id, storeId: staff.store_id, name: staff.name, role: staff.role });
  if (!value) return json({ error: "The server is missing SESSION_SECRET (32+ characters) in web/.env.local." }, 500);
  return json({ name: staff.name, store: staff.store_name }, 200, { "Set-Cookie": sessionCookie(value, request) });
}
