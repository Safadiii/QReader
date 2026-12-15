import { loadDisplay, resolveScreen } from "@/lib/screen-data";
import { loadWaitingWithSettings } from "@/lib/waiting-settings";

/** The live data for a screen opened from its link (no sign-in; the link is the key). */
export async function GET(request: Request, ctx: RouteContext<"/api/screen/[token]/data">) {
  const { token } = await ctx.params;
  const screen = await resolveScreen(token);
  if (!screen) {
    return Response.json(
      { error: "This link is no longer valid." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }
  const branch = screen.branch_id ?? null;
  return screen.kind === "display"
    ? loadDisplay(screen.store_id, request, branch)
    : loadWaitingWithSettings(screen.store_id, request, branch);
}
