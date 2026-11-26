import type { Metadata } from "next";
import { Nav } from "@/components/site/Nav";
import { Pricing } from "@/components/site/Pricing";
import { Faq } from "@/components/site/Faq";
import { FinalCta, Footer } from "@/components/site/Footer";
import { PageHead } from "@/components/site/SiteHead";
import { LangShell } from "@/components/site/LangShell";
import "@/components/site/site.css";

export const metadata: Metadata = { title: "QReader · Pricing / Fiyatlar" };

export default function PricingPage() {
  return (
    <LangShell>
      <Nav />
      <main className="mk-page">
        <div className="mk-wrap"><PageHead which="pricing" /></div>
        <Pricing heading={false} />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </LangShell>
  );
}
