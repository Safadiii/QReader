"use client";

import { useEffect, useState } from "react";
import { duration } from "@/components/kitchen/KitchenScreen";
import { tt, useLang } from "@/lib/i18n";
import "./analytics.css";

type Data = {
  days: number;
  orders: number;
  collected: number;
  cancelled: number;
  scanned: number;
  customers_coming: number;
  avg_prep_seconds: number | null;
  avg_pickup_seconds: number | null;
  avg_rating: number | null;
  ratings: number;
  per_day: { date: string; orders: number }[];
  per_hour: { weekday: number; hour: number; orders: number }[];
  prep_by_hour: { hour: number; avg_prep_seconds: number | null }[];
};

const RANGES = [
  { days: 7, tr: "Son 7 gün", en: "Last 7 days" },
  { days: 30, tr: "Son 30 gün", en: "Last 30 days" },
  { days: 90, tr: "Son 90 gün", en: "Last 90 days" },
  { days: 365, tr: "Son 1 yıl", en: "Last year" },
];

// The backend counts weekdays from Monday = 0.
const WEEKDAYS = [
  ["Pzt", "Mon", "الإثنين"],
  ["Sal", "Tue", "الثلاثاء"],
  ["Çar", "Wed", "الأربعاء"],
  ["Per", "Thu", "الخميس"],
  ["Cum", "Fri", "الجمعة"],
  ["Cmt", "Sat", "السبت"],
  ["Paz", "Sun", "الأحد"],
];
const HOURS = Array.from({ length: 24 }, (_, h) => h);

const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "—");
const shortDate = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;
const hourLabel = (h: number) => `${String(h).padStart(2, "0")}:00`;

/** A round number at or above `max`, so the axis reads cleanly. */
function niceMax(max: number) {
  if (max <= 5) return 5;
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  return Math.ceil(max / step) * step;
}

function downloadCsv(data: Data) {
  const rows = [["date", "orders"], ...data.per_day.map((d) => [d.date, String(d.orders)])];
  const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `qreader-orders-${data.days}d.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function Analytics() {
  const { lang, t } = useLang();
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [table, setTable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/kitchen/analytics?days=${days}`, { cache: "no-store" })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) throw new Error(body.error ?? tt("Analizler yüklenemedi.", "Can't load analytics."));
        setData(body);
        setError(null);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message === "Failed to fetch" ? tt("Sunucuya ulaşılamıyor.", "Can't reach the server.") : err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [days]);

  const tiles = data
    ? [
        { label: t("Sipariş", "Orders"), value: String(data.orders) },
        { label: t("Ort. hazırlık süresi", "Avg. prep time"), value: duration(data.avg_prep_seconds, lang) },
        { label: t("Hazırdan teslime", "Pickup after ready"), value: duration(data.avg_pickup_seconds, lang) },
        { label: t("QR okutan", "Scanned the QR"), value: percent(data.scanned, data.orders) },
        { label: t("“Geliyorum” diyen", "Tapped “I'm coming”"), value: String(data.customers_coming) },
        {
          label: `${t("Ort. puan", "Avg. rating")} (${data.ratings})`,
          value: data.avg_rating === null ? "—" : `★ ${data.avg_rating.toFixed(1)}`,
        },
      ]
    : [];

  const dayMax = data ? niceMax(Math.max(...data.per_day.map((d) => d.orders), 0)) : 5;
  const hourCount = new Map(data?.per_hour.map((h) => [`${h.weekday}-${h.hour}`, h.orders]));
  const hourMax = Math.max(...(data?.per_hour.map((h) => h.orders) ?? []), 0);
  const prepMax = Math.max(...(data?.prep_by_hour.map((h) => h.avg_prep_seconds ?? 0) ?? []), 0);

  return (
    <div className="an-page">
      <header className="an-top">
        <div>
          <h1 className="an-title">{t("Analiz", "Analytics")}</h1>
        </div>
        <div className="an-controls">
          <select
            className="an-select"
            aria-label={t("Tarih aralığı", "Date range")}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            {RANGES.map((r) => (
              <option key={r.days} value={r.days}>
                {t(r.tr, r.en)}
              </option>
            ))}
          </select>
          <button className="an-button" disabled={!data} onClick={() => data && downloadCsv(data)}>
            {t("CSV indir", "Export CSV")}
          </button>
        </div>
      </header>

      {error && (
        <div className="an-notice" role="status">
          {error}
        </div>
      )}

      {data && (
        <>
          <dl className="an-tiles">
            {tiles.map((tile) => (
              <div key={tile.label}>
                <dt>{tile.label}</dt>
                <dd>{tile.value}</dd>
              </div>
            ))}
          </dl>

          <section className="an-card">
            <div className="an-cardTop">
              <h2>
                {t("Günlük sipariş", "Orders per day")}
              </h2>
              <button className="an-link" onClick={() => setTable((v) => !v)} aria-pressed={table}>
                {table ? t("Grafik", "Chart") : t("Tablo", "Table")}
              </button>
            </div>
            {table ? (
              <div className="an-tableWrap">
                <table className="an-table">
                  <thead>
                    <tr>
                      <th>{t("Tarih", "Date")}</th>
                      <th>{t("Sipariş", "Orders")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...data.per_day].reverse().map((d) => (
                      <tr key={d.date}>
                        <td>{d.date}</td>
                        <td>{d.orders}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="an-chart">
                <div className="an-axis" aria-hidden>
                  <span>{dayMax}</span>
                  <span>{dayMax / 2}</span>
                  <span>0</span>
                </div>
                <div className="an-plot">
                  <div className="an-bars" data-dense={data.per_day.length > 60}>
                    {data.per_day.map((d) => (
                      <div
                        key={d.date}
                        className="an-barSlot"
                        tabIndex={0}
                        aria-label={`${d.date}: ${d.orders} ${t("sipariş", "orders")}`}
                      >
                        <div className="an-bar" style={{ height: `${(d.orders / dayMax) * 100}%` }} />
                        <div className="an-tip">
                          <b>{d.orders}</b> {t("sipariş", "orders")}
                          <span>{d.date}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="an-xLabels" aria-hidden>
                    <span>{shortDate(data.per_day[0].date)}</span>
                    <span>{shortDate(data.per_day[data.per_day.length - 1].date)}</span>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="an-card">
            <div className="an-cardTop">
              <h2>
                {t("Yoğun saatler", "Peak hours")}
              </h2>
              <div className="an-scale" aria-hidden>
                0
                <i data-level="1" />
                <i data-level="2" />
                <i data-level="3" />
                <i data-level="4" />
                {hourMax}
              </div>
            </div>
            <div className="an-heatWrap">
              <div className="an-heat" role="table" aria-label={t("Gün ve saate göre siparişler", "Orders by weekday and hour")}>
                <div className="an-heatRow" role="row" aria-hidden>
                  <span />
                  {HOURS.map((h) => (
                    <span key={h} className="an-heatHour">
                      {h % 3 === 0 ? h : ""}
                    </span>
                  ))}
                </div>
                {WEEKDAYS.map(([trName, enName, arName], w) => {
                  const name = t(trName, enName, arName);
                  return (
                  <div key={enName} className="an-heatRow" role="row">
                    <span className="an-heatDay" role="rowheader">
                      {name}
                    </span>
                    {HOURS.map((h) => {
                      const n = hourCount.get(`${w}-${h}`) ?? 0;
                      const level = n === 0 ? 0 : Math.max(1, Math.ceil((n / hourMax) * 4));
                      return (
                        <span
                          key={h}
                          className="an-cell"
                          role="cell"
                          tabIndex={n ? 0 : undefined}
                          data-level={level}
                          aria-label={`${name}, ${hourLabel(h)}: ${n} ${t("sipariş", "orders")}`}
                        >
                          {n > 0 && (
                            <span className="an-tip">
                              <b>{n}</b> {t("sipariş", "orders")}
                              <span>
                                {name}, {hourLabel(h)}
                              </span>
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="an-card">
            <div className="an-cardTop">
              <h2>
                {t("Saate göre hazırlık süresi", "Prep time by hour")}
              </h2>
            </div>
            {prepMax === 0 ? (
              <p className="an-empty">{t("Henüz hazırlanan sipariş yok.", "No orders have been made ready yet.")}</p>
            ) : (
              <div className="an-chart">
                <div className="an-axis" aria-hidden>
                  <span>{duration(prepMax, lang)}</span>
                  <span>{duration(prepMax / 2, lang)}</span>
                  <span>0</span>
                </div>
                <div className="an-plot">
                  <div className="an-bars">
                    {data.prep_by_hour.map((h) => (
                      <div
                        key={h.hour}
                        className="an-barSlot"
                        tabIndex={h.avg_prep_seconds ? 0 : undefined}
                        aria-label={`${hourLabel(h.hour)}: ${duration(h.avg_prep_seconds, lang)}`}
                      >
                        <div
                          className="an-bar"
                          style={{ height: `${((h.avg_prep_seconds ?? 0) / prepMax) * 100}%` }}
                        />
                        {h.avg_prep_seconds !== null && (
                          <div className="an-tip">
                            <b>{duration(h.avg_prep_seconds, lang)}</b>
                            <span>{hourLabel(h.hour)}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="an-xLabels" aria-hidden>
                    <span>00:00</span>
                    <span>12:00</span>
                    <span>23:00</span>
                  </div>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}