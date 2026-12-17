/** Apple Wallet sends its own error messages about our passes here; they go to the server log. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (Array.isArray(body?.logs)) console.warn("apple wallet log:", body.logs.slice(0, 5).map(String).join(" | ").slice(0, 600));
  return new Response(null, { status: 200 });
}
