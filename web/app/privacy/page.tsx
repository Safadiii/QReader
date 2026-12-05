import { LegalPage, legalMetadata } from "@/components/site/alocup/LegalPage";

export const generateMetadata = () => legalMetadata("privacy");

export default function Page() {
  return <LegalPage doc="privacy" />;
}
