import { ClubInbox } from "@/components/track/ClubInbox";
import { headers } from "next/headers";
import { Suspense } from "react";
export default function Page(props: PageProps<"/club/[sid]">) {
  return (
    <Suspense fallback={<p>ALOCUP</p>}>
      <Membership {...props} />
    </Suspense>
  );
}
async function Membership({ params }: PageProps<"/club/[sid]">) {
  const { sid } = await params;
  const tr =
    (await headers()).get("accept-language")?.toLowerCase().startsWith("tr") ??
    true;
  return (
    <main
      style={{
        background: "#421d2c",
        minHeight: "100dvh",
        padding: "9vh 16px",
        color: "#c5e2f0",
      }}
    >
      <div style={{ maxWidth: 460, margin: "auto" }}>
        <strong
          style={{ fontSize: 30, fontWeight: 950, letterSpacing: "-.04em" }}
        >
          ALOCUP
        </strong>
        <ClubInbox token={sid} standalone tr={tr} />
      </div>
    </main>
  );
}
