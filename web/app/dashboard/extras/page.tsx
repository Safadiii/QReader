import { redirect } from "next/navigation";

/** The old "Extra features" page is now three pages; old links land on the first. */
export default function ExtrasPage() {
  redirect("/dashboard/ordering");
}
