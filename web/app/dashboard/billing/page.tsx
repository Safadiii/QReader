import { Suspense } from "react";
import { BillingView } from "@/components/dashboard/BillingView";

export default function BillingPage() {
  return (
    // The view reads ?plan= (the plan picked on the website), known only at request time.
    <Suspense fallback={null}>
      <BillingView />
    </Suspense>
  );
}
