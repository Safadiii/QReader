"use client";

import { menuLabels } from "./menu-labels";
import { useRouter } from "next/navigation";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./ordering.css";
import { PlateInput } from "./TurkishPlate";
import { isValidPlate } from "./plate";
import { CarDetails } from "./CarDetails";

import { Customize, localize, variant, type Language, type Catalog } from "./Catalog";
export type MenuItem = { catalog?: Catalog; dietary?: string; allergens?: string; best_seller?: boolean; has_photo?: boolean; id: string; category: string; name: string; description: string; price_cents: number; available: boolean };
export type PublicMenu = {
  paused_until?: string | null;
  branches?: { id:string; name:string }[];
  store_name: string;
  currency: string;
  note: string;
  items: MenuItem[];
  ordering: { available: boolean; collect: boolean; car: boolean; table: boolean };
  extras?: Extras;
};
type Extras = {
  tips: number[];
  slots: string[];
  verify_phone: boolean;
  waiter: boolean;
  codes: boolean;
  manual_accept: boolean;
  pairs: Record<string, string[]>;
};
type Quote = { subtotal_cents: number; discount_cents: number; discount_code: string | null; total_cents: number };
type Proof = { phone: string; token: string; at: number };
type Mode = "collect" | "car" | "table";

const money = (cents: number, cur: string) => `${cents % 100 === 0 ? cents / 100 : (cents / 100).toFixed(2)} ${cur}`;


export function MenuBrowser({
  token,
  menu: rawMenu,
  table: presetTable = "",
  wantsCar = false,
  wantsCollect = false,
}: {
  token: string;
  menu: PublicMenu;
  /** From a table's QR: the table is already known. */
  table?: string;
  wantsCar?: boolean;
  wantsCollect?: boolean;
}) {
  useEffect(()=>{
    try {
      const key = "menu-visit-"+token;
      const day = new Date().toLocaleDateString("en-CA",{timeZone:"Europe/Istanbul"});
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      const visitor = saved?.day===day ? saved.visitor : crypto.randomUUID();
      localStorage.setItem(key,JSON.stringify({day,visitor}));
      void fetch("/api/menu/"+encodeURIComponent(token)+"/visit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({visitor})}).catch(()=>{});
    } catch { /* Browsing also works without storage. */ }
  },[token]);
  const router = useRouter();
  const [lang,setLang] = useState<Language>("tr");
  const L = menuLabels[lang];
  const [picker,pick] = useState<MenuItem|null>(null);
  const menu = useMemo(()=>({...rawMenu,items:rawMenu.items.map(i=>localize(i,lang))}),[rawMenu,lang]);
  const branches = menu.branches ?? [];
  const [branch,setBranch] = useState(branches.length===1 ? branches[0].id : "");
  const branchSelect = branches.length>1 && <select className="cup-branch" aria-label="Şube · Branch" value={branch} onChange={e=>setBranch(e.target.value)}>
    <option value="">{L.branch}</option>
    {branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
  </select>;
  const [cart, setCart] = useState<Record<string, number>>({});
  const [open, setOpen] = useState(false);
  const tableFixed = presetTable !== "" && menu.ordering.table;
  const [mode, setMode] = useState<Mode | null>(tableFixed ? "table" : wantsCar && menu.ordering.car ? "car" : wantsCollect && menu.ordering.collect ? "collect" : null);
  const [plate, setPlate] = useState("");
  const [carNote, setCarNote] = useState("");
  const [carColor, setCarColor] = useState("");
  const [carModel, setCarModel] = useState("");
  const [table, setTable] = useState(tableFixed ? presetTable : "");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const can = menu.ordering.available;
  const x: Extras = menu.extras ?? { tips: [], slots: [], verify_phone: false, waiter: false, codes: false, manual_accept: false, pairs: {} };
  const [codeInput, setCodeInput] = useState("");
  const [applied, setApplied] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [tipPct, setTipPct] = useState<number | "other" | null>(null);
  const [tipOther, setTipOther] = useState("");
  const [when, setWhen] = useState<"asap" | "later">("asap");
  const [slot, setSlot] = useState(x.slots[0] ?? "");
  const [phone, setPhone] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [proof, setProof] = useState<Proof | null>(null);
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [last, setLast] = useState<{ item_id: string; choices?:string[]; qty: number }[]>([]);
  const lastKey = `alocup-last:${token}`;
  const proofKey = `alocup-phone:${token}`;

  // The guest's last order and a recent phone check live on their own phone, nowhere else.
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const raw = JSON.parse(localStorage.getItem(lastKey) ?? "[]");
        if (Array.isArray(raw)) setLast(raw.filter((l) => l && typeof l.item_id === "string" && l.qty > 0).slice(0, 40));
        const p = JSON.parse(sessionStorage.getItem(proofKey) ?? "null") as Proof | null;
        if (p && Date.now() - p.at < 25 * 60_000) {
          setProof(p);
          setPhone(p.phone);
        }
      } catch {
        /* nothing saved */
      }
    }, 0);
    return () => clearTimeout(id);
  }, [lastKey, proofKey]);

  const byId = useMemo(() => new Map(menu.items.map((i) => [i.id, i])), [menu.items]);
  const repeat = last.flatMap(l => {
    const item = byId.get(l.item_id);
    const row = item && variant(item,Array.isArray(l.choices)?l.choices:[],lang);
    return row ? [{...row,qty:l.qty}] : [];
  });

  const groups = useMemo(() => {
    const g = new Map<string, MenuItem[]>();
    for (const i of menu.items) g.set(i.category || "", [...(g.get(i.category || "") ?? []), i]);
    return g;
  }, [menu.items]);

  const lines = Object.keys(cart).flatMap(key => {
    const [id,...ids] = key.split(":");
    const item = byId.get(id);
    const row = item && cart[key]>0 && variant(item,ids,lang);
    return row ? [row] : [];
  });
  const payload = lines.map(i=>({item_id:i.item_id, choices:i.choices, qty:cart[i.id]}));
  const count = lines.reduce((n, i) => n + cart[i.id], 0);
  const itemsTotal = lines.reduce((n, i) => n + cart[i.id] * i.price_cents, 0);
  // The server's numbers when it has answered; the menu prices until then.
  const subtotal = quote?.subtotal_cents ?? itemsTotal;
  const discount = quote?.discount_cents ?? 0;
  const net = subtotal - discount;
  const tip =
    x.tips.length === 0 || tipPct === null
      ? 0
      : tipPct === "other"
        ? Math.min(net, Math.max(0, Math.round((Number(tipOther.replace(",", ".")) || 0) * 100)))
        : Math.round((net * tipPct) / 100);
  const total = net + tip;

  const linesKey = JSON.stringify(lines.map((i) => [i.id, cart[i.id]]));
  // Ask the server for the numbers whenever the cart or the code changes.
  useEffect(() => {
    if (!can || lines.length === 0) return;
    let live = true;
    const ask = async (code: string | null) =>
      fetch(`/api/menu/${encodeURIComponent(token)}/quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: payload, discount_code: code, tip_cents: 0 }),
      });
    const id = setTimeout(async () => {
      try {
        let res = await ask(applied);
        let body = await res.json().catch(() => ({}));
        if (!res.ok && applied) {
          // The code stopped working (say the cart is now too small): show why, price without it.
          if (live) setApplied(null);
          if (live) setCodeError(typeof body.detail === "string" ? body.detail : null);
          res = await ask(null);
          body = await res.json().catch(() => ({}));
        } else if (live) setCodeError(null);
        if (live && res.ok) setQuote(body as Quote);
      } catch {
        /* keep the menu prices */
      }
    }, 250);
    return () => {
      live = false;
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linesKey, applied, can, token]);

  const applyCode = async () => {
    const code = codeInput.trim();
    if (!code || lines.length === 0) return;
    setCodeError(null);
    try {
      const res = await fetch(`/api/menu/${encodeURIComponent(token)}/quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: payload, discount_code: code, tip_cents: 0 }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof body.detail === "string" ? body.detail : L.fail);
      setApplied(code);
      setQuote(body as Quote);
    } catch (e) {
      setCodeError(e instanceof Error ? e.message : L.fail);
    }
  };

  // What often goes with what is in the cart; failing that, what sells best.
  const suggestions = useMemo(() => {
    const inCart = new Set(lines.map((i) => i.item_id));
    const picks: MenuItem[] = [];
    const push = (i?: MenuItem) => {
      if (i && i.available && !inCart.has(i.id) && !picks.includes(i)) picks.push(i);
    };
    for (const i of lines) for (const id of x.pairs[i.item_id] ?? []) push(byId.get(id));
    if (picks.length < 3) for (const i of menu.items) if (i.best_seller) push(i);
    return picks.slice(0, 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linesKey, menu.items, x.pairs]);

  const postJson = async (path: string, body: unknown) => {
    const res = await fetch(`/api/menu/${encodeURIComponent(token)}/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(typeof out.detail === "string" ? out.detail : L.fail);
    return out;
  };
  const sendPhoneCode = async () => {
    setPhoneBusy(true);
    setPhoneError(null);
    try {
      await postJson("phone/code", { phone });
      setCodeSent(true);
    } catch (e) {
      setPhoneError(e instanceof Error ? e.message : L.fail);
    }
    setPhoneBusy(false);
  };
  const checkPhoneCode = async () => {
    setPhoneBusy(true);
    setPhoneError(null);
    try {
      const out = await postJson("phone/verify", { phone, code: otp });
      const p = { phone: out.phone as string, token: out.token as string, at: Date.now() };
      setProof(p);
      try {
        sessionStorage.setItem(proofKey, JSON.stringify(p));
      } catch {
        /* private mode: they just verify again next time */
      }
    } catch (e) {
      setPhoneError(e instanceof Error ? e.message : L.fail);
    }
    setPhoneBusy(false);
  };
  const modes = tableFixed ? (["table"] as Mode[]) : (["collect", "car", "table"] as Mode[]).filter((m) => menu.ordering[m]);
  const active = mode ?? (modes.length === 1 ? modes[0] : null);

  const set = (id:string,qty:number) => {
    const totalQty = lines.filter(i=>i.item_id===id.split(":")[0] && i.id!==id).reduce((n,i)=>n+cart[i.id],0);
    if (qty+totalQty>20 || (qty>0 && !cart[id] && lines.length>=40)) {
      window.alert(L.limit); return;
    }
    setQuote(null);
    setCart(c=>({...c,[id]:Math.max(0,qty)}));
  };
  const choose = (i:MenuItem) => i.catalog?.groups?.length ? pick(i) : set(i.id,1);

  const ready =
    (!branches.length || !!branch) && (!applied || !!quote?.discount_code) &&
    count > 0 &&
    active !== null &&
    (active !== "car" || isValidPlate(plate)) &&
    (active !== "table" || table.trim() !== "") &&
    (!x.verify_phone || proof !== null) &&
    (when === "asap" || slot !== "");

  const send = async () => {
    if (!ready || !active) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/menu/${encodeURIComponent(token)}/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: active, branch_id: branch || null, expected_total: total,
          car_plate: active === "car" ? plate : null,
          car_note: active === "car" ? carNote : null,
          car_color: active === "car" ? carColor : null,
          car_model: active === "car" ? carModel : null,
          table_label: active === "table" ? table : null,
          customer_name: name,
          note,
          discount_code: applied,
          tip_cents: tip,
          pickup_time: when === "later" ? slot : null,
          phone: proof?.phone ?? null,
          phone_token: proof?.token ?? null,
          lines: payload,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof body.detail === "string" ? body.detail : L.fail);
      try {
        localStorage.setItem(lastKey, JSON.stringify(payload));
      } catch {
        /* no repeat button next time: fine */
      }
      router.push(`/track/${encodeURIComponent(body.token)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : L.fail);
      setBusy(false);
    }
  };

  return (
    <>
      {picker && <Customize item={picker} currency={menu.currency} lang={lang} can={can} close={()=>pick(null)} add={id=>set(id,(cart[id]??0)+1)}/>}
      <header className="pm-head">
        <div className="cup-top">{branchSelect}
          <select aria-label="Menü dili · Menu language" value={lang} onChange={e=>setLang(e.target.value as Language)}>
            <option value="tr">Türkçe</option><option value="en">English</option><option value="ar">العربية</option>
          </select>
        </div>
        <h1>{menu.store_name}</h1>
        {menu.paused_until && <p>{L.pause} {new Date(menu.paused_until).toLocaleTimeString("tr-TR",{timeZone:"Europe/Istanbul",hour:"2-digit",minute:"2-digit"})}</p>}
        {menu.note && <p>{menu.note}</p>}
        {groups.size > 1 && (
          <nav aria-label="Categories">
            {[...groups.keys()].filter(Boolean).map((c) => (
              <a key={c} href={`#c-${encodeURIComponent(c)}`}>
                {c}
              </a>
            ))}
          </nav>
        )}
      </header>

      {can && x.waiter && tableFixed && (!branches.length || branch) && <WaiterButton lang={lang} key={branch} branch={branch} token={token} table={presetTable} />}

      {can && repeat.length > 0 && repeat.length===last.length && count === 0 && (
        <button
          className="po-repeat"
          onClick={() => {
            setCart(Object.fromEntries(repeat.map((l) => [l.id, Math.min(20, l.qty)])));
            setOpen(true);
          }}
        >
          <span>
            <b>{L.again}</b>
            <small>{repeat.map((l) => `${l.qty}× ${l.name} ${l.detail}`).join(", ")}</small>
          </span>
          <i>{L.againGo}</i>
        </button>
      )}

      {[...groups.entries()].map(([cat, items]) => (
        <section key={cat || "other"} id={`c-${encodeURIComponent(cat)}`} className="pm-group">
          {cat && <h2>{cat}</h2>}
          <ul>
            {items.map((i) => (
              <li key={i.id} data-off={!i.available}>
                {i.has_photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="pm-photo" src={`/api/menu/${encodeURIComponent(token)}/photo/${i.id}`} alt="" loading="lazy" />
                )}
                <div className="pm-text" dir={lang==="ar"?"rtl":"ltr"}>
                  <b>{i.name}</b>
                  {i.best_seller && <em className="po-best">{L.best}</em>}
                  {i.description && <p>{i.description}</p>}
                  {i.dietary && <small className="cup-diet">{i.dietary}</small>}
                  {i.allergens && <p className="cup-allergy">{({tr:"Alerjenler",en:"Allergens",ar:"مسببات الحساسية"})[lang]} · {i.allergens}</p>}
                  {!can && !!i.catalog?.groups?.length && <button className="pm-add" onClick={()=>pick(i)}>{L.options}</button>}
                </div>
                <div className="pm-side">
                  <span>{i.available ? money(i.price_cents, menu.currency) : L.sold}</span>
                  {can && i.available &&
                    (cart[i.id] > 0 ? (
                      <div className="pm-step">
                        <button aria-label="−" onClick={() => set(i.id, cart[i.id] - 1)}>−</button>
                        <output>{cart[i.id]}</output>
                        <button aria-label="+" onClick={() => set(i.id, cart[i.id] + 1)}>+</button>
                      </div>
                    ) : (
                      <button className="pm-add" onClick={() => choose(i)}>
                        {L.add}
                      </button>
                    ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {can && count > 0 && !open && (
        <button className="pm-bar" onClick={() => setOpen(true)}>
          <span>{L.view} · {count}</span>
          <b>{money(itemsTotal, menu.currency)}</b>
        </button>
      )}

      {open && (
        <div className="pm-sheet" role="dialog" aria-modal="true" aria-label={L.title}>
          <div className="pm-panel" lang={lang} dir={lang==="ar"?"rtl":"ltr"}>
            <header>
              <h2>{L.title}</h2>
              <button className="pm-x" onClick={() => setOpen(false)}>{L.close}</button>
            </header>

            {branchSelect}
            <ul className="pm-lines">
              {lines.map((i) => (
                <li key={i.id}>
                  <span>{i.name}{i.detail && <small className="cup-detail">{i.detail}</small>}</span>
                  <div className="pm-step">
                    <button aria-label="−" onClick={() => set(i.id, cart[i.id] - 1)}>−</button>
                    <output>{cart[i.id]}</output>
                    <button aria-label="+" onClick={() => set(i.id, cart[i.id] + 1)}>+</button>
                  </div>
                  <b>{money(i.price_cents * cart[i.id], menu.currency)}</b>
                </li>
              ))}
            </ul>
            {count === 0 && <p className="pm-hint">—</p>}

            {suggestions.length > 0 && (
              <div className="po-recs">
                <h3>{L.goes}</h3>
                <ul>
                  {suggestions.map((i) => (
                    <li key={i.id}>
                      <span>
                        <b>{i.name}</b>
                        <small>{money(i.price_cents, menu.currency)}</small>
                      </span>
                      <button onClick={() => choose(i)}>{L.add}</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {tableFixed && <p className="pm-table">{L.tableLabel} <b>{presetTable}</b></p>}
            {!tableFixed && <h3>{L.how}</h3>}
            <div className="pm-modes" hidden={tableFixed}>
              {modes.map((m) => (
                <button key={m} data-on={active === m} onClick={() => setMode(m)}>
                  {L[m]}
                </button>
              ))}
            </div>
            {active === "car" && (
              <div className="pm-form">
                <span>{L.plate}</span>
                <PlateInput value={plate} onChange={setPlate} label={L.plate} />
                <CarDetails
                  lang={lang}
                  color={carColor}
                  model={carModel}
                  note={carNote}
                  onChange={(v) => {
                    setCarColor(v.color);
                    setCarModel(v.model);
                    setCarNote(v.note);
                  }}
                />
              </div>
            )}
            {active === "table" && !tableFixed && (
              <div className="pm-form">
                <input value={table} maxLength={20} placeholder={L.tableNo} onChange={(e) => setTable(e.target.value)} />
              </div>
            )}

            {x.slots.length > 0 && (
              <div className="po-block">
                <h3>{L.when}</h3>
                <div className="po-seg" role="radiogroup" aria-label={L.when}>
                  <button role="radio" aria-checked={when === "asap"} data-on={when === "asap"} onClick={() => setWhen("asap")}>
                    {L.asap}
                  </button>
                  <button role="radio" aria-checked={when === "later"} data-on={when === "later"} onClick={() => setWhen("later")}>
                    {L.later}
                  </button>
                </div>
                {when === "later" && (
                  <select className="po-input" value={slot} onChange={(e) => setSlot(e.target.value)} aria-label={L.later}>
                    {x.slots.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {x.codes && (
              <div className="po-block">
                <h3>{L.code}</h3>
                {applied && quote?.discount_code ? (
                  <p className="po-applied">
                    <b>{quote.discount_code}</b> −{money(discount, menu.currency)}
                    <button
                      onClick={() => {
                        setQuote(null); setApplied(null);
                        setCodeInput("");
                        setCodeError(null);
                      }}
                    >
                      {L.remove}
                    </button>
                  </p>
                ) : (
                  <div className="po-row">
                    <input
                      className="po-input"
                      value={codeInput}
                      maxLength={24}
                      autoCapitalize="characters"
                      autoComplete="off"
                      placeholder={L.code}
                      onChange={(e) => setCodeInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && void applyCode()}
                    />
                    <button className="po-btn" disabled={!codeInput.trim()} onClick={() => void applyCode()}>
                      {L.apply}
                    </button>
                  </div>
                )}
                {codeError && <p className="pm-error" role="alert">{codeError}</p>}
              </div>
            )}

            {x.tips.length > 0 && (
              <div className="po-block">
                <h3>{L.tip}</h3>
                <div className="po-seg po-tips" role="radiogroup" aria-label={L.tip}>
                  <button role="radio" aria-checked={tipPct === null} data-on={tipPct === null} onClick={() => setTipPct(null)}>
                    {L.noTip}
                  </button>
                  {x.tips.map((p) => (
                    <button key={p} role="radio" aria-checked={tipPct === p} data-on={tipPct === p} onClick={() => setTipPct(p)}>
                      %{p}
                    </button>
                  ))}
                  <button role="radio" aria-checked={tipPct === "other"} data-on={tipPct === "other"} onClick={() => setTipPct("other")}>
                    {L.other}
                  </button>
                </div>
                {tipPct === "other" && (
                  <input
                    className="po-input"
                    inputMode="decimal"
                    value={tipOther}
                    placeholder={menu.currency}
                    onChange={(e) => setTipOther(e.target.value.replace(/[^0-9.,]/g, "").slice(0, 8))}
                  />
                )}
              </div>
            )}

            {x.verify_phone && (
              <div className="po-block">
                <h3>{L.phone}</h3>
                {proof ? (
                  <p className="po-applied">
                    <b dir="ltr">{proof.phone}</b> ✓ {L.verified}
                  </p>
                ) : (
                  <>
                    <div className="po-row">
                      <input
                        className="po-input"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        dir="ltr"
                        value={phone}
                        maxLength={24}
                        placeholder="+90 5xx xxx xx xx"
                        onChange={(e) => setPhone(e.target.value)}
                      />
                      <button className="po-btn" disabled={phoneBusy || phone.trim().length < 8} onClick={() => void sendPhoneCode()}>
                        {L.sendCode}
                      </button>
                    </div>
                    {codeSent && (
                      <>
                        <p className="pm-hint">{L.codeSent}</p>
                        <div className="po-row">
                          <input
                            className="po-input"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            dir="ltr"
                            value={otp}
                            maxLength={6}
                            placeholder={L.codeIn}
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                          />
                          <button className="po-btn" disabled={phoneBusy || otp.length < 4} onClick={() => void checkPhoneCode()}>
                            {L.verify}
                          </button>
                        </div>
                      </>
                    )}
                    {phoneError && <p className="pm-error" role="alert">{phoneError}</p>}
                  </>
                )}
              </div>
            )}

            {(discount > 0 || tip > 0) && (
              <dl className="po-sum">
                <div><dt>{L.subtotal}</dt><dd>{money(subtotal, menu.currency)}</dd></div>
                {discount > 0 && <div><dt>{L.discount}</dt><dd>−{money(discount, menu.currency)}</dd></div>}
                {tip > 0 && <div><dt>{L.tip}</dt><dd>{money(tip, menu.currency)}</dd></div>}
                <div className="po-total"><dt>{L.total}</dt><dd>{money(total, menu.currency)}</dd></div>
              </dl>
            )}

            {active === "table" && x.waiter && table.trim() !== "" && !tableFixed && (!branches.length || branch) && <WaiterButton lang={lang} key={branch} branch={branch} token={token} table={table.trim()} />}

            <div className="pm-form">
              <input value={name} maxLength={40} placeholder={L.name} onChange={(e) => setName(e.target.value)} />
              <input value={note} maxLength={200} placeholder={L.note} onChange={(e) => setNote(e.target.value)} />
            </div>

            <p className="pm-hint">{L.pay}</p>
            {x.manual_accept && <p className="pm-hint">{L.manual}</p>}
            {error && <p className="pm-error" role="alert">{error}</p>}
            <button className="pm-send" disabled={!ready || busy} onClick={() => void send()}>
              {busy ? L.sending : `${L.place} · ${money(total, menu.currency)}`}
            </button>
          </div>
        </div>
      )}
    </>
  );
}


/** "Call a waiter" for a guest at a table. One tap; the café sees the table at once. */
function WaiterButton({ token, table, branch, lang }: { lang:Language; branch:string; token: string; table: string }) {
  const L = menuLabels[lang];
  const [state, setState] = useState<"idle" | "busy" | "called" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const call = useCallback(async (bill=false) => {
    setState("busy");
    setMessage(null);
    try {
      const res = await fetch(`/api/menu/${encodeURIComponent(token)}/waiter`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ table_label: table, bill, branch_id: branch || null }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof body.detail === "string" ? body.detail : L.waiterFail);
      setState("called");
      // Allow another call after a while, in case the waiter never came.
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setState("idle"), 90_000);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : L.waiterFail);
      setState("error");
    }
  }, [token, table, branch,L.waiterFail]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return (
    <div className="po-waiter">
      <button disabled={state === "busy" || state === "called"} data-called={state === "called"} onClick={() => void call()}>
        {state === "called" ? L.waiterSent : L.waiter} · {table}
      </button>
      {state!=="called" && <button disabled={state==="busy"} onClick={()=>void call(true)}>{L.bill}</button>}
      {message && <p className="pm-error" role="alert">{message}</p>}
    </div>
  );
}
