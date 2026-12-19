"use client";
import { useState, useEffect, type ReactNode } from "react";
import { useLang } from "@/lib/i18n";
import { Service } from "./Service";
import {
  average,
  repeatRate,
  labels,
  series,
  hour,
  type Stats,
  type Grain,
  type Report,
  type Receipt,
} from "./report-data";
import { exportReport } from "./report-export";
import "./reports.css";

function useReport<T>(query: string) {
  const [answer, set] = useState<{ query: string; data?: T; error?: string }>();
  useEffect(() => {
    const control = new AbortController();
    fetch("/api/kitchen/reports?" + query, {
      cache: "no-store",
      signal: control.signal,
    })
      .then(async (r) => {
        const result = await r.json();
        if (!control.signal.aborted)
          set(
            r.ok
              ? { query, data: result }
              : { query, error: result.error || "Report unavailable" },
          );
      })
      .catch(() => {
        if (!control.signal.aborted)
          set({ query, error: "Unable to load report." });
      });
    return () => control.abort();
  }, [query]);
  return {
    data: answer?.data,
    error: answer?.query === query ? answer.error : undefined,
    loading: answer?.query !== query,
  };
}

function useFormat(currency: string) {
  const { t, lang, rtl } = useLang();
  const fmt = (n: number, digits = 0) =>
    n.toLocaleString(lang, { maximumFractionDigits: digits });
  const money = (n: number | null) =>
    n === null
      ? "—"
      : (n < 0 ? "−" : "") +
        currency +
        (Math.abs(n) / 100).toLocaleString(lang, {
          minimumFractionDigits: n % 100 ? 2 : 0,
          maximumFractionDigits: 2,
        });
  const date = (iso: string, year = false) =>
    new Date(iso + "T00:00:00Z").toLocaleDateString(lang, {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
      year: year ? "numeric" : undefined,
    });
  const pct = (n: number | null) => (n === null ? "—" : fmt(n, 1) + "%");
  return { t, lang, rtl, l: labels(t), fmt, money, date, pct };
}
type Format = ReturnType<typeof useFormat>;
function Change({
  now,
  was,
  f,
}: {
  now: number | null;
  was: number | null;
  f: Format;
}) {
  if (!was || now === null)
    return (
      <small>
        {f.t("Karşılaştırma yok", "No comparison", "لا توجد مقارنة")}
      </small>
    );
  const n = (now / was - 1) * 100;
  return (
    <small className="rp-change" data-down={n < 0}>
      {n > 0 ? "↗ +" : n < 0 ? "↘ " : ""}
      {f.pct(n)}
    </small>
  );
}
function Grid({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  const { t } = useLang();
  return rows.length ? (
    <div className="rp-scroll">
      <table>
        <thead>
          <tr>
            {head.map((x, i) => (
              <th key={i}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="rp-note">
      {t(
        "Bu dönemde kayıt yok.",
        "No records for this period.",
        "لا توجد سجلات في هذه الفترة.",
      )}
    </p>
  );
}
function Trend({ d, f }: { d: Report; f: Format }) {
  const { t, l, money, fmt, date } = f;
  const [grain, setGrain] = useState<Grain>(
    d.days > 120 ? "month" : d.days > 45 ? "week" : "day",
  );
  const [metric, setMetric] = useState<"net" | "orders">("net");
  const [table, toggle] = useState(false);
  const [focus, mark] = useState<number | null>(null);
  const rows = series(d, grain);
  const values = rows.map((r) => r[metric]);
  const max = Math.max(...values, 1);
  const step = 10 ** Math.floor(Math.log10(max));
  const high = (Math.ceil((max / step) * 2) * step) / 2;
  const x = (i: number) =>
    rows.length === 1 ? 300 : (i / (rows.length - 1)) * 600;
  const y = (v: number) => 166 - (v / high) * 152;
  const path = values
    .map((v, i) => (i ? "L" : "M") + x(i) + "," + y(v))
    .join(" ");
  const current = focus === null ? undefined : rows[focus];
  const printVal = (v: number) => (metric === "net" ? money(v) : fmt(v));
  const label = (i: number) =>
    grain === "month"
      ? date(rows[i].start, true).replace(/^\d+ /, "")
      : date(rows[i].start);
  const ticks = [
    ...new Set([
      0,
      ...[0.25, 0.5, 0.75, 1].map((n) => Math.round((rows.length - 1) * n)),
    ]),
  ];
  return (
    <section className="rp-card rp-chart">
      <div className="rp-row">
        <select
          className="rp-heading"
          aria-label={t("Gösterge", "Metric", "المؤشر")}
          value={metric}
          onChange={(e) => setMetric(e.target.value as "net" | "orders")}
        >
          <option value="net">{l.net}</option>
          <option value="orders">{l.orders}</option>
        </select>
        <div className="rp-switch">
          {(["day", "week", "month"] as const).map((g) => (
            <button
              key={g}
              aria-pressed={g === grain}
              onClick={() => {
                setGrain(g);
                mark(null);
              }}
            >
              {l[g]}
            </button>
          ))}
        </div>
      </div>
      <div className="rp-row">
        <small>
          {current
            ? date(current.start) +
              (current.start === current.end ? "" : " – " + date(current.end)) +
              " · " +
              printVal(current[metric])
            : date(d.start) + " – " + date(d.end, true)}
        </small>
        <button className="rp-link" onClick={() => toggle(!table)}>
          {table
            ? t("Grafik", "Chart", "الرسم")
            : t("Tablo", "Table", "الجدول")}
        </button>
      </div>
      {table ? (
        <Grid
          head={[
            t("Dönem", "Period", "الفترة"),
            l.orders,
            l.collected,
            l.net,
            l.avg,
          ]}
          rows={rows.map((r) => [
            date(r.start) + (r.end !== r.start ? " – " + date(r.end) : ""),
            r.orders,
            r.collected,
            money(r.net),
            money(average(r)),
          ])}
        />
      ) : (
        <div className="rp-plot" dir="ltr">
          <div>
            {[1, 0.75, 0.5, 0.25, 0].map((fr) => (
              <small key={fr}>{printVal(Math.round(fr * high))}</small>
            ))}
          </div>
          <div className="rp-graph">
            <svg
              viewBox="0 0 600 180"
              preserveAspectRatio="none"
              role="img"
              aria-label={l[metric]}
            >
              <defs>
                <linearGradient id="rp-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor="#99cce4" stopOpacity=".86" />
                  <stop offset="1" stopColor="#c5e2f0" stopOpacity=".08" />
                </linearGradient>
              </defs>
              {[14, 52, 90, 128, 166].map((v) => (
                <path
                  key={v}
                  d={"M0," + v + "H600"}
                  stroke="#e7dfd7"
                  strokeDasharray="4 4"
                />
              ))}
              {rows.length > 1 && (
                <>
                  <path fill="url(#rp-fill)" d={path + " L600,166 L0,166 Z"} />
                  <path
                    d={path}
                    stroke="#421d2c"
                    strokeWidth="2.7"
                    vectorEffect="non-scaling-stroke"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </>
              )}
              {focus !== null && current && (
                <path
                  d={"M" + x(focus) + ",14 V166"}
                  stroke="#421d2c"
                  strokeDasharray="3 4"
                />
              )}
            </svg>
            <i
              style={{
                left:
                  x(current && focus !== null ? focus : rows.length - 1) / 6 +
                  "%",
                top: y((current ?? rows[rows.length - 1])[metric]) / 1.8 + "%",
              }}
            />
            <input
              type="range"
              min="0"
              max={rows.length - 1}
              value={focus ?? rows.length - 1}
              aria-label={l[metric]}
              aria-valuetext={printVal(
                (current ?? rows[rows.length - 1])[metric],
              )}
              onChange={(e) => mark(+e.target.value)}
              onPointerMove={(e) => {
                const b = e.currentTarget.getBoundingClientRect();
                mark(
                  Math.round(
                    Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) *
                      (rows.length - 1),
                  ),
                );
              }}
              onPointerLeave={() => mark(null)}
              onBlur={() => mark(null)}
            />
            <div className="rp-ticks">
              {ticks.map((i) => (
                <small key={i}>{label(i)}</small>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Products({ d, f }: { d: Report; f: Format }) {
  const { l, t, fmt, money } = f;
  const [by, set] = useState<"gross" | "qty">("gross");
  const [all, expand] = useState(false);
  const list = [...d.products].sort(
    (a, b) => b[by] - a[by] || a.name.localeCompare(b.name),
  );
  return (
    <section className="rp-card rp-products">
      <div className="rp-row">
        <h2>{t("Çok satanlar", "Best sellers", "الأكثر مبيعاً")}</h2>
        <div className="rp-switch">
          {(["gross", "qty"] as const).map((k) => (
            <button key={k} aria-pressed={by === k} onClick={() => set(k)}>
              {k === "gross" ? t("Tutar", "Sales", "المبيعات") : l.units}
            </button>
          ))}
        </div>
      </div>
      <div className="rp-row">
        <small>
          {t(
            "İndirim ve iade öncesi",
            "Before discounts and refunds",
            "قبل الخصومات والاسترداد",
          )}
        </small>
        {list.length > 5 && (
          <button className="rp-link" onClick={() => expand(!all)}>
            {all
              ? t("Kısalt", "Top 5", "أعلى ٥")
              : t("Tümü", "All", "الكل") + " (" + list.length + ")"}
          </button>
        )}
      </div>
      {!list.length && (
        <p className="rp-note">
          {t("Ürün satışı yok.", "No recorded items.", "لا توجد منتجات مسجلة.")}
        </p>
      )}
      {list.map((p, i) => (
        <div
          className={"rp-product" + (i >= 5 && !all ? " rp-rest" : "")}
          key={p.name}
        >
          <span>{String(i + 1).padStart(2, "0")}</span>
          <div>
            <div className="rp-row">
              <b>{p.name}</b>
              <strong>{by === "gross" ? money(p.gross) : fmt(p.qty)}</strong>
            </div>
            <div className="rp-rail">
              <div
                style={{
                  width: (p[by] / Math.max(1, list[0][by])) * 100 + "%",
                }}
              />
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}

function Summary({ d, f }: { d: Report; f: Format }) {
  const { l, t, fmt, pct, money } = f;
  const metrics: [
    string,
    (s: Stats) => number | null,
    (v: number | null) => string,
  ][] = [
    [l.net, (s) => s.net, money],
    [l.orders, (s) => s.orders, (n) => fmt(n!)],
    [l.avg, average, money],
    [l.repeat, repeatRate, pct],
  ];
  return (
    <div className="rp-stats">
      {metrics.map(([title, read, display], i) => (
        <section key={i}>
          <h2>{title}</h2>
          <strong dir="ltr">{display(read(d))}</strong>
          <div>
            <Change now={read(d)} was={read(d.previous)} f={f} />
            <small>
              {
                [
                  fmt(d.priced) + " " + l.priced.toLocaleLowerCase(f.lang),
                  fmt(d.collected) +
                    " " +
                    l.collected.toLocaleLowerCase(f.lang),
                  t("Net satış bazlı", "Net of discounts", "بعد الخصم"),
                  fmt(d.repeat) + " / " + fmt(d.members),
                ][i]
              }
            </small>
          </div>
        </section>
      ))}
    </div>
  );
}

function Breakdown({
  d,
  f,
  choose,
}: {
  d: Report;
  f: Format;
  choose: (id: string) => void;
}) {
  const { l, t, money, fmt, pct } = f;
  const ranking = (map: Record<string, Stats>) =>
    Object.entries(map).sort((a, b) => b[1].net - a[1].net);
  const hours = Array<number>(24).fill(0);
  for (const h of d.per_hour) hours[h.hour] += h.orders;
  const peak = hours.indexOf(Math.max(...hours));
  const business = d.net > 0 ? pct((100 * d.member_sales) / d.net) : "—";
  return (
    <>
      <div className="rp-pair">
        <Trend d={d} f={f} />
        <Products d={d} f={f} />
      </div>
      <section className="rp-card">
        <div className="rp-row">
          <h2>{t("Şube performansı", "Branch performance", "أداء الفروع")}</h2>
          <small>
            {t(
              "Şubeye göre filtrelemek için adına dokunun",
              "Select a branch to filter",
              "اختر الفرع للتصفية",
            )}
          </small>
        </div>
        <Grid
          head={[
            l.branch,
            l.orders,
            l.collected,
            l.net,
            l.avg,
            l.member,
            t("Hazırlık", "Prep time", "التحضير"),
            l.rating,
          ]}
          rows={ranking(d.by_branch).map(([k, s]) => [
            <button key={k} className="rp-link" onClick={() => choose(k)}>
              {d.branches[k] ?? l.unassigned}
            </button>,
            fmt(s.orders),
            fmt(s.collected),
            <b key="net">{money(s.net)}</b>,
            money(average(s)),
            money(s.member_sales),
            s.avg_prep_seconds === null
              ? "—"
              : Math.floor(s.avg_prep_seconds / 60) +
                "m " +
                Math.floor(s.avg_prep_seconds % 60) +
                "s",
            s.avg_rating === null ? "—" : "★ " + fmt(s.avg_rating, 1),
          ])}
        />
      </section>
      <div className="rp-thirds">
        <section className="rp-card">
          <h2>{t("Satış özeti", "Sales breakdown", "تفاصيل المبيعات")}</h2>
          <dl>
            {[
              [l.gross, d.gross],
              [l.discounts, -d.discounts],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{money(v as number)}</dd>
              </div>
            ))}
            <div>
              <dt>{l.refunds}</dt>
              <dd>{money(-d.refunds)}</dd>
            </div>
            <div>
              <dt>{l.tips}</dt>
              <dd>{money(d.tips)}</dd>
            </div>
            <div>
              <dt>{t("Bahşiş dahil", "Including tips", "شامل الإكراميات")}</dt>
              <dd>{money(d.gross - d.discounts - d.refunds + d.tips)}</dd>
            </div>
          </dl>
          <small>
            {d.refund_orders}{" "}
            {t("iadeli sipariş", "orders with refunds", "طلبات مستردة")}
          </small>
        </section>
        <section className="rp-card">
          <h2>{t("Sadakat", "Loyalty", "الولاء")}</h2>
          <dl>
            {[
              [l.members, fmt(d.members)],
              [l.repeat, fmt(d.repeat)],
              [l.member, money(d.member_sales)],
              [t("Satış payı", "Share of net sales", "حصة المبيعات"), business],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <small>
            {t(
              "Tekrar gelen üye, seçilen dönemde en az iki teslimatı onaylanan karttır.",
              "Repeat members have two or more confirmed visits in this period.",
              "الأعضاء العائدون لديهم زيارتان مؤكدتان على الأقل في الفترة.",
            )}
          </small>
        </section>
        <section className="rp-card">
          <h2>{t("Yoğun saat", "Peak hour", "ساعة الذروة")}</h2>
          <strong className="rp-peak">
            {d.orders ? hour(peak) + " – " + hour((peak + 1) % 24) : "—"}
          </strong>
          <small>
            {fmt(hours[peak])} {l.orders.toLowerCase()} · {d.timezone}
          </small>
          <div className="rp-bars" dir="ltr">
            {hours.map((n, h) => (
              <i
                key={h}
                title={hour(h) + " · " + n}
                data-peak={h === peak}
                style={{
                  height:
                    Math.max(3, (100 * n) / Math.max(1, hours[peak])) + "%",
                }}
              />
            ))}
          </div>
          <div className="rp-row" dir="ltr">
            <small>00</small>
            <small>06</small>
            <small>12</small>
            <small>18</small>
            <small>23</small>
          </div>
        </section>
      </div>
      <div className="rp-pair equal">
        <section className="rp-card">
          <h2>{l.channel}</h2>
          <Grid
            head={[l.channel, l.orders, l.priced, l.net]}
            rows={ranking(d.channels).map(([k, s]) => [
              l.modes[k] ?? k,
              s.orders,
              s.priced,
              money(s.net),
            ])}
          />
        </section>
        <section className="rp-card">
          <h2>{t("Kampanya kodları", "Discount codes", "رموز الخصم")}</h2>
          <Grid
            head={[l.code, l.collected, l.discounts, l.net]}
            rows={ranking(d.codes).map(([k, s]) => [
              k,
              s.collected,
              money(s.discounts),
              money(s.net),
            ])}
          />
        </section>
      </div>
    </>
  );
}

function Ledger({ query, f }: { query: string; f: Format }) {
  const { t, l, money } = f;
  const [page, setPage] = useState(1);
  const [status, filter] = useState("");
  const [exportError, warn] = useState("");
  const [downloading, busy] = useState(false);
  async function receipts() {
    warn("");
    busy(true);
    try {
      const res = await fetch(
        "/api/kitchen/reports?" + query + "&receipts=true&status=" + status,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error((await res.json()).error);
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = "Alocup-orders.csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      warn(e instanceof Error ? e.message : "Export failed");
    } finally {
      busy(false);
    }
  }
  const { data, error, loading } = useReport<{
    rows: Receipt[];
    more: boolean;
  }>(query + "&page=" + page + "&status=" + status);
  return (
    <section className="rp-card rp-ledger">
      <div className="rp-row">
        <h2>{t("Sipariş ayrıntıları", "Order details", "تفاصيل الطلبات")}</h2>
        <div className="rp-tools">
          <button
            disabled={downloading || loading || !!error}
            onClick={() => void receipts()}
          >
            {downloading ? "…" : "↓ " + l.orders + " CSV"}
          </button>
          <select
            aria-label={l.orders}
            value={status}
            onChange={(e) => {
              filter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">
              {t("Tüm durumlar", "All statuses", "كل الحالات")}
            </option>
            {Object.entries(l.statuses).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>
      {exportError && <p role="alert">{exportError}</p>}
      {loading ? (
        <p role="status">…</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : (
        data && (
          <>
            <Grid
              head={[
                l.orders,
                l.branch,
                l.channel,
                t("Durum", "Status", "الحالة"),
                l.gross,
                l.discounts,
                l.tips,
                l.refunds,
                l.net,
              ]}
              rows={data.rows.map((r, i) => [
                <details key={i}>
                  <summary>
                    #{r.number} · {r.placed}
                  </summary>
                  <div>
                    {r.items.map((it, j) => (
                      <p key={j}>
                        {it.qty} × {it.name} {it.options} ·{" "}
                        {money(it.qty * it.unit)}
                      </p>
                    ))}
                    {r.code && (
                      <p>
                        {l.code} · {r.code}
                      </p>
                    )}
                    <p>
                      {l.statuses.ready} · {r.ready ?? "—"}
                    </p>
                    <p>
                      {l.collected} · {r.collected ?? "—"}
                    </p>
                  </div>
                </details>,
                r.branch ?? l.unassigned,
                l.modes[r.mode],
                l.statuses[r.status],
                ...(
                  ["gross", "discounts", "tips", "refunds", "net"] as const
                ).map((k) =>
                  r.money && (r.status === "collected" || k !== "net")
                    ? money(r.money[k])
                    : "—",
                ),
              ])}
            />
            <div className="rp-row">
              <button disabled={page === 1} onClick={() => setPage(page - 1)}>
                {t("Önceki", "Previous", "السابق")}
              </button>
              <span>{page}</span>
              <button disabled={!data.more} onClick={() => setPage(page + 1)}>
                {t("Sonraki", "Next", "التالي")}
              </button>
            </div>
          </>
        )
      )}
    </section>
  );
}

export function Analytics() {
  const [period, range] = useState("30");
  const [custom, dates] = useState<{ start: string; end: string } | null>(null);
  const [branch, choose] = useState("");
  const [channel, mode] = useState("");
  const [tab, go] = useState("overview");
  const [refresh, reload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [issue, notify] = useState(false);
  const params = new URLSearchParams({
    branch,
    channel,
    refresh: String(refresh),
    ...(period === "custom" && custom
      ? custom
      : { days: period === "custom" ? "30" : period }),
  });
  const query = params.toString();
  const { data: d, error, loading } = useReport<Report>(query);
  const f = useFormat(d?.currency ?? "₺");
  const { l, t, date, rtl } = f;
  const branchTitle = branch
    ? (d?.branches[branch] ?? l.unassigned)
    : t("Tüm şubeler", "All branches", "كل الفروع");
  const channelTitle = channel
    ? l.modes[channel]
    : t("Tüm teslim şekilleri", "All fulfilment", "كل طرق الاستلام");
  const scope = branchTitle + " · " + channelTitle;
  async function save(format: "xlsx" | "csv") {
    if (!d) return;
    setBusy(true);
    notify(false);
    try {
      await exportReport(d, t, scope, format, rtl);
    } catch {
      notify(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="rp" aria-busy={loading}>
      <header className="rp-row rp-head">
        <div>
          <h1>
            {t(
              "Analiz ve raporlar",
              "Analytics & reports",
              "التحليلات والتقارير",
            )}
          </h1>
          <p>
            {d?.store}{" "}
            {d && " · " + date(d.start, true) + " – " + date(d.end, true)}
          </p>
        </div>
        <div className="rp-tools">
          <button
            onClick={() => reload((n) => n + 1)}
            aria-label={t("Yenile", "Refresh", "تحديث")}
            disabled={loading}
          >
            ↻
          </button>
          <button
            disabled={loading || !d || !!error}
            onClick={() => void save("csv")}
          >
            CSV
          </button>
          <button
            disabled={loading || !d || !!error}
            onClick={() => window.print()}
            title={t(
              "Yazdır veya PDF kaydet",
              "Print or save PDF",
              "طباعة أو حفظ PDF",
            )}
          >
            PDF
          </button>
          <button
            className="rp-primary"
            disabled={loading || !d || busy || !!error}
            onClick={() => void save("xlsx")}
          >
            {busy ? "…" : "↓ Excel"}
          </button>
        </div>
      </header>
      <div className="rp-row rp-control">
        <nav>
          {[
            ["overview", t("Genel bakış", "Overview", "نظرة عامة")],
            ["service", t("Servis", "Service", "الخدمة")],
            ["orders", l.orders],
          ].map(([k, v]) => (
            <button key={k} aria-pressed={tab === k} onClick={() => go(k)}>
              {v}
            </button>
          ))}
        </nav>
        <div className="rp-tools">
          <select
            aria-label={l.branch}
            value={branch}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">
              {t("Tüm şubeler", "All branches", "كل الفروع")}
            </option>
            {Object.entries(d?.branches ?? {}).map(([id, v]) => (
              <option key={id} value={id}>
                {v}
              </option>
            ))}
            <option value="none">{l.unassigned}</option>
          </select>
          <select
            aria-label={l.channel}
            value={channel}
            onChange={(e) => mode(e.target.value)}
          >
            <option value="">
              {t("Tüm teslim şekilleri", "All fulfilment", "كل طرق الاستلام")}
            </option>
            {Object.entries(l.modes).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            aria-label={t("Tarih", "Date range", "الفترة")}
            value={period}
            onChange={(e) => {
              if (e.target.value === "custom" && d)
                dates({ start: d.start, end: d.end });
              range(e.target.value);
            }}
          >
            <option value="1">{t("Bugün", "Today", "اليوم")}</option>
            {[7, 30, 90, 365].map((n) => (
              <option key={n} value={n}>
                {t(
                  "Son " + n + " gün",
                  "Last " + n + " days",
                  "آخر " + n + " يومًا",
                )}
              </option>
            ))}
            <option value="custom" disabled={!d}>
              {t("Tarih seç", "Custom dates", "فترة مخصصة")}
            </option>
          </select>
        </div>
      </div>
      {period === "custom" && custom && (
        <form
          className="rp-dates"
          onSubmit={(e) => {
            e.preventDefault();
            const values = new FormData(e.currentTarget);
            dates({
              start: String(values.get("start")),
              end: String(values.get("end")),
            });
          }}
        >
          <label>
            {t("Başlangıç", "From", "من")}{" "}
            <input
              name="start"
              type="date"
              required
              defaultValue={custom.start}
              max={d?.today}
            />
          </label>
          <label>
            {t("Bitiş", "To", "إلى")}{" "}
            <input
              name="end"
              type="date"
              required
              defaultValue={custom.end}
              max={d?.today}
            />
          </label>
          <button className="rp-primary">
            {t("Uygula", "Apply", "تطبيق")}
          </button>
        </form>
      )}
      {(error || issue) && (
        <p role="alert">
          {error ||
            t(
              "Dosya oluşturulamadı.",
              "Export failed. Please retry.",
              "تعذر إنشاء الملف.",
            )}
        </p>
      )}
      {loading && (
        <p role="status">
          {t("Yükleniyor…", "Loading report…", "جارٍ التحميل…")}
        </p>
      )}
      {d && !loading && !error && (
        <>
          <p className="rp-print">
            {scope} · {d.timezone}
          </p>
          <div className="rp-meta">
            {t("Karşılaştırma", "Compared with", "مقارنة مع")}{" "}
            {date(d.prior, true)} – {date(d.prior_end, true)} · {d.timezone}
          </div>
          <Summary d={d} f={f} />
          {!d.orders && (
            <p className="rp-note">
              {t(
                "Bu seçimde sipariş yok.",
                "No orders for these filters.",
                "لا توجد طلبات بهذه الفلاتر.",
              )}
            </p>
          )}
          <div className={tab === "overview" ? "rp-stack" : "rp-print"}>
            <Breakdown d={d} f={f} choose={choose} />
          </div>
          <div
            className={tab === "service" ? "rp-service" : "rp-print rp-service"}
          >
            <h2 className="rp-print">
              {d.store} · {scope} · {date(d.start)} – {date(d.end, true)}
            </h2>
            <Service data={d} />
          </div>
          {tab === "orders" && <Ledger query={query} key={query} f={f} />}
          <p className="rp-note">
            {d.priced} / {d.collected} ·{" "}
            {t(
              "Net satış, teslim edilmiş fiyatlı siparişleri indirim ve iadelerden sonra gösterir. Bahşiş hariçtir. İadeler sipariş tarihine yazılır. Planlı siparişler hazırlık ortalamasına dahil değildir.",
              "Net sales cover priced, collected orders after discounts and refunds, excluding tips. Refunds adjust the original order date. Scheduled orders are excluded from prep time.",
              "صافي المبيعات للطلبات المستلمة ذات الأسعار بعد الخصم والاسترداد، دون الإكراميات. يُنسب الرد لتاريخ الطلب الأصلي. تُستثنى الطلبات المجدولة من وقت التحضير.",
            )}{" "}
            {t(
              "Tutarlar tahsilat teyidi değildir.",
              "Order values do not confirm payment.",
              "المبالغ لا تؤكد الدفع.",
            )}
          </p>
          <p className="rp-note rp-screen">
            {t(
              "Excel tüm özetleri, CSV günlük toplamları, PDF genel bakış ve servis raporunu içerir.",
              "Excel includes all summaries. CSV gives daily totals. PDF prints the overview and service report.",
              "يتضمن Excel كل الملخصات وCSV الإجماليات اليومية وPDF الملخص والخدمة.",
            )}
          </p>
        </>
      )}
    </div>
  );
}
