import {
  average,
  hour,
  labels,
  repeatRate,
  series,
  type Report,
  type Stats,
  type T,
} from "./report-data";
import type { Row } from "write-excel-file/browser";

type Value = string | number | null;
type Section = { sheet: string; rows: Value[][]; money?: number[] };
export function sections(d: Report, t: T, scope: string) {
  const l = labels(t);
  const summary = (s: Stats) => [
    s.orders,
    s.collected,
    s.cancelled,
    s.priced,
    s.gross / 100,
    s.discounts / 100,
    s.refunds / 100,
    s.tips / 100,
    s.net / 100,
    avg(s),
    s.member_sales / 100,
    s.members,
    s.repeat,
    repeatRate(s),
    s.avg_prep_seconds,
    s.avg_pickup_seconds,
    s.avg_rating,
    s.scanned,
    s.customers_coming,
    s.refund_orders,
  ];
  const avg = (s: Stats) => (s.priced ? average(s)! / 100 : null);
  const headers = [
    l.orders,
    l.collected,
    l.cancelled,
    l.priced,
    l.gross,
    l.discounts,
    l.refunds,
    l.tips,
    l.net,
    l.avg,
    l.member,
    l.members,
    l.repeat,
    l.repeat + " %",
    l.prep,
    l.pickup,
    l.rating,
    t("QR okutan", "QR scans", "مسح الرمز"),
    t("Geliyorum", "Coming", "في الطريق"),
    t("İadeli sipariş", "Refunded orders", "طلبات مستردة"),
  ];
  const tab = (
    sheet: string,
    values: Record<string, Stats>,
    name: (key: string) => string,
  ): Section => ({
    sheet,
    rows: [
      [sheet, ...headers],
      ...Object.entries(values).map(([k, s]) => [name(k), ...summary(s)]),
    ],
    money: [5, 6, 7, 8, 9, 10, 11],
  });
  const result: Section[] = [
    {
      sheet: t("Özet", "Summary", "ملخص"),
      rows: [
        [d.store, d.start + " – " + d.end, d.prior + " – " + d.prior_end],
        ...headers.map((key, i) => [
          key,
          summary(d)[i],
          summary(d.previous)[i],
        ]),
        [t("Para birimi", "Currency", "العملة"), d.currency],
        [t("Saat dilimi", "Time zone", "المنطقة الزمنية"), d.timezone],
        [t("Filtre", "Scope", "النطاق"), scope],
        [
          t("Satış esası", "Sales basis", "أساس المبيعات"),
          t(
            "Teslim edilen fiyatlı siparişler",
            "Priced collected orders",
            "طلبات مستلمة مسعرة",
          ),
        ],
        [
          t("İadeler", "Refunds", "الاسترداد"),
          t("Sipariş tarihine göre", "By order date", "حسب تاريخ الطلب"),
        ],
      ],
    },
    ...(["day", "week", "month"] as const).map((g) => ({
      sheet: l[g],
      rows: [
        [
          t("Başlangıç", "From", "من"),
          t("Bitiş", "To", "إلى"),
          ...headers.slice(0, 11),
        ],
        ...series(d, g).map((x) => [
          x.start,
          x.end,
          x.orders,
          x.collected,
          x.cancelled,
          x.priced,
          x.gross / 100,
          x.discounts / 100,
          x.refunds / 100,
          x.tips / 100,
          x.net / 100,
          x.priced ? average(x)! / 100 : null,
          x.member_sales / 100,
        ]),
      ],
      money: [6, 7, 8, 9, 10, 11, 12],
    })),
    {
      sheet: l.products,
      rows: [
        [l.products, l.units, l.gross],
        ...[...d.products]
          .sort((a, b) => b.gross - a.gross)
          .map((p) => [p.name, p.qty, p.gross / 100]),
      ],
      money: [2],
    },
    tab(l.branches, d.by_branch, (k) => d.branches[k] ?? l.unassigned),
    tab(l.channel, d.channels, (k) => l.modes[k] ?? k),
    tab(l.code, d.codes, (k) => k),
    {
      sheet: t("Saatler", "Hours", "الساعات"),
      rows: [
        [
          t("Saat", "Hour", "الساعة"),
          l.orders,
          l.prep,
          ...Array.from({ length: 7 }, (_, i) =>
            new Date(Date.UTC(2026, 0, 5 + i)).toLocaleDateString(
              t("tr", "en", "ar"),
              { weekday: "short", timeZone: "UTC" },
            ),
          ),
        ],
        ...d.prep_by_hour.map((x) => {
          const counts = Array.from(
            { length: 7 },
            (_, i) =>
              d.per_hour.find((o) => o.weekday === i && o.hour === x.hour)
                ?.orders ?? 0,
          );
          return [
            hour(x.hour),
            counts.reduce((a, b) => a + b, 0),
            x.avg_prep_seconds,
            ...counts,
          ];
        }),
      ],
    },
  ];
  return result;
}
export async function exportReport(
  d: Report,
  t: T,
  scope: string,
  format: "xlsx" | "csv",
  rtl: boolean,
) {
  const tabs = sections(d, t, scope);
  const name = "Alocup-" + d.start + "-" + d.end;
  if (format === "csv") {
    const quote = (v: Value) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
    const url = URL.createObjectURL(
      new Blob(
        [
          "\uFEFF" +
            tabs[1].rows.map((r) => r.map(quote).join(",")).join("\r\n"),
        ],
        { type: "text/csv;charset=utf-8" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = name + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return;
  }
  const { default: write } = await import("write-excel-file/browser");
  const sheets = tabs.map(({ sheet, rows, money }, n) => ({
    sheet,
    rightToLeft: rtl,
    stickyRowsCount: 1,
    showGridLines: false,
    columns: rows[0].map((v, i) => ({
      width: n === 0 ? 36 : i === 0 ? 30 : Math.max(18, String(v).length + 5),
    })),
    data: rows.map((r, y): Row =>
      r.map((value, x) => {
        const style =
          y === 0
            ? {
                backgroundColor: "#421D2C",
                color: "#FFFFFF",
                fontWeight: "bold" as const,
              }
            : {
                backgroundColor: y % 2 ? "#F7F2E8" : "#FFFFFF",
                color: "#421D2C",
              };
        if (typeof value === "number")
          return {
            ...style,
            value,
            type: Number,
            format:
              money?.includes(x) || (n === 0 && y >= 5 && y <= 11)
                ? "#,##0.00"
                : Number.isInteger(value)
                  ? "#,##0"
                  : "#,##0.00",
          };
        return { ...style, value: String(value ?? ""), type: String };
      }),
    ),
  }));
  await write(sheets).toFile(name + ".xlsx");
}
