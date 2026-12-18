/** Printed card codes identify a card but never authorize recovery. */
export async function POST() {
  return Response.json({ error: "phone_and_pin_required" }, { status: 410 });
}
