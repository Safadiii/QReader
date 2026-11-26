import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TrackView } from "@/components/track/TrackView";
import { SampleSlip } from "@/components/site/SampleSlip";
import { isLang } from "@/lib/site-copy";

export const metadata: Metadata = { title: "QReader", robots: { index: false, follow: false } };

async function Sample({ params, searchParams }: { params: Promise<{ kind: string }>; searchParams: Promise<{ l?: string | string[] }> }) {
  const { kind } = await params;
  const sp = await searchParams;
  const l = Array.isArray(sp.l) ? sp.l[0] : sp.l;
  const lang = isLang(l) ? l : "tr";
  const base = { shop: "Element Coffee", num: 1042, lang } as const;
  if (kind === "slip") return <SampleSlip lang={lang} />;
  if (kind === "preparing") return <TrackView token="" sample={{ ...base, status: "preparing" }} />;
  if (kind === "ready") return <TrackView token="" sample={{ ...base, status: "ready" }} />;
  if (kind === "car")
    return <TrackView token="" sample={{ ...base, status: "ready", car: { plate: "34 ABC 123", color: lang === "tr" ? "Beyaz" : "White", model: "Toyota Corolla" } }} />;
  notFound();
}

/** Pictures for the website, drawn by the real order page. */
export default function SamplePage(props: PageProps<"/try/sample/[kind]">) {
  return (
    <Suspense fallback={null}>
      <Sample params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
