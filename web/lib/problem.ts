import "server-only";
import { cookies } from "next/headers";

/** The staff member's dashboard language, mirrored into a cookie by lib/i18n so server routes can answer in it. */
export const STAFF_LANG_COOKIE = "staff-lang";
type L = "tr" | "en" | "ar";

const PLAN_NAME: Record<string, Record<L, string>> = {
  basic: { tr: "Temel", en: "Basic", ar: "الأساسية" },
  pro: { tr: "Pro", en: "Pro", ar: "برو" },
  custom: { tr: "Zincir", en: "Chains", ar: "السلاسل" },
};

/** "plan_required:loyalty:pro" / "plan_limit:staff:3" from the backend, as one readable line. */
function planLine(code: string, lang: L): string | null {
  const [kind, what, extra] = code.split(":");
  if (kind === "plan_required") {
    const plan = PLAN_NAME[extra]?.[lang] ?? extra;
    return {
      tr: `Bu özellik ${plan} planında var. Faturalama sayfasından planınızı yükseltebilirsiniz.`,
      en: `This needs the ${plan} plan. You can upgrade on the Billing page.`,
      ar: `تحتاج هذه الميزة إلى خطة ${plan}. يمكنك الترقية من صفحة الفوترة.`,
    }[lang];
  }
  if (kind === "plan_limit" && what === "monthly_orders") {
    return {
      tr: `Ücretsiz plan ayda ${extra} siparişe kadar. Bu ayın sınırına ulaştınız; devam etmek için planınızı yükseltin.`,
      en: `The Free plan covers ${extra} orders a month and this month's are used up. Upgrade to keep taking orders.`,
      ar: `تشمل الخطة المجانية ${extra} طلب شهرياً وقد استُنفدت لهذا الشهر. قم بالترقية لمواصلة استقبال الطلبات.`,
    }[lang];
  }
  if (kind === "plan_limit" && what === "staff") {
    return {
      tr: `Planınız en fazla ${extra} personel hesabına izin veriyor. Daha fazlası için planınızı yükseltin.`,
      en: `Your plan allows up to ${extra} staff accounts. Upgrade for more.`,
      ar: `تسمح خطتك بـ ${extra} حسابات موظفين كحد أقصى. قم بالترقية لإضافة المزيد.`,
    }[lang];
  }
  return null;
}

async function staffLang(): Promise<L> {
  try {
    const v = (await cookies()).get(STAFF_LANG_COOKIE)?.value;
    return v === "en" || v === "ar" ? v : "tr";
  } catch {
    return "tr";
  }
}

/** Turns a backend error reply into one readable line for the screen. */
export async function problem(res: Response): Promise<string> {
  const body = await res.json().catch(() => ({}));
  const detail = body.detail;
  if (typeof detail === "string") {
    if (detail.startsWith("plan_")) return planLine(detail, await staffLang()) ?? detail;
    return detail;
  }
  if (Array.isArray(detail) && detail[0]) {
    return String(detail[0].msg).replace(/^Value error, /, "");
  }
  return `Request failed (${res.status}).`;
}
