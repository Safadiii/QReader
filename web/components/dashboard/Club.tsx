import { QrCode } from "@/components/display/QrCode";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import "./club.css";

type Config = {
  silver: number;
  gold: number;
  rate: number;
  cashback: number;
  rewards: [string, number][];
};
type Member = {
  code: string;
  name: string;
  credit: number;
  points: number;
  orders: number;
  stamps: number;
  tier: number;
  consent: boolean;
  days: number;
  perks: { id: string; title: string }[];
};
type Data = {
  store: string;
  owner: boolean;
  delivery: {
    web: boolean;
    apple: boolean;
    google: boolean;
    googlePublic: boolean;
    subscriptions: number;
    counts: Record<string, number>;
  };
  config: Config;
  members: Member[];
  goal: number;
  events: {
    code: string;
    kind: string;
    at: string;
    detail: string;
    points: number;
    credit: number;
  }[];
  campaigns: {
    id: string;
    kind: string;
    message: string;
    perk?: string;
    posted: number;
    opened: number;
    returned: number;
    active: boolean;
    done: boolean;
    start: number;
    days: number;
  }[];
  inbox: { code: string; message: string }[];
  gift?: string;
  outstanding: number;
  preview?: Member[];
};
const money = (v: number) => "₺" + (v / 100).toFixed(2);
const kinds = ["all", "close", "ready", "inactive", "first", "birthday"];
async function request(body: object) {
  const r = await fetch("/api/kitchen/loyalty/club", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const d = await r.json();
  if (!r.ok)
    throw Error(typeof d.error === "string" ? d.error : "Check your entries");
  return d as Data;
}
export function Club({
  tab,
  segment,
  days,
  copy,
  updated,
}: {
  tab: number;
  segment: number;
  days: number;
  copy: string;
  updated: () => void;
}) {
  const { t } = useLang();
  const [data, set] = useState<Data>(),
    [cfg, edit] = useState<Config>(),
    [code, select] = useState(""),
    [status, tell] = useState(""),
    [busy, wait] = useState(false);
  const [googlePreview, showGoogle] = useState(true);
  const [approval, authorize] = useState("");
  const [sum, amount] = useState("150"),
    [ref, receipt] = useState(""),
    [perk, name] = useState("Filtre kahve"),
    [token, enter] = useState("");
  const [when, schedule] = useState(""),
    [bonus, attach] = useState(""),
    [trigger, pick] = useState(5),
    [delay, after] = useState(21),
    [msg, write] = useState("");
  const [csv, load] = useState(
      process.env.NODE_ENV==="production"?"code,name,stamps,points\n":"code,name,stamps,points\nCAFE0071,Deniz,4,210\nCAFE0072,Ece,2,90",
    ),
    [checked, check] = useState("");
  useEffect(() => {
    let active = true;
    request({})
      .then((d) => {
        if (active) {
          set(d);
          edit(d.config);
        }
      })
      .catch((e) => {
        if (active) tell(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  async function act(action: string, options: object = {}) {
    wait(true);
    tell("");
    try {
      const d = await request({
        action,
        id: crypto.randomUUID(),
        code: member?.code,
        ...options,
      });
      set(d);
      edit(d.config);
      if (action === "check") check(csv);
      if (action === "import") {
        updated();
        check("");
        load("code,name,stamps,points\n");
      }
      if (action === "credit") authorize("");
      if (action === "sale") receipt("");
      if (action === "claim") enter("");
      tell(
        action === "check"
          ? t("Kontrol edildi", "Validated")
          : t("Kaydedildi", "Saved"),
      );
    } catch (e) {
      tell(String(e));
    } finally {
      wait(false);
    }
  }
  if (!data || !cfg) return <div role="status">{status || "…"}</div>;
  const m = data.members,
    member = m.find((x) => x.code === code) ?? m[0],
    cents = Math.round(Number(sum) * 100);
  const tiers = [
    t("Bronz", "Bronze"),
    t("Gümüş", "Silver"),
    t("Altın", "Gold"),
  ];
  const labels = [
    t("Tümü", "All"),
    t("Son damga", "One away"),
    t("Ödül hazır", "Reward ready"),
    t("Pasif", "Win back"),
    t("İlk sipariş", "Welcome"),
    t("Doğum günü", "Birthday"),
  ];
  const eligible = m.filter(
    (x) =>
      x.consent &&
      [
        true,
        x.stamps === data.goal - 1,
        x.stamps >= data.goal,
        x.orders > 0 && x.days >= days,
        x.orders === 1,
      ][segment],
  ).length;
  const repeat = m.filter((x) => x.orders >= 2).length,
    active = m.filter((x) => x.orders > 0).length;
  const sample = [
    t(
      "İyi ki doğdun! Bugün kahve molasında buluşalım.",
      "Happy birthday! Join us for coffee today.",
    ),
    t(
      "Seni özledik. Yine bekleriz!",
      "We miss you. Come by for a cup this week.",
    ),
    t(
      "Hoş geldin! İlk damgan kartında.",
      "Welcome! Your first stamp is on your card.",
    ),
  ][[5, 3, 4].indexOf(trigger)];
  const message = tab === 1 ? copy : msg || sample;
  const price = (
    <label>
      {t("Tutar", "Amount")} · ₺
      <input
        type="number"
        min=".01"
        step=".01"
        value={sum}
        onChange={(e) => {
          amount(e.target.value);
          authorize("");
        }}
      />
    </label>
  );
  const card = (
    <div>
      <select
        aria-label="Card"
        value={member?.code || ""}
        onChange={(e) => {
          select(e.target.value);
          authorize("");
        }}
      >
        {m.map((x) => (
          <option key={x.code} value={x.code}>
            {x.code}　{x.name}
          </option>
        ))}
      </select>
      {member && tab === 8 && googlePreview ? (
        <div className="cb-google">
          <div>
            <b>ALOCUP</b>
            <span>{data.store}</span>
          </div>
          <div>
            <span>
              {t("Damga", "Stamps")}
              <strong>
                {member.stamps}/{data.goal}
              </strong>
            </span>
            <span>
              {tiers[member.tier]}
              <strong>
                {member.points} {t("puan", "pts")} · {money(member.credit)}
              </strong>
            </span>
          </div>
          <div className="cb-google-qr" aria-hidden>
            <QrCode value={member.code} />
          </div>
          <small>
            {member.code.slice(0, 4)}-{member.code.slice(4)}
          </small>
        </div>
      ) : (
        member && (
          <div
            className={
              tab === 8 ? "cb-pass cb-sage" : "cb-pass tint" + member.tier
            }
          >
            <b>ALOCUP　 /　 {tiers[member.tier]}</b>
            <h2>
              {member.points} {t("puan", "pts")}　·　{money(member.credit)}
            </h2>
            <span>
              {member.name}　{member.orders}{" "}
              {t("sipariş", member.orders === 1 ? "order" : "orders")}　·　
              {member.stamps} / {data.goal} {t("damga", "stamps")}
            </span>
          </div>
        )
      )}
    </div>
  );
  return (
    <fieldset className="cb" disabled={busy}>
      <div role="status">{busy ? "…" : status}</div>
      {!data.owner && [3, 5, 7].includes(tab) && (
        <small>
          {t(
            "Programı değiştirmek, kod oluşturmak ve içe aktarmak için işletme sahibi yetkisi gerekir.",
            "Only owners can change program settings, issue gift codes or import members.",
          )}
        </small>
      )}
      {tab === 3 && (
        <>
          <div className="cb-three">
            {tiers.map((title, i) => (
              <div key={title} className={"cb-pass tint" + i}>
                <b>✦　{title}</b>
                <h2>{m.filter((x) => x.tier === i).length}</h2>
                <small>
                  {[0, data.config.silver, data.config.gold][i]}+{" "}
                  {t("sipariş", "orders")}
                </small>
              </div>
            ))}
          </div>
          <div className="lc-campaign">
            <div>
              <h3>{t("Üyelik seviyeleri", "Tier thresholds")}</h3>
              <div className="cb-pair">
                {(["silver", "gold", "rate", "cashback"] as const).map(
                  (k, i) => (
                    <label key={k}>
                      {
                        [
                          tiers[1],
                          tiers[2],
                          t("Puan / ₺1", "Points / ₺1"),
                          t("İade %", "Cashback %"),
                        ][i]
                      }
                      <input
                        type="number"
                        min={0}
                        value={cfg[k]}
                        onChange={(e) =>
                          edit({ ...cfg, [k]: Number(e.target.value) })
                        }
                      />
                    </label>
                  ),
                )}
              </div>
              <div className="lc-proof">
                ₺150 →{" "}
                <b>
                  {150 * cfg.rate} {t("puan", "pts")} +{" "}
                  {money(150 * cfg.cashback)}
                </b>
                <br />
                <small>
                  {t(
                    "Mobil sipariş tesliminde veya kasaya girilen fişle. İade mağaza bakiyesidir.",
                    "Earn on collected mobile orders or manual receipts. Cashback is store credit. Set either rate to zero to switch it off.",
                  )}
                </small>
              </div>
            </div>
            <div>
              <h3>{t("Ödüller · puan", "Rewards · point cost")}</h3>
              {cfg.rewards.map(([title, n], i) => (
                <div className="cb-row" key={i}>
                  <input
                    aria-label={"Reward " + i}
                    value={title}
                    onChange={(e) =>
                      edit({
                        ...cfg,
                        rewards: cfg.rewards.map((r, j) =>
                          j === i ? [e.target.value, n] : r,
                        ),
                      })
                    }
                  />
                  <input
                    type="number"
                    aria-label={"Cost " + i}
                    min="1"
                    value={n}
                    onChange={(e) =>
                      edit({
                        ...cfg,
                        rewards: cfg.rewards.map((r, j) =>
                          j === i ? [title, +e.target.value] : r,
                        ),
                      })
                    }
                  />
                </div>
              ))}
              <button
                className="cb-main"
                disabled={!data.owner}
                onClick={() => act("config", cfg)}
              >
                {t("Programı kaydet", "Save program")}
              </button>
            </div>
          </div>
        </>
      )}
      {(tab === 4 || tab === 5) && (
        <div className="lc-campaign">
          <div>
            {card}
            {tab === 4 ? (
              <>
                {price}
                <label>
                  {t("Fiş no", "Receipt number")}
                  <input
                    value={ref}
                    onChange={(e) => receipt(e.target.value)}
                    placeholder="M-104"
                  />
                </label>
                <label>
                  {t(
                    "Bakiye için müşteri kodu · 2 dakika",
                    "Customer approval for credit · 2 min",
                  )}
                  <input
                    inputMode="numeric"
                    autoComplete="off"
                    value={approval}
                    maxLength={6}
                    onChange={(e) =>
                      authorize(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="000000"
                  />
                </label>
                <small>
                  {t(
                    "Sadece manuel fiş. Mobil siparişleri tekrar eklemeyin. Damga eklenmez.",
                    "Manual spend only. Exclude mobile orders. This adds no stamp or visit.",
                  )}
                </small>
                <div className="lc-tools">
                  <button
                    disabled={!member || !ref.trim() || !(cents > 0)}
                    onClick={() => act("sale", { amount: cents, label: ref })}
                  >
                    {t("Fişi işle", "Record receipt")}
                  </button>
                  <button
                    disabled={
                      !member ||
                      !(cents > 0) ||
                      member.credit < cents ||
                      approval.length !== 6
                    }
                    onClick={() => act("credit", { amount: cents, approval })}
                  >
                    {t("Bakiye kullan", "Use credit")}
                  </button>
                </div>
              </>
            ) : (
              <>
                <label>
                  {t("İkram", "Complimentary item")}
                  <input value={perk} onChange={(e) => name(e.target.value)} />
                </label>
                <button
                  disabled={!member || !perk.trim()}
                  onClick={() => act("comp", { label: perk })}
                >
                  {t("İkram ekle", "Give to member")}
                </button>
              </>
            )}
          </div>
          <div>
            {tab === 4 ? (
              <>
                <h3>{t("Ödül kullan", "Redeem at counter")}</h3>
                {cfg.rewards.map(([title, n], i) => (
                  <button
                    className="cb-line"
                    key={i}
                    disabled={!member || member.points < n}
                    onClick={() =>
                      act("redeem", { amount: i, label: title + "/" + n })
                    }
                  >
                    {title}
                    <b>{n} →</b>
                  </button>
                ))}
                {member?.perks.map((x) => (
                  <button
                    className="cb-line"
                    key={x.id}
                    onClick={() => act("use", { label: x.id })}
                  >
                    {x.title}
                    <b>{t("İkram", "Comp")} →</b>
                  </button>
                ))}
                <h3>{t("Kart mesajları", "Card inbox")}</h3>
                {data.inbox
                  .filter((i) => i.code === member?.code)
                  .reverse()
                  .map((i, j) => (
                    <p key={j}>{i.message}</p>
                  ))}
                {!data.inbox.some((i) => i.code === member?.code) && "—"}
              </>
            ) : (
              <>
                <h3>{t("Hediye kartı", "Gift card")}</h3>
                <small>
                  {t(
                    "Promosyon kodu · Ödeme alınmaz",
                    "Promotional credit · No payment collected",
                  )}{" "}
                  · {money(data.outstanding)} {t("bekliyor", "unclaimed")}
                </small>
                {price}
                <button
                  className="cb-main"
                  disabled={!data.owner || !(cents > 0)}
                  onClick={() => act("issue", { amount: cents })}
                >
                  {t("Kod oluştur", "Issue gift code")}
                </button>
                {data.gift && (
                  <div className="lc-proof">
                    <small>
                      {t(
                        "Şimdi kopyala · Tek gösterim",
                        "Copy now · Shown once",
                      )}
                    </small>
                    <strong style={{ display: "block", userSelect: "all" }}>
                      {data.gift}
                    </strong>
                  </div>
                )}
                <label>
                  {t("Hediye kodu", "Gift code")}
                  <input
                    value={token}
                    onChange={(e) => enter(e.target.value)}
                  />
                </label>
                <button
                  disabled={!member || !token}
                  onClick={() => act("claim", { label: token })}
                >
                  {t("Karta yükle", "Load onto")} {member?.code}
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {(tab === 4 || tab === 5) && (
        <div className="lc-list">
          <table>
            <tbody>
              {data.events
                .filter(
                  (e) =>
                    e.code === member?.code ||
                    (tab === 5 && e.kind === "issue"),
                )
                .reverse()
                .map((e, i) => (
                  <tr key={i}>
                    <td>{new Date(e.at).toLocaleString()}</td>
                    <td>{e.kind}</td>
                    <td>{e.detail}</td>
                    <td>
                      {e.points} {t("puan", "pts")}
                    </td>
                    <td>{money(e.credit)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
      {(tab === 6 || tab === 1) && (
        <div className="lc-campaign">
          <div>
            {tab === 6 ? (
              <>
                <h3>{t("Otomatik kart mesajı", "Automatic inbox message")}</h3>
                <div className="lc-segments">
                  {[5, 3, 4].map((i) => (
                    <button
                      aria-pressed={i === trigger}
                      key={i}
                      onClick={() => {
                        pick(i);
                        write("");
                      }}
                    >
                      {labels[i]}
                    </button>
                  ))}
                </div>
                {trigger === 3 && (
                  <label>
                    {t("Gün", "Days away")}
                    <input
                      type="number"
                      value={delay}
                      onChange={(e) => after(+e.target.value)}
                    />
                  </label>
                )}
                <textarea
                  aria-label="Message"
                  rows={3}
                  maxLength={160}
                  value={message}
                  onChange={(e) => write(e.target.value)}
                />
              </>
            ) : (
              <h3>
                {eligible} {t("izinli kart", "eligible cards now")}
              </h3>
            )}
            <label>
              {t(
                "İkram ekle (isteğe bağlı)",
                "Attach a complimentary item (optional)",
              )}
              <input
                maxLength={60}
                placeholder="Espresso"
                value={bonus}
                onChange={(e) => attach(e.target.value)}
              />
            </label>
            <label>
              {t("Başlangıç · boşsa hemen", "Start · leave blank for now")}
              <input
                type="datetime-local"
                value={when}
                onChange={(e) => schedule(e.target.value)}
              />
            </label>
            <button
              className="cb-main"
              disabled={!message.trim()}
              onClick={() =>
                act("campaign", {
                  kind: kinds[tab === 1 ? segment : trigger],
                  label: message,
                  perk: bonus,
                  days: tab === 1 ? days : delay,
                  repeat: tab === 6,
                  start: when ? Date.parse(when) / 1000 : 0,
                })
              }
            >
              {tab === 6
                ? t("Kuralı etkinleştir", "Activate rule")
                : when
                  ? t("Planla", "Schedule")
                  : t("Gelen kutusuna ekle", "Post to inbox")}
            </button>
          </div>
          <div className="lc-proof">
            <b>{t("Sadece izinli kartlar", "Opted-in cards only")}</b>
            <p>
              {tab === 1
                ? t(
                    "Hedef kitle gönderim anında belirlenir.",
                    "Audience is evaluated at posting time.",
                  )
                : [
                    t(
                      "Yılda bir kez.",
                      "Once per birthday, using the café’s local date.",
                    ),
                    t(
                      "Her pasif dönemde bir kez.",
                      "Once per inactive period, reset after a confirmed order.",
                    ),
                    t(
                      "İlk siparişte bir kez.",
                      "Once for cards with one confirmed order, including current members.",
                    ),
                  ][[5, 3, 4].indexOf(trigger)]}
            </p>
            <small>
              {t(
                "Kart gelen kutusuna ve bildirim izni veren tarayıcılara gönderilir.",
                "Posts to the card inbox. Only subscribed browsers also receive campaign push.",
              )}
            </small>
          </div>
        </div>
      )}
      {tab === 7 && (
        <div className="lc-campaign">
          <div>
            <h3>{t("CSV aktarımı", "Move your members")}</h3>
            <input
              aria-label="CSV"
              type="file"
              accept=".csv"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) load(await f.text());
              }}
            />
            <textarea
              aria-label="CSV data"
              rows={6}
              value={csv}
              onChange={(e) => load(e.target.value)}
            />
            <div className="lc-tools">
              <button onClick={() => act("check", { csv })}>
                {t("Kontrol et", "Validate CSV")}
              </button>
              <button
                disabled={!data.owner || !data.preview || checked !== csv}
                onClick={() => act("import", { csv })}
              >
                {t("İçe aktar", "Import")} {data.preview?.length}
              </button>
            </div>
          </div>
          <div className="lc-proof">
            <b>{t("500 karta kadar", "Up to 500 cards")}</b>
            <p>
              {t(
                "8 harf/rakam. Pazarlama izni aktarılmaz.",
                "Use unique eight-character letters and numbers. Marketing consent stays off. Duplicate cards block the entire file.",
              )}
            </p>
            {checked === csv &&
              data.preview?.slice(0, 10).map((c) => (
                <p key={c.code}>
                  {c.name} · {c.code} · {c.stamps} ✦ · {c.points} pts
                </p>
              ))}
          </div>
        </div>
      )}
      {tab === 8 && (
        <>
          <div className="cb-three">
            {[
              t("Tekrar gelen", "Repeat rate"),
              t("Tekrar gelen kart", "Returning cards"),
              t("İzinli", "Opted in"),
            ].map((title, i) => (
              <div key={title} className={"cb-pass tint" + i}>
                <b>{title}</b>
                <h2>
                  {
                    [
                      active ? Math.round((100 * repeat) / active) + "%" : "—",
                      repeat + " / " + active,
                      m.filter((x) => x.consent).length,
                    ][i]
                  }
                </h2>
              </div>
            ))}
          </div>
          <small>
            {t(
              "En az iki onaylı sipariş. Dönüş için mesajdan sonraki 14 gün sayılır.",
              "Repeat rate counts cards with 2+ confirmed orders among ordering cards. Returns count messages followed by a confirmed order within 14 days. This is association, not proof of impact.",
            )}
          </small>
        </>
      )}
      {tab === 8 && (
        <div className="lc-campaign">
          <div>
            <h3>{t("Cüzdan önizlemesi", "Wallet preview")}</h3>
            <div className="lc-segments" style={{ marginBottom: 12 }}>
              <button
                aria-pressed={googlePreview}
                onClick={() => showGoogle(true)}
              >
                Google Wallet
              </button>
              <button
                aria-pressed={!googlePreview}
                onClick={() => showGoogle(false)}
              >
                Apple Wallet
              </button>
            </div>
            {card}
            <h3>{t("Bildirim önizlemesi", "Push preview")}</h3>
            <div className="cb-alert">
              <i>A</i>
              <div>
                <b>{data.store}</b>
                <p>
                  {data.inbox.filter((i) => i.code === member?.code).at(-1)
                    ?.message ??
                    t(
                      "Bu karta mesaj gönderilmedi.",
                      "No messages for this card.",
                    )}
                </p>
              </div>
            </div>
            <small>
              {t(
                "Örnek görünüm · Gerçek kart düzeni cihaza göre değişir.",
                "Latest inbox message · Display varies by device.",
              )}
            </small>
          </div>
          <div className="lc-proof">
            <b>{t("Dağıtım · Son 30 gün", "Delivery · Last 30 days")}</b>
            {(["web", "apple", "google"] as const).map((k, i) => (
              <div className="cb-rule" key={k}>
                <strong>
                  {["Web Push", "Apple Wallet", "Google Wallet"][i]}
                </strong>{" "}
                ·{" "}
                {k==="google"&&data.delivery.google&&!data.delivery.googlePublic?t("Test modu","Demo mode"):data.delivery[k]
                  ? t("Yapılandırıldı", "Configured")
                  : t("Bağlı değil", "Not configured")}
                <br />
                <small>
                  {k === "web"
                    ? data.delivery.subscriptions +
                      t(" abone", " subscribed") +
                      " · " +
                      (data.delivery.counts.web_accepted ?? 0) +
                      t(" kabul", " accepted")
                    : (data.delivery.counts[k + "_refreshed"] ?? 0) +
                      t(" güncelleme", " refreshes")}{" "}
                  · {data.delivery.counts[k + "_queued"] ?? 0}{" "}
                  {t("bekliyor", "queued")} ·{" "}
                  {data.delivery.counts[k + "_failed"] ?? 0}{" "}
                  {t("hata", "failed")}
                </small>
              </div>
            ))}
            <small>
              {t(
                "Kabul, cihazda görüntülendiği anlamına gelmez.",
                "Provider acceptance does not confirm display on a device.",
              )}
            </small>
          </div>
        </div>
      )}
      {(tab === 8 || tab === 6 || tab === 1) && (
        <>
          <h3>{t("Kampanyalar", "Campaigns")}</h3>
          {!data.campaigns.length && (
            <small>{t("Henüz kampanya yok.", "No campaigns yet.")}</small>
          )}
          {data.campaigns
            .slice()
            .reverse()
            .map((r) => (
              <div key={r.id} className="cb-rule">
                <b>
                  {labels[kinds.indexOf(r.kind)]}{" "}
                  {r.kind === "inactive" && r.days + "d"}　
                  {r.start > 0 && new Date(r.start * 1000).toLocaleString()}
                </b>
                <p>
                  {r.message} {r.perk && " · ✦ " + r.perk}
                </p>
                <small>
                  {r.posted} {t("iletildi", "posted")}　·　{r.opened}{" "}
                  {t("açıldı", "opened")}　·　{r.returned}{" "}
                  {t("dönüş", "returned")}
                </small>
                　
                {!r.done && (
                  <button onClick={() => act("toggle", { label: r.id })}>
                    {r.active ? t("Duraklat", "Pause") : t("Devam", "Resume")}
                  </button>
                )}
              </div>
            ))}
        </>
      )}
    </fieldset>
  );
}
