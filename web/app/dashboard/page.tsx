import { KitchenScreen } from "@/components/kitchen/KitchenScreen";
import { SetupGuide } from "@/components/dashboard/SetupGuide";

/** Orders: ring up new orders and move them along. New cafés see their setup guide above the board. */
export default function OrdersPage() {
  return (
    <>
      <SetupGuide mode="board" />
      <KitchenScreen embedded />
    </>
  );
}
