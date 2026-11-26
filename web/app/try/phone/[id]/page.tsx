import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackView } from "@/components/track/TrackView";
import { isLang } from "@/lib/site-copy";

export const metadata: Metadata = { title: "QReader", robots: { index: false, follow: false } };

async function Phone({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ l?: string | string[] }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const l = Array.isArray(sp.l) ? sp.l[0] : sp.l;
  return <TrackView token="" demo={{ id: id.slice(0, 16), lang: isLang(l) ? l : "tr" }} />;
}

/** What a phone opens after scanning the try-it receipt: the real order page, on a demo order. */
export default function PhonePage(props: PageProps<"/try/phone/[id]">) {
  return (
    <Suspense fallback={null}>
      <Phone params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
