import type { Metadata } from "next";
import { Nav } from "@/components/site/Nav";
import { TryLab } from "@/components/site/TryLab";
import { FinalCta, Footer } from "@/components/site/Footer";
import { PageHead } from "@/components/site/SiteHead";
import { LangShell } from "@/components/site/LangShell";
import "@/components/site/site.css";

export const metadata: Metadata = { title: "QReader · Try it / Dene" };

export default function TryPage() {
  return (
    <LangShell>
      <Nav />
      <main className="mk-page mk-wrap">
        <PageHead which="try" />
        <TryLab />
        <FinalCta />
      </main>
      <Footer />
    </LangShell>
  );
}
