import { Suspense } from "react";
import { LegalPage, legalMetadata } from "@/components/site/alocup/LegalPage";

export const generateMetadata = () => legalMetadata("distance");

export default function Page() {
  return (
    <Suspense fallback={<div style={{ flex: 1, background: "#421d2c" }} />}>
      <LegalPage doc="distance" />
    </Suspense>
  );
}
