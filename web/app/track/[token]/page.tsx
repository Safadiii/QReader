import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { Suspense } from "react";
import { TrackView } from "@/components/track/TrackView";

// The wide heavy cut used on the slip, same as the alocup site.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin", "latin-ext"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: "Your order · alocup",
  // The URL is the customer's key to the order: keep it out of search engines.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

async function Tracker({ params }: { params: PageProps<"/track/[token]">["params"] }) {
  const { token } = await params;
  return <TrackView token={token} />;
}

/** Where the QR sends the customer: live status for their order. */
export default function TrackPage({ params }: PageProps<"/track/[token]">) {
  return (
    <div className={archivo.variable} style={{ display: "contents" }}>
      <Suspense fallback={null}>
        <Tracker params={params} />
      </Suspense>
    </div>
  );
}
