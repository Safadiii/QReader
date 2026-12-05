import { LegalPage, legalMetadata } from "@/components/site/alocup/LegalPage";

export const generateMetadata = () => legalMetadata("refunds");

export default function Page() {
  return <LegalPage doc="refunds" />;
}
