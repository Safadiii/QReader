import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { TrackView } from "@/components/track/TrackView";

// The wide heavy cut used on the slip, same as the alocup site.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin", "latin-ext"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: "Order page preview · alocup",
  robots: { index: false, follow: false },
};

/** Shown inside the dashboard's designer; it has no order of its own. */
export default function TrackPreviewPage() {
  return (
    <div className={archivo.variable} style={{ display: "contents" }}>
      <TrackView token="" preview />
    </div>
  );
}
