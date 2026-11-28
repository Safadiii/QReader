"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { daysLeft, usePlan } from "./usePlan";

/**
 * A short line above a paid feature: "included", "in your trial (N days left)" or "needs Pro".
 * The backend enforces the plan; this only explains it before the owner hits a wall.
 */
export function PlanNote({ feature, needs = "pro" }: { feature: string; needs?: "basic" | "pro" | "custom" }) {
  const { t } = useLang();
  const { plan } = usePlan();
  if (!plan) return null;
  const has = plan.features.includes(feature);
  const name = { basic: t("Temel", "Basic", "الأساسية"), pro: "Pro", custom: t("Zincir", "Chains", "السلاسل") }[needs];
  if (has && plan.source === "trial") {
    const d = daysLeft(plan.trial_ends_at);
    return (
      <p className="pl-note" data-kind="trial">
        {t(`Pro denemenizde · ${d} gün kaldı.`, `Included in your Pro trial · ${d} days left.`, `ضمن تجربة برو · بقي ${d} يوماً.`)}{" "}
        <Link href="/dashboard/billing">{t("Planlar", "Plans", "الخطط")}</Link>
      </p>
    );
  }
  if (has) return null;
  return (
    <p className="pl-note" data-kind="locked">
      {t(`Bu özellik ${name} planında. Ayarlarınız saklanır; misafirler planı yükseltince görür.`, `This is part of the ${name} plan. Your settings are kept; guests see it once you upgrade.`, `هذه الميزة ضمن خطة ${name}. تُحفظ إعداداتك، ويراها الضيوف بعد الترقية.`)}{" "}
      <Link href={`/dashboard/billing?plan=${needs}`}>{t("Yükselt", "Upgrade", "ترقية")}</Link>
    </p>
  );
}
