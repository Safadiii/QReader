"use client";
import {useEffect,useState} from "react";
import {useLang} from "@/lib/i18n";
import "./members.css";
import {Club} from "./Club";

type Card = {code:string; name:string; points:number; credit:number; stamps:number; days:number; orders:number; rewards:number; last:string};
type Data = {members:Card[]; goal:number; limited:boolean};
const key = "alocup-loyalty-preview";

export function MemberStudio(){
  const {t,lang}=useLang();
  const [data,setData]=useState<Data>();
  const [error,fail]=useState(false);
  const [tab,pick]=useState(0);
  const [segment,filter]=useState(0);
  const [query,search]=useState("");
  const [threshold,change]=useState(21);
  const [cost,price]=useState(35);
  const [basket,spend]=useState(140);
  const [target,goal]=useState(8);
  const [message,write]=useState<string|null>(null);
  const [saved,save]=useState("");
  const [reload,refresh]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/kitchen/loyalty/members",{signal:controller.signal,cache:"no-store"})
      .then(async r=>{if(!r.ok)throw Error();return r.json() as Promise<Data>})
      .then(d=>{setData(d);goal(d.goal);fail(false);})
      .catch(()=>{if(!controller.signal.aborted)fail(true);});
    return ()=>controller.abort();
  },[reload]);
  if(error)return <button className="fm-ghost" onClick={()=>refresh(reload+1)}>{t("Üyeleri yeniden yükle","Retry members","إعادة التحميل")}</button>;
  if(!data)return null;
  const tabs=[t("Üyeler","Members","الأعضاء"),t("Kampanya","Campaign","حملة"),t("Ödül maliyeti","Reward cost","تكلفة المكافأة"),t("Program","Program","البرنامج"),t("Kasa","Counter","الصندوق"),t("Hediyeler","Gifts","الهدايا"),t("Otomasyon","Automations","الأتمتة"),t("İçe aktar","Import","استيراد"),t("Analiz","Insights","التحليل")];
  const names=[t("Tüm kartlar","All cards","كل البطاقات"),t("Bir damga kaldı","One stamp away","باقي ختم"),t("Ödül hazır","Reward ready","هدية جاهزة"),t("Geri kazan","Win back","استرجاع العملاء"),t("İlk sipariş","First order","أول طلب")];
  const groups=[data.members,data.members.filter(c=>c.stamps===data.goal-1),data.members.filter(c=>c.stamps>=data.goal),data.members.filter(c=>c.orders>0&&c.days>=threshold),data.members.filter(c=>c.orders===1)];
  const list=groups[segment].filter(c=>c.name?.toLowerCase().includes(query.trim().toLowerCase())||c.code.toLowerCase().includes(query.trim().toLowerCase().replace(/[- ]/g,"")));
  const copy=message ?? (segment===1 ? t("Ödülüne bir damga kaldı. Son damgayı birlikte tamamlayalım mı?","Just one stamp until your reward. See you for coffee?","بقي ختم واحد لمكافأتك. ننتظرك على القهوة!") :
    segment===2 ? t("Ödülün hazır! Bir sonraki ziyaretinde kartını göster, kahveni al.","Your reward is ready. Show your card on your next visit.","مكافأتك جاهزة! أبرز بطاقتك في زيارتك القادمة.") :
    t("Seni özledik. Bu hafta kahve molasında yine buluşalım mı?","We miss you. Join us for a coffee break this week?","اشتقنا إليك. ما رأيك بقهوة هذا الأسبوع؟"));
  function download(){
    const csv=["card,confirmed_orders,stamps,redeemed,last_order,points,credit_kurus",...list.map(c=>[c.code.replace(/[^a-zA-Z0-9]/g,""),c.orders,c.stamps,c.rewards,c.orders?c.last:"",c.points,c.credit].join(","))].join("\r\n");
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="alocup-members.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  const storage=key+"-"+lang;
  function persist(){
    try{localStorage.setItem(storage,JSON.stringify({message:copy,segment,threshold}));save(t("Bu tarayıcıya kaydedildi","Saved in this browser","تم الحفظ في هذا المتصفح"));}
    catch{save(t("Kaydedilemedi","Could not save","تعذر الحفظ"));}
  }
  function restore(){
    try{
      const d=JSON.parse(localStorage.getItem(storage) || "null");
      if(!d || typeof d.message!=="string" || !groups[d.segment])throw Error();
      write(d.message);filter(d.segment);change(d.threshold);save("");
    }catch{save(t("Taslak yok","No draft yet","لا توجد مسودة"));}
  }
  const num=(value:number)=>value.toLocaleString(lang,{maximumFractionDigits:2});
  const switchGroup=(i:number)=>{filter(i);search("");write(null);save("");};
  return <section className="lc">
    {process.env.NODE_ENV === "development" && <small>{t("Yerel önizleme · Örnek veriler","Local preview · Sample data","معاينة محلية · بيانات تجريبية")}</small>}
    <div className="lc-lead">
      <div><small>ALOCUP &nbsp; / &nbsp; {t("SADAKAT","LOYALTY","الولاء")}</small>
        <h2>{t(groups[1].length+" kartta ödüle bir damga kaldı.",groups[1].length+" cards are one stamp away.",groups[1].length+" بطاقات ينقصها ختم واحد.")}</h2>
        <button onClick={()=>{switchGroup(1);pick(1);write(null);}}>{t("Hatırlatma hazırla","Draft a reminder","إعداد تذكير")} ↗</button>
      </div>
      <div className="lc-pass" aria-hidden><strong>ALOCUP</strong>
        <div>{Array.from({length:Math.min(data.goal,10)},(_,i)=><i key={i} className={i===Math.min(data.goal,10)-1?"last":""}>{i===Math.min(data.goal,10)-1?"✦":"✓"}</i>)}</div>
        <small>{data.goal-1} / {data.goal} &nbsp; · &nbsp; {t("Örnek kart","Example card","نموذج بطاقة")}</small>
      </div>
    </div>
    <div className="lc-tabs">{tabs.map((n,i)=><button key={n} aria-pressed={tab===i} onClick={()=>{if(i===0||i===1)refresh(reload+1);pick(i);search("");save("");}}>{n}</button>)}</div>
    {data.limited && <p>{t("En son işlem gören 1.000 kart","Latest 1,000 active cards","آخر ألف بطاقة")}</p>}
    {tab<2 && <>
      <div className="lc-segments">{names.map((n,i)=><button key={n} aria-pressed={segment===i} onClick={()=>switchGroup(i)}>{n}<b>{groups[i].length}</b></button>)}</div>
      {segment===3 && <label>{t("Son siparişten bu yana en az","Days since last order, minimum","الحد الأدنى للأيام منذ آخر طلب")} <select value={threshold} onChange={e=>{change(+e.target.value);save("");}}>{[14,21,30,45,60].map(n=><option key={n} value={n}>{n} {t("gün","days","يوم")}</option>)}</select></label>}
    </>}
    {tab===0 && <>
      <div className="lc-tools"><input aria-label={t("Kart ara","Find card","بحث")} placeholder={t("İsim veya kart ara","Search name or card","ابحث برمز البطاقة")} value={query} onChange={e=>search(e.target.value)}/>
        <button onClick={download} disabled={!list.length}>↓ CSV</button></div>
      <div className="lc-list"><table><thead><tr>{[t("Kart","Card","البطاقة"),t("Son sipariş","Last order","آخر طلب"),t("Sipariş","Orders","الطلبات"),t("Damga","Stamps","الأختام"),t("Kullanılan ödül","Redeemed","المستبدلة"),t("Puan","Points"),t("Bakiye","Credit")].map(n=><th key={n}>{n}</th>)}</tr></thead>
        <tbody>{list.map(c=><tr key={c.code}><td><b>{c.code.slice(0,4)}·{c.code.slice(4)}</b> {c.name}</td>
          <td title={c.orders?c.last:""}>{!c.orders?"—":c.days===0?t("Bugün","Today","اليوم"):t(c.days+" gün önce",c.days+" days ago","قبل "+c.days+" يوم")}</td><td>{c.orders}</td>
          <td><progress value={c.stamps} max={data.goal}/>{c.stamps} / {data.goal}</td><td>{c.rewards}</td><td>{c.points}</td><td>₺{(c.credit/100).toFixed(2)}</td></tr>)}</tbody>
      </table>{!list.length && <p>{t("Eşleşen kart yok.","No matching cards.","لا توجد بطاقات مطابقة.")}</p>}</div>
      <small>{t("Teslim edilmiş siparişler ve aktarılan bakiyeler. Gruplar kesişebilir.","Visits count collected orders with confirmed stamps. Imported balances are included. Groups can overlap.","الطلبات المستلمة ذات الأختام المؤكدة فقط. قد تتداخل الفئات.")}</small>
    </>}
    {tab===1 && <div className="lc-campaign">
      <div><label>{names[segment]} · {groups[segment].length} {t("kart","cards","بطاقة")}
      <textarea value={copy} maxLength={160} rows={4} onChange={e=>{write(e.target.value);save("");}}/></label>
      <div className="lc-tools"><button disabled={!copy.trim()} onClick={persist}>{t("Taslağı kaydet","Save draft","حفظ المسودة")}</button><button onClick={restore}>{t("Taslağı aç","Load draft","فتح المسودة")}</button></div><small role="status">{saved}</small></div>
      <div className="lc-proof"><b>ALOCUP &nbsp; · &nbsp; {t("Önizleme","Preview","معاينة")}</b><p>{copy}</p>
      <small>{t("Sadece izinli kartların gelen kutusuna.","Only opted-in cards can receive inbox messages.","فقط للبطاقات التي وافقت على الرسائل.")}</small></div></div>}
    {(tab===1||tab>=3)&&<Club key={tab} tab={tab} segment={segment} days={threshold} copy={copy} updated={()=>refresh(reload+1)}/>}
    {tab===2 && <div className="lc-campaign"><div>
      <label>{t("Hedef damga","Stamp target","عدد الأختام")} · {target}<input type="range" min="3" max="30" value={target} onChange={e=>goal(+e.target.value)}/></label>
      <label>{t("Ortalama sipariş","Average order","متوسط الطلب")} ₺<input type="number" min="1" value={basket||""} onChange={e=>spend(+e.target.value)}/></label>
      <label>{t("Ödülün size maliyeti","Your reward cost","تكلفة المكافأة")} ₺<input type="number" min="0" value={cost||""} onChange={e=>price(+e.target.value)}/></label></div>
      <div className="lc-proof"><b>{t("Ödül maliyeti / satış","Reward cost / sales","تكلفة المكافأة من المبيعات")}</b>
      <h2>{basket>0&&cost>=0?num(100*cost/(basket*target))+"%":"—"}</h2>
      <p>{t("Bir ödül için tahmini satış","Estimated sales per reward","المبيعات التقديرية لكل مكافأة")} · ₺{num(Math.max(basket,0)*target)}</p>
      <small>{t("Örnek hesap. Her sipariş bir damga kazandırır. Kart ayarları değişmez.","Scenario only. One stamp per order. Card settings stay unchanged.","مثال فقط. ختم لكل طلب دون تغيير الإعدادات.")}</small></div></div>}
  </section>;
}
