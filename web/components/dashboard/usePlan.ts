"use client";

import { useCallback, useEffect, useState } from "react";

export type PlanId = "free" | "basic" | "pro" | "custom";
export type PlanState = {
  plan: PlanId; // what applies right now
  source: "comp" | "trial" | "paid" | "free";
  stored_plan: PlanId;
  trial_ends_at: string | null;
  features: string[];
  requested: PlanId | null;
  requested_at: string | null;
  usage: { orders_this_month: number; orders_limit: number | null; staff: number; staff_limit: number | null; branches: number };
};

/** This café's plan, refreshed on demand. Null while loading or when it can't be read. */
export function usePlan() {
  const [plan, setPlan] = useState<PlanState | null>(null);
  const reload = useCallback(async () => {
    const res = await fetch("/api/plan", { cache: "no-store" }).catch(() => null);
    if (res?.ok) setPlan(await res.json());
  }, []);
  useEffect(() => {
    const id = setTimeout(() => void reload(), 0);
    return () => clearTimeout(id);
  }, [reload]);
  return { plan, setPlan, reload };
}

/** Whole days left in a trial (rounded up), or 0. */
export const daysLeft = (iso: string | null) =>
  iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000)) : 0;
