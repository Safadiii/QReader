import type { Metadata } from "next";
import { DisplayScreen } from "@/components/display/DisplayScreen";

export const metadata: Metadata = {
  title: "Scan your order · alocup",
};

/** The screen that faces the customer at the till. */
export default function DisplayPage() {
  return <DisplayScreen />;
}
