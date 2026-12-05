import { LegalPage, legalMetadata } from "@/components/site/alocup/LegalPage";

export const generateMetadata = () => legalMetadata("terms");

export default function Page() {
  return <LegalPage doc="terms" />;
}
