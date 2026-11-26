import { staffAtLeast } from "@/lib/backend";
import { AiNotConfigured, askClaude, parseJson } from "@/lib/ai";
import { clientKey, limiter } from "@/lib/ratelimit";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const tooMany = limiter(10, 60_000);
const TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

type Row = { category?: unknown; name?: unknown; description?: unknown; price?: unknown };

const SYSTEM = `You read a photo of a café or restaurant menu and turn it into a list of items.
Return ONLY a JSON array, no other text. Each element: {"category": string, "name": string, "description": string, "price": number}.
- category is the section heading the item sits under (for example "Hot drinks"). Use "" if there is none.
- price is a plain number without a currency symbol. Use 0 if no price is shown.
- description is only text printed on the menu for that item, or "".
- Keep the menu's own language. Skip anything you cannot read. Never invent items.`;

/** Photo of a menu in, a reviewable list of items out. Nothing is saved here. */
export async function POST(request: Request) {
  const auth = await staffAtLeast(request, "manager");
  if ("denied" in auth) return auth.denied;
  if (tooMany(`${auth.member.userId}:${clientKey(request)}`)) return json({ error: "Too many tries. Wait a moment." }, 429);

  const body = (await request.json().catch(() => null)) as { image?: string; mediaType?: string } | null;
  if (!body?.image || !body.mediaType || !TYPES.has(body.mediaType)) return json({ error: "Send a JPEG, PNG or WebP photo." }, 400);
  if (body.image.length > 7_000_000) return json({ error: "That photo is too large." }, 413);

  try {
    const text = await askClaude({
      system: SYSTEM,
      maxTokens: 4000,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: body.mediaType, data: body.image } },
            { type: "text", text: "Read this menu." },
          ],
        },
      ],
    });
    const rows = parseJson<Row[]>(text);
    if (!Array.isArray(rows)) return json({ error: "Could not read a menu from that photo. Try a clearer, straighter photo." }, 422);
    const items = rows
      .map((r) => ({
        category: String(r.category ?? "").trim().slice(0, 40),
        name: String(r.name ?? "").trim().slice(0, 80),
        description: String(r.description ?? "").trim().slice(0, 200),
        price: Math.max(0, Number(r.price) || 0),
      }))
      .filter((i) => i.name)
      .slice(0, 300);
    if (items.length === 0) return json({ error: "No items found in that photo." }, 422);
    return json({ items });
  } catch (e) {
    if (e instanceof AiNotConfigured) return json({ error: "not_configured" }, 503);
    return json({ error: "Could not read that photo. Try again." }, 502);
  }
}
