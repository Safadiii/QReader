export type T = (tr: string, en: string, ar?: string) => string;
export type Money = {
  gross: number;
  net: number;
  tips: number;
  refunds: number;
  discounts: number;
};
export type Stats = Money & {
  orders: number;
  collected: number;
  cancelled: number;
  priced: number;
  refund_orders: number;
  scanned: number;
  customers_coming: number;
  member_sales: number;
  member_orders: number;
  members: number;
  repeat: number;
  avg_prep_seconds: number | null;
  avg_pickup_seconds: number | null;
  avg_rating: number | null;
  ratings: number;
};
export type Product = { name: string; qty: number; gross: number };
export type Report = Stats & {
  store: string;
  currency: string;
  timezone: string;
  start: string;
  end: string;
  today: string;
  prior: string;
  prior_end: string;
  days: number;
  branches: Record<string, string>;
  by_branch: Record<string, Stats>;
  channels: Record<string, Stats>;
  codes: Record<string, Stats>;
  previous: Stats;
  per_day: (Stats & { date: string })[];
  products: Product[];
  per_hour: { weekday: number; hour: number; orders: number }[];
  prep_by_hour: { hour: number; avg_prep_seconds: number | null }[];
};
export type Receipt = {
  number: number;
  placed: string;
  ready: string | null;
  collected: string | null;
  branch: string | null;
  mode: string;
  status: string;
  money: Money | null;
  code: string | null;
  items: { name: string; qty: number; unit: number; options: string }[];
};
export type Grain = "day" | "week" | "month";
export type Point = Money & {
  start: string;
  end: string;
  orders: number;
  collected: number;
  cancelled: number;
  priced: number;
  member_sales: number;
};
export const average = (s: { priced: number; net: number }) =>
  s.priced ? Math.round(s.net / s.priced) : null;
export const repeatRate = (s: Stats) =>
  s.members ? (100 * s.repeat) / s.members : null;
export const hour = (h: number) => String(h).padStart(2, "0") + ":00";
export function series(data: Report, grain: Grain) {
  const groups = new Map<string, Point>();
  for (const day of data.per_day) {
    const d = new Date(day.date + "T00:00:00Z");
    if (grain === "week")
      d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    if (grain === "month") d.setUTCDate(1);
    const key = d.toISOString().slice(0, 10);
    const r = groups.get(key) ?? {
      start: day.date,
      end: day.date,
      orders: 0,
      collected: 0,
      cancelled: 0,
      priced: 0,
      net: 0,
      gross: 0,
      discounts: 0,
      tips: 0,
      refunds: 0,
      member_sales: 0,
    };
    for (const k of [
      "orders",
      "collected",
      "cancelled",
      "priced",
      "net",
      "gross",
      "discounts",
      "tips",
      "refunds",
      "member_sales",
    ] as const)
      r[k] += day[k];
    r.end = day.date;
    groups.set(key, r);
  }
  return [...groups.values()];
}
export function labels(t: T) {
  return {
    net: t("Net satış", "Net sales", "صافي المبيعات"),
    gross: t("Brüt satış", "Gross sales", "إجمالي المبيعات"),
    avg: t("Ortalama sepet", "Average order", "متوسط الطلب"),
    orders: t("Siparişler", "Orders", "الطلبات"),
    repeat: t("Tekrar gelen üyeler", "Repeat members", "الأعضاء العائدون"),
    member: t("Üye satışları", "Member sales", "مبيعات الأعضاء"),
    members: t("Aktif üyeler", "Active members", "الأعضاء النشطون"),
    tips: t("Bahşiş", "Tips", "الإكراميات"),
    discounts: t("İndirimler", "Discounts", "الخصومات"),
    refunds: t("İadeler", "Refunds", "المبالغ المستردة"),
    collected: t("Teslim edilen", "Collected", "المستلمة"),
    cancelled: t("İptal", "Cancelled", "الملغاة"),
    priced: t("Fiyatlı sipariş", "Priced orders", "طلبات بسعر مسجل"),
    units: t("Adet", "Units", "الكمية"),
    day: t("Günlük", "Daily", "يومي"),
    week: t("Haftalık", "Weekly", "أسبوعي"),
    month: t("Aylık", "Monthly", "شهري"),
    products: t("Ürünler", "Products", "المنتجات"),
    branch: t("Şube", "Branch", "الفرع"),
    branches: t("Şubeler", "Branches", "الفروع"),
    channel: t("Teslim şekli", "Fulfilment", "طريقة الاستلام"),
    code: t("İndirim kodu", "Promo code", "رمز الخصم"),
    prep: t("Hazırlık (sn)", "Prep (s)", "التحضير (ث)"),
    pickup: t("Teslim (sn)", "Pickup (s)", "الاستلام (ث)"),
    rating: t("Puan", "Rating", "التقييم"),
    unassigned: t("Şubesiz", "Unassigned", "بدون فرع"),
    modes: {
      collect: t("Gel-al", "Pickup", "استلام"),
      table: t("Masa", "Table", "طاولة"),
      car: t("Araç", "Car", "سيارة"),
      counter: t("Tezgâh", "Counter", "الكاونتر"),
    } as Record<string, string>,
    statuses: {
      collected: t("Teslim edildi", "Collected", "تم الاستلام"),
      cancelled: t("İptal", "Cancelled", "ملغى"),
      pending: t("Bekliyor", "Pending", "قيد الانتظار"),
      preparing: t("Hazırlanıyor", "Preparing", "قيد التحضير"),
      ready: t("Hazır", "Ready", "جاهز"),
      refunded: t("İadeli", "With refunds", "مع استرداد"),
    } as Record<string, string>,
  };
}
