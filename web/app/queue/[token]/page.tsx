import type { Metadata } from "next";
import { Suspense } from "react";
import { QueueJoin } from "@/components/branches/QueueJoin";

export const metadata: Metadata = {
  title: "Your number · QReader",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

async function Queue({ params }: { params: PageProps<"/queue/[token]">["params"] }) {
  const { token } = await params;
  return <QueueJoin token={token} />;
}

/** Where a branch's reception QR sends the customer: take a queue number, or message on WhatsApp. */
export default function QueuePage({ params }: PageProps<"/queue/[token]">) {
  return (
    <Suspense fallback={null}>
      <Queue params={params} />
    </Suspense>
  );
}
