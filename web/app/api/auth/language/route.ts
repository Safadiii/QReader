import { SIGN_IN, backend, staffSession } from "@/lib/backend";
import { STAFF_LANG_COOKIE } from "@/lib/problem";

const LANGS = new Set(["tr", "en", "ar"]);

/** The signed-in person's own dashboard language: { language }. Separate from the venue's guest language. */
export async function PUT(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  const me = await staffSession(request);
  if (!me) return Response.json(SIGN_IN, { status: 401, headers });
  const body = await request.json().catch(() => null);
  if (!LANGS.has(body?.language)) return Response.json({ error: "Pick a language." }, { status: 422, headers });
  try {
    const res = await backend(`/auth/members/${me.userId}/language`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: body.language }),
    });
    if (!res.ok) return Response.json({ error: "Could not save." }, { status: 502, headers });
  } catch {
    return Response.json({ error: "Backend unreachable." }, { status: 502, headers });
  }
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return Response.json(
    { language: body.language },
    { headers: { ...headers, "Set-Cookie": `${STAFF_LANG_COOKIE}=${body.language}; Path=/; SameSite=Lax; Max-Age=31536000${secure}` } },
  );
}
