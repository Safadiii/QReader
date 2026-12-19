/** Every word on the alocup home page, in English, Turkish and Arabic. */

export type HomeLang = "en" | "tr" | "ar";
export const HOME_LANGS: { id: HomeLang; label: string; name: string }[] = [
  { id: "tr", label: "TR", name: "Türkçe" },
  { id: "en", label: "EN", name: "English" },
  { id: "ar", label: "ع", name: "العربية" },
];
export const HOME_LANG_COOKIE = "alocup-lang";
export const isHomeLang = (v: unknown): v is HomeLang => v === "en" || v === "tr" || v === "ar";

type Line = { l: string; v: string };
type Ticket = {
  top: string;
  h3: [string, string];
  sub: string;
  items: [Line, Line, Line];
  total: Line;
  thanks: string;
  stub: [string, string];
};
export type PlanCopy = { name: string; tag: string; cta: string; features: string[] };
export type Mode = "scan" | "car" | "table";

export type HomeCopy = {
  meta: { title: string; description: string };
  nav: { scan: string; car: string; table: string; loyalty: string; how: string; features: string; order: string; dmenu: string; pricing: string; faq: string; cta: string; demo: string; menu: string; close: string; lang: string };
  hero: { eyebrow: string; h1: [string, string]; lede: string; cta: string; cta2: string };
  demo: {
    tag: string;
    aria: string;
    modes: Record<Mode, string>;
    bar: string;
    shop: string;
    preparing: string;
    ready: string;
    readyBtn: string;
    onWay: string;
    done: string;
    tapHint: string;
    order: string;
    items: [string, string, string];
    where: Record<Mode, string>;
    phPrep: string;
    phPrepSub: string;
    phReady: string;
    phReadySub: Record<Mode, string>;
    phNotif: string;
    phBtn: Record<Mode, string>;
    phOnWay: string;
    phStamp: string;
    phStampOf: string;
    now: string;
    replay: string;
    ringer: string;
    queue: string;
    phone: string;
    tapPhone: string;
  };
  how: { eyebrow: string; h2: string; steps: [{ h: string; p: string }, { h: string; p: string }, { h: string; p: string }] };
  roll: { h2: [string, string]; p: string; ticketOf: string };
  tickets: { scan: Ticket; car: Ticket; table: Ticket; loyalty: Ticket & { wallet: string } };
  pricing: {
    eyebrow: string;
    h2: string;
    sub: string;
    monthly: string;
    yearly: string;
    save: string;
    perMonth: string;
    yearlyNote: string;
    saved: string;
    perYear: string;
    vat: string;
    free: string;
    custom: string;
    popular: string;
    plans: Record<"free" | "basic" | "pro" | "custom", PlanCopy>;
  };
  faq: { eyebrow: string; h2: string; items: { q: string; a: string }[] };
  cafe: Ticket & { form: { cafe: string; phone: string; city: string; cafeHint: string; phoneHint: string; cityHint: string; send: string; done: string; demo: string } };
  foot: {
    tag: string;
    login: string;
    dashboard: string;
    wa: string;
    waMsg: string;
    blurb: string;
    follow: string;
    product: string;
    company: string;
    legal: string;
    how: string;
    order: string;
    menu: string;
    loyalty: string;
    pricing: string;
    contact: string;
    demo: string;
    privacy: string;
    terms: string;
    refunds: string;
    distance: string;
    kvkk: string;
    copy: string;
  };
  free: string;
  menuSec: {
    eyebrow: string;
    h2: string;
    p: string;
    points: [string, string, string];
    cats: { name: string; items: { n: string; d: string; p: string }[] }[];
    add: string;
    inOrder: string;
    send: string;
    sent: string;
    demo: string;
  };
  loyaltySec: { eyebrow: string; demoNote: string; reward: string };
  signal: {
    eyebrow: string;
    h2: [string, string];
    p: string;
    send: string;
    again: string;
    caption: string;
    line: string;
    ways: [string, string, string];
    cupLabel: string;
    phoneLabel: string;
    alo: string;
    cafe: string;
    order: string;
    item: string;
    where: string;
    status: [string, string];
    msg: [string, string];
    notif: [string, string];
    reply: string;
    live: string;
  };
};

const en: HomeCopy = {
  meta: {
    title: "alocup · Your coffee calls you",
    description: "Guests scan a QR, sit down, and their phone rings when the order is ready. QR pickup, car, table orders and loyalty for cafés.",
  },
  nav: { scan: "QR Scan", car: "QR Car", table: "QR Table", loyalty: "Loyalty", how: "How it works", features: "Features", order: "Ways to order", dmenu: "Digital menu", pricing: "Pricing", faq: "FAQ", cta: "Start free", demo: "Book a demo", menu: "Menu", close: "Close menu", lang: "Language" },
  hero: {
    eyebrow: "For cafés",
    h1: ["Your coffee", "calls you."],
    lede: "Guests scan a QR and sit down. When the order is ready, your staff tap Ready and the guest's phone rings. No buzzers, no shouting names.",
    cta: "Start free",
    cta2: "Book a demo",
  },
  demo: {
    tag: "Try it",
    aria: "Interactive demo: tap Ready on the barista screen and the guest's phone rings.",
    modes: { scan: "Counter", car: "Car", table: "Table" },
    bar: "Barista screen",
    shop: "Coffee Stop",
    preparing: "Preparing",
    ready: "Ready",
    readyBtn: "Ready",
    onWay: "On the way",
    done: "Done",
    tapHint: "Tap Ready",
    order: "Order",
    items: ["Flat white", "2× Çay", "Latte"],
    where: { scan: "Counter", car: "ALO 07", table: "Table 12" },
    phPrep: "Being prepared",
    phPrepSub: "Sit down. We'll ring this phone.",
    phReady: "Alo! It's ready.",
    phReadySub: { scan: "Pick it up at the counter.", car: "We're bringing it to your car.", table: "It's on its way to table 12." },
    phNotif: "Alo! Your latte is ready.",
    phBtn: { scan: "I'm coming", car: "I'm in the car", table: "Thank you" },
    phOnWay: "The barista knows",
    phStamp: "+1 stamp",
    phStampOf: "8 of 10 · 10th is free",
    now: "now",
    replay: "Play again",
    ringer: "Ringer on · keep this page open",
    queue: "Also in the queue",
    phone: "Guest's phone",
    tapPhone: "Now answer on the phone",
  },
  how: {
    eyebrow: "How it works",
    h2: "Three steps. No app.",
    steps: [
      { h: "Order and scan", p: "Guests order as usual and scan the QR on the receipt, the table or the parking sign." },
      { h: "Sit down", p: "The order page stays open on their phone. No buzzer to carry, no queue at the counter." },
      { h: "Alo! It's ready", p: "The barista taps Ready. The guest's phone rings and buzzes, and they come and get it." },
    ],
  },
  roll: { h2: ["One QR.", "Three ways to order."], p: "At the counter, from the car or at the table. Switch on the ones your café needs.", ticketOf: "Ticket" },
  tickets: {
    scan: {
      top: "QR Scan",
      h3: ["Scan. Sit.", "We'll call."],
      sub: "The guest orders at the counter, scans the QR on the receipt, and goes to sit down. When the barista taps “ready”, their phone rings.",
      items: [
        { l: "Scan the QR on the receipt", v: "2 sec" },
        { l: "Sit anywhere you like", v: "free" },
        { l: "Phone rings when it's ready", v: "Alo!" },
      ],
      total: { l: "Time standing in line", v: "0 min" },
      thanks: "No app. No buzzer.",
      stub: ["Pickup", "#07"],
    },
    car: {
      top: "QR Car",
      h3: ["Order from", "the car."],
      sub: "Park, scan the QR on the sign, and order from your seat. Pay the café in person.",
      items: [
        { l: "Scan the QR on the parking sign", v: "from the seat" },
        { l: "Order and add your plate", v: "1 min" },
        { l: "Barista walks it out", v: "ALO 07" },
      ],
      total: { l: "Times you leave the car", v: "0" },
      thanks: "Curbside, sorted.",
      stub: ["Curbside", "Spot 3"],
    },
    table: {
      top: "QR Table",
      h3: ["Order from", "the table."],
      sub: "Every table gets its own QR. Guests order from their seats and pay the café in person.",
      items: [
        { l: "Scan the QR on table 12", v: "menu opens" },
        { l: "Pick, add a note, order", v: "in the browser" },
        { l: "Order lands on the bar screen", v: "live" },
      ],
      total: { l: "Trips to the counter", v: "0" },
      thanks: "Stay seated.",
      stub: ["Dine in", "Table 12"],
    },
    loyalty: {
      top: "Loyalty",
      h3: ["The 10th", "is on us."],
      sub: "Every order adds a stamp to the guest's card. They can keep it in Apple Wallet or Google Wallet. No paper card to lose, no app to download.",
      items: [
        { l: "Each order adds a stamp", v: "+1" },
        { l: "Add to Apple or Google Wallet", v: "1 tap" },
        { l: "10th coffee", v: "free" },
      ],
      total: { l: "Paper cards printed", v: "0" },
      thanks: "Come back soon.",
      stub: ["Loyalty", "7 / 10"],
      wallet: "Add to Wallet",
    },
  },
  pricing: {
    eyebrow: "Pricing",
    h2: "Simple. Per branch.",
    sub: "Start free with no card. Leave any time.",
    monthly: "Monthly",
    yearly: "Yearly",
    save: "2 months free",
    perMonth: "/ month",
    yearlyNote: "billed yearly",
    saved: "Save {n}",
    perYear: "{n} billed yearly",
    vat: "Prices are in Turkish lira per branch per month and include VAT (KDV). Paid by card through iyzico. Cancel any time.",
    free: "Free",
    custom: "Let's talk",
    popular: "Most popular",
    plans: {
      free: { name: "Free", tag: "To try it, and for small spots.", cta: "Start free", features: ["Up to 100 guests a month", "QR Scan pager", "Barista screen", "1 staff account"] },
      basic: { name: "Basic", tag: "For any café with a counter.", cta: "Start with Basic", features: ["Unlimited guests", "Your logo and colours", "Printed QR receipts", "Waiting-area screen", "3 staff accounts"] },
      pro: { name: "Pro", tag: "All three ways to order, plus loyalty.", cta: "Start with Pro", features: ["Everything in Basic", "QR Car and QR Table orders", "Menu with photos", "Loyalty card + Apple / Google Wallet", "Ratings and analytics", "Unlimited staff"] },
      custom: { name: "Chains", tag: "Many branches, one dashboard.", cta: "Talk to us", features: ["Everything in Pro", "Unlimited branches", "One menu for all branches", "Priority setup and support"] },
    },
  },
  faq: {
    eyebrow: "FAQ",
    h2: "Good to know.",
    items: [
      { q: "Do guests need to download an app?", a: "No. They scan the QR with the phone camera and the order page opens in the browser. That's it." },
      { q: "How does the phone ring?", a: "While the order page is open, it rings and vibrates when the barista taps Ready. Guests can also turn on notifications, so it alerts them with the screen locked." },
      { q: "Do I need to buy hardware?", a: "No. The barista screen runs on any phone, tablet or laptop, and your current receipt printer prints the QR." },
      { q: "Can guests save the loyalty card to Apple Wallet or Google Wallet?", a: "Yes. One tap adds the stamp card to Apple Wallet on iPhone or Google Wallet on Android. The cashier scans it to give the free coffee." },
      { q: "Which languages does it speak?", a: "The guest page speaks English and Turkish, and this website speaks English, Arabic and Turkish." },
      { q: "How long does setup take?", a: "Usually the same day. We set up your menu and QRs, and show your team the barista screen in 15 minutes." },
      { q: "Is there a contract?", a: "No. Pay monthly or yearly per branch, and stop whenever you want." },
    ],
  },
  cafe: {
    top: "For café owners",
    h3: ["Bring alocup", "to your café."],
    sub: "We print your QRs, set up your menu, and show your team the barista screen. It runs on the tablet or phone you already have.",
    items: [
      { l: "QR stickers and table cards", v: "included" },
      { l: "Barista screen on any device", v: "browser" },
      { l: "Guest page in English and Turkish", v: "EN / TR" },
    ],
    total: { l: "Hardware to buy", v: "0" },
    thanks: "",
    stub: ["Book a demo", "15 min"],
    form: { cafe: "Café name", phone: "Phone", city: "City", cafeHint: "Coffee Stop", phoneHint: "+ country code and number", cityHint: "City, country", send: "Call me back", done: "Thanks. We'll call you. Alo!", demo: "Setup same day" },
  },
  foot: { tag: "We'll call you.", login: "Café login", dashboard: "Dashboard", wa: "Text us on WhatsApp", waMsg: "Hi alocup! I'd like to know more.", blurb: "A pager alternative for cafés: guests scan, sit, and their phone rings when the order is ready.", follow: "Follow us", product: "Product", company: "Company", legal: "Legal", how: "How it works", order: "Ways to order", menu: "Digital menu", loyalty: "Loyalty card", pricing: "Pricing", contact: "Contact", demo: "Book a demo", privacy: "Privacy", terms: "Terms", refunds: "Cancellation and refunds", distance: "Distance sales agreement", kvkk: "KVKK notice", copy: "© 2026 Alocup. All rights reserved." },
  free: "FREE",
  menuSec: {
    eyebrow: "Digital menu",
    h2: "A menu worth scanning.",
    p: "Photos, prices and categories on the guest's phone. Change an item once and every QR shows it. It's where car and table orders start.",
    points: ["Photos and prices", "Categories guests can tap", "Edit once, live on every QR"],
    cats: [
      { name: "Coffee", items: [{ n: "Latte", d: "Double shot, oat or cow", p: "4.50" }, { n: "Flat white", d: "Smooth and strong", p: "4.25" }, { n: "Filter", d: "Today's single origin", p: "3.50" }] },
      { name: "Tea", items: [{ n: "Black tea", d: "Fresh brewed", p: "2.00" }, { n: "Matcha latte", d: "Ceremonial grade", p: "5.00" }] },
      { name: "Bakery", items: [{ n: "Cookie", d: "Baked this morning", p: "2.50" }, { n: "Croissant", d: "Butter, flaky", p: "3.75" }, { n: "San Sebastian", d: "Burnt cheesecake slice", p: "6.50" }] },
    ],
    add: "Add",
    inOrder: "{n} in your order",
    send: "Send to the bar",
    sent: "On the barista screen",
    demo: "Demo menu",
  },
  loyaltySec: { eyebrow: "Loyalty card", demoNote: "Demo card. It doesn't change anyone's real stamps.", reward: "Free coffee" },
  signal: {
    eyebrow: "The Alo Signal",
    h2: ["One little Alo.", "And they know."],
    p: "From the coffee on your counter to the phone in their pocket.",
    send: "Send an Alo",
    again: "Send another Alo",
    caption: "Sample order · tap to preview",
    line: "A calmer counter starts with one little Alo.",
    ways: ["Counter", "Car", "Table"],
    cupLabel: "At your counter.",
    phoneLabel: "In their pocket.",
    alo: "alo!",
    cafe: "Coffee Stop",
    order: "Order",
    item: "Latte",
    where: "Counter",
    status: ["Being prepared", "Ready for pickup"],
    msg: ["Take a seat. We'll give you an Alo.", "Your latte is waiting at the counter."],
    notif: ["ALOCUP · JUST NOW", "Your latte's ready."],
    reply: "On my way ✓",
    live: "Alo sent. The guest's phone says: your latte's ready.",
  },
};

const tr: HomeCopy = {
  meta: {
    title: "alocup · Kahveniz sizi arar",
    description: "Misafir QR'ı okutur, oturur; sipariş hazır olunca telefonu çalar. Kafeler için QR teslim, araba ve masa siparişi, sadakat kartı.",
  },
  nav: { scan: "QR Okut", car: "QR Araba", table: "QR Masa", loyalty: "Sadakat", how: "Nasıl çalışır", features: "Özellikler", order: "Sipariş yolları", dmenu: "Dijital menü", pricing: "Fiyatlar", faq: "SSS", cta: "Ücretsiz başla", demo: "Demo iste", menu: "Menü", close: "Menüyü kapat", lang: "Dil" },
  hero: {
    eyebrow: "Kafeler için",
    h1: ["Kahveniz", "sizi arar."],
    lede: "Misafir QR'ı okutur ve oturur. Sipariş hazır olunca ekibiniz Hazır'a dokunur, misafirin telefonu çalar. Çağrı cihazı yok, isim bağırmak yok.",
    cta: "Ücretsiz başla",
    cta2: "Demo iste",
  },
  demo: {
    tag: "Deneyin",
    aria: "Etkileşimli demo: barista ekranında Hazır'a dokunun, misafirin telefonu çalsın.",
    modes: { scan: "Kasa", car: "Araba", table: "Masa" },
    bar: "Barista ekranı",
    shop: "Kahve Durağı",
    preparing: "Hazırlanıyor",
    ready: "Hazır",
    readyBtn: "Hazır",
    onWay: "Geliyor",
    done: "Bitti",
    tapHint: "Hazır'a dokun",
    order: "Sipariş",
    items: ["Flat white", "2× Çay", "Latte"],
    where: { scan: "Kasa", car: "ALO 07", table: "Masa 12" },
    phPrep: "Hazırlanıyor",
    phPrepSub: "Oturun. Bu telefonu çaldıracağız.",
    phReady: "Alo! Hazır.",
    phReadySub: { scan: "Kasadan alabilirsiniz.", car: "Arabanıza getiriyoruz.", table: "12 numaralı masaya geliyor." },
    phNotif: "Alo! Latteniz hazır.",
    phBtn: { scan: "Geliyorum", car: "Arabadayım", table: "Teşekkürler" },
    phOnWay: "Barista haberdar",
    phStamp: "+1 damga",
    phStampOf: "10'da 8 · 10. kahve bedava",
    now: "şimdi",
    replay: "Tekrar oynat",
    ringer: "Zil açık · sayfayı açık tutun",
    queue: "Sırada",
    phone: "Misafirin telefonu",
    tapPhone: "Şimdi telefondan cevap verin",
  },
  how: {
    eyebrow: "Nasıl çalışır",
    h2: "Üç adım. Uygulama yok.",
    steps: [
      { h: "Sipariş ver, okut", p: "Misafir her zamanki gibi sipariş verir ve fişteki, masadaki ya da otoparktaki QR'ı okutur." },
      { h: "Otur", p: "Sipariş sayfası telefonda açık kalır. Taşınacak cihaz yok, kasada sıra yok." },
      { h: "Alo! Hazır", p: "Barista Hazır'a dokunur. Misafirin telefonu çalar ve titrer, gelip alır." },
    ],
  },
  roll: { h2: ["Tek QR.", "Üç sipariş yolu."], p: "Kasada, arabada ya da masada. Kafenizin ihtiyacı olanları açın.", ticketOf: "Fiş" },
  tickets: {
    scan: {
      top: "QR Okut",
      h3: ["Okut. Otur.", "Biz ararız."],
      sub: "Misafir kasada sipariş verir, fişteki QR'ı okutur ve oturur. Barista “hazır” dediğinde telefonu çalar.",
      items: [
        { l: "Fişteki QR'ı okut", v: "2 sn" },
        { l: "İstediğin yere otur", v: "serbest" },
        { l: "Hazır olunca telefon çalar", v: "Alo!" },
      ],
      total: { l: "Sırada beklenen süre", v: "0 dk" },
      thanks: "Uygulama yok. Cihaz yok.",
      stub: ["Teslim", "#07"],
    },
    car: {
      top: "QR Araba",
      h3: ["Arabadan", "sipariş ver."],
      sub: "Park et, tabeladaki QR'ı okut, aracından sipariş ver. Ödemeyi kafeye doğrudan yap.",
      items: [
        { l: "Otopark tabelasındaki QR'ı okut", v: "koltuktan" },
        { l: "Sipariş ver, plakayı yaz", v: "1 dk" },
        { l: "Barista arabaya getirir", v: "ALO 07" },
      ],
      total: { l: "Arabadan inme sayısı", v: "0" },
      thanks: "Kapıya teslim.",
      stub: ["Arabaya", "Yer 3"],
    },
    table: {
      top: "QR Masa",
      h3: ["Masadan", "sipariş ver."],
      sub: "Her masanın kendi QR'ı var. Misafir menüyü açar, masadan sipariş verir. Ödeme kafede yapılır.",
      items: [
        { l: "12 numaralı masadaki QR'ı okut", v: "menü açılır" },
        { l: "Seç, not ekle, sipariş ver", v: "tarayıcıda" },
        { l: "Sipariş bar ekranına düşer", v: "canlı" },
      ],
      total: { l: "Kasaya gidiş", v: "0" },
      thanks: "Yerinden kalkma.",
      stub: ["Masada", "Masa 12"],
    },
    loyalty: {
      top: "Sadakat",
      h3: ["10. kahve", "bizden."],
      sub: "Her sipariş misafirin kartına bir damga ekler. Kartı Apple Wallet ya da Google Wallet'a ekleyebilir. Kaybolacak kâğıt kart yok, indirilecek uygulama yok.",
      items: [
        { l: "Her sipariş bir damga", v: "+1" },
        { l: "Apple / Google Wallet'a ekle", v: "1 dokunuş" },
        { l: "10. kahve", v: "bedava" },
      ],
      total: { l: "Basılan kâğıt kart", v: "0" },
      thanks: "Yine bekleriz.",
      stub: ["Sadakat", "7 / 10"],
      wallet: "Wallet'a ekle",
    },
  },
  pricing: {
    eyebrow: "Fiyatlar",
    h2: "Basit. Şube başına.",
    sub: "Kart bilgisi olmadan ücretsiz başlayın. İstediğiniz zaman bırakın.",
    monthly: "Aylık",
    yearly: "Yıllık",
    save: "2 ay bedava",
    perMonth: "/ ay",
    yearlyNote: "yıllık faturalanır",
    saved: "{n} tasarruf",
    perYear: "Yıllık {n} faturalanır",
    vat: "Fiyatlar Türk lirası, şube başına aylıktır ve KDV dahildir. Ödeme iyzico ile kartla yapılır. İstediğiniz zaman iptal edin.",
    free: "Ücretsiz",
    custom: "Konuşalım",
    popular: "En çok tercih edilen",
    plans: {
      free: { name: "Ücretsiz", tag: "Denemek ve küçük mekânlar için.", cta: "Ücretsiz başla", features: ["Ayda 100 misafire kadar", "QR Okut çağrı", "Barista ekranı", "1 personel hesabı"] },
      basic: { name: "Temel", tag: "Kasası olan her kafe için.", cta: "Temel ile başla", features: ["Sınırsız misafir", "Logonuz ve renkleriniz", "QR'lı fiş baskısı", "Bekleme alanı ekranı", "3 personel hesabı"] },
      pro: { name: "Pro", tag: "Üç sipariş yolu ve sadakat kartı.", cta: "Pro ile başla", features: ["Temel'deki her şey", "QR Araba ve QR Masa siparişi", "Fotoğraflı menü", "Sadakat kartı + Apple / Google Wallet", "Puanlama ve analiz", "Sınırsız personel"] },
      custom: { name: "Zincirler", tag: "Çok şube, tek panel.", cta: "Bize yazın", features: ["Pro'daki her şey", "Sınırsız şube", "Tüm şubeler için tek menü", "Öncelikli kurulum ve destek"] },
    },
  },
  faq: {
    eyebrow: "SSS",
    h2: "Bilmeniz gerekenler.",
    items: [
      { q: "Misafirin uygulama indirmesi gerekiyor mu?", a: "Hayır. Telefon kamerasıyla QR'ı okutur, sipariş sayfası tarayıcıda açılır. Bu kadar." },
      { q: "Telefon nasıl çalıyor?", a: "Sipariş sayfası açıkken barista Hazır'a dokununca telefon çalar ve titrer. Misafir bildirimleri de açabilir; böylece ekran kilitliyken de haber alır." },
      { q: "Cihaz almam gerekiyor mu?", a: "Hayır. Barista ekranı her telefonda, tablette ya da bilgisayarda çalışır; QR'ı mevcut fiş yazıcınız basar." },
      { q: "Misafir sadakat kartını Apple Wallet ya da Google Wallet'a ekleyebilir mi?", a: "Evet. Tek dokunuşla damga kartı iPhone'da Apple Wallet'a, Android'de Google Wallet'a eklenir. Bedava kahve için kasiyer kartı okutur." },
      { q: "Hangi dilleri konuşuyor?", a: "Misafir sayfası Türkçe ve İngilizce; bu web sitesi Türkçe, İngilizce ve Arapça." },
      { q: "Kurulum ne kadar sürer?", a: "Genelde aynı gün. Menünüzü ve QR'larınızı hazırlar, ekibinize barista ekranını 15 dakikada gösteririz." },
      { q: "Sözleşme var mı?", a: "Hayır. Şube başına aylık ya da yıllık ödersiniz, istediğiniz zaman bırakırsınız." },
    ],
  },
  cafe: {
    top: "Kafe sahipleri için",
    h3: ["alocup'ı", "kafenize getirin."],
    sub: "QR'larınızı basar, menünüzü kurar, ekibinize barista ekranını gösteririz. Elinizdeki tablette ya da telefonda çalışır.",
    items: [
      { l: "QR etiketleri ve masa kartları", v: "dahil" },
      { l: "Her cihazda barista ekranı", v: "tarayıcı" },
      { l: "Türkçe ve İngilizce misafir sayfası", v: "TR / EN" },
    ],
    total: { l: "Alınacak cihaz", v: "0" },
    thanks: "",
    stub: ["Demo iste", "15 dk"],
    form: { cafe: "Kafe adı", phone: "Telefon", city: "Şehir", cafeHint: "Kahve Durağı", phoneHint: "+ ülke kodu ve numara", cityHint: "Şehir, ülke", send: "Beni arayın", done: "Teşekkürler. Sizi arayacağız. Alo!", demo: "Aynı gün kurulum" },
  },
  foot: { tag: "Biz sizi ararız.", login: "Kafe girişi", dashboard: "Panel", wa: "WhatsApp'tan yazın", waMsg: "Merhaba alocup! Daha fazla bilgi almak istiyorum.", blurb: "Kafeler için çağrı cihazına alternatif: misafir okutur, oturur, siparişi hazır olunca telefonu çalar.", follow: "Bizi takip edin", product: "Ürün", company: "Şirket", legal: "Yasal", how: "Nasıl çalışır", order: "Sipariş yolları", menu: "Dijital menü", loyalty: "Sadakat kartı", pricing: "Fiyatlar", contact: "İletişim", demo: "Demo ayarla", privacy: "Gizlilik", terms: "Kullanım koşulları", refunds: "İptal ve iade", distance: "Mesafeli satış sözleşmesi", kvkk: "KVKK aydınlatma metni", copy: "© 2026 Alocup. Tüm hakları saklıdır." },
  free: "BEDAVA",
  menuSec: {
    eyebrow: "Dijital menü",
    h2: "Okutmaya değer bir menü.",
    p: "Fotoğraflar, fiyatlar ve kategoriler misafirin telefonunda. Bir ürünü bir kez değiştirin, her QR'da güncellensin. Araba ve masa siparişleri buradan başlar.",
    points: ["Fotoğraf ve fiyatlar", "Dokunulabilir kategoriler", "Bir kez düzenle, her QR'da canlı"],
    cats: [
      { name: "Kahve", items: [{ n: "Latte", d: "Duble shot, yulaf ya da inek sütü", p: "4.50" }, { n: "Flat white", d: "Yumuşak ve sert", p: "4.25" }, { n: "Filtre", d: "Günün tek kökenli kahvesi", p: "3.50" }] },
      { name: "Çay", items: [{ n: "Siyah çay", d: "Taze demlenmiş", p: "2.00" }, { n: "Matcha latte", d: "Seremonik kalite", p: "5.00" }] },
      { name: "Fırın", items: [{ n: "Kurabiye", d: "Bu sabah pişti", p: "2.50" }, { n: "Kruvasan", d: "Tereyağlı, katmer katmer", p: "3.75" }, { n: "San Sebastian", d: "Yanık cheesecake dilimi", p: "6.50" }] },
    ],
    add: "Ekle",
    inOrder: "Siparişte {n} ürün",
    send: "Bara gönder",
    sent: "Barista ekranında",
    demo: "Demo menü",
  },
  loyaltySec: { eyebrow: "Sadakat kartı", demoNote: "Demo kart. Kimsenin gerçek damgalarını değiştirmez.", reward: "Bedava kahve" },
  signal: {
    eyebrow: "Alo Sinyali",
    h2: ["Küçük bir Alo.", "Ve haberleri olur."],
    p: "Tezgâhınızdaki kahveden, onların cebindeki telefona.",
    send: "Alo gönder",
    again: "Bir Alo daha gönder",
    caption: "Örnek sipariş · denemek için dokunun",
    line: "Daha sakin bir tezgâh, küçük bir Alo ile başlar.",
    ways: ["Tezgâh", "Araba", "Masa"],
    cupLabel: "Tezgâhınızda.",
    phoneLabel: "Onların cebinde.",
    alo: "alo!",
    cafe: "Kahve Durağı",
    order: "Sipariş",
    item: "Latte",
    where: "Tezgâh",
    status: ["Hazırlanıyor", "Teslime hazır"],
    msg: ["Oturun. Size bir Alo vereceğiz.", "Latte'niz tezgâhta bekliyor."],
    notif: ["ALOCUP · ŞİMDİ", "Latte'niz hazır."],
    reply: "Geliyorum ✓",
    live: "Alo gönderildi. Misafirin telefonunda: latte'niz hazır.",
  },
};

const ar: HomeCopy = {
  meta: {
    title: "alocup · قهوتك تتصل بك",
    description: "يمسح الضيف رمز QR ويجلس، ويرن هاتفه لحظة جاهزية الطلب. استلام بالـQR وطلبات من السيارة والطاولة وبطاقة ولاء للمقاهي.",
  },
  nav: { scan: "مسح QR", car: "QR السيارة", table: "QR الطاولة", loyalty: "الولاء", how: "كيف يعمل", features: "الميزات", order: "طرق الطلب", dmenu: "القائمة الرقمية", pricing: "الأسعار", faq: "الأسئلة", cta: "ابدأ مجاناً", demo: "احجز عرضاً", menu: "القائمة", close: "إغلاق القائمة", lang: "اللغة" },
  hero: {
    eyebrow: "للمقاهي",
    h1: ["قهوتك", "تتصل بك."],
    lede: "يمسح الضيف رمز QR ويجلس. عندما يجهز الطلب يضغط فريقك «جاهز» فيرن هاتف الضيف. لا أجهزة نداء، ولا مناداة بالأسماء.",
    cta: "ابدأ مجاناً",
    cta2: "احجز عرضاً",
  },
  demo: {
    tag: "جرّبه",
    aria: "عرض تفاعلي: اضغط «جاهز» على شاشة الباريستا فيرن هاتف الضيف.",
    modes: { scan: "الكاونتر", car: "السيارة", table: "الطاولة" },
    bar: "شاشة الباريستا",
    shop: "محطة القهوة",
    preparing: "قيد التحضير",
    ready: "جاهز",
    readyBtn: "جاهز",
    onWay: "في الطريق",
    done: "تم",
    tapHint: "اضغط «جاهز»",
    order: "الطلب",
    items: ["فلات وايت", "2× شاي", "لاتيه"],
    where: { scan: "الكاونتر", car: "ALO 07", table: "طاولة 12" },
    phPrep: "قيد التحضير",
    phPrepSub: "اجلس. سنرنّ هذا الهاتف.",
    phReady: "ألو! طلبك جاهز.",
    phReadySub: { scan: "استلمه من الكاونتر.", car: "نحضره إلى سيارتك.", table: "في طريقه إلى الطاولة 12." },
    phNotif: "ألو! اللاتيه جاهز.",
    phBtn: { scan: "أنا قادم", car: "أنا في السيارة", table: "شكراً" },
    phOnWay: "الباريستا على علم",
    phStamp: "+1 ختم",
    phStampOf: "8 من 10 · العاشر مجاناً",
    now: "الآن",
    replay: "أعد التشغيل",
    ringer: "الرنين مفعّل · أبقِ الصفحة مفتوحة",
    queue: "في الطابور أيضاً",
    phone: "هاتف الضيف",
    tapPhone: "الآن أجب من الهاتف",
  },
  how: {
    eyebrow: "كيف يعمل",
    h2: "ثلاث خطوات. بلا تطبيق.",
    steps: [
      { h: "اطلب وامسح", p: "يطلب الضيف كالمعتاد ويمسح رمز QR على الإيصال أو الطاولة أو لوحة الموقف." },
      { h: "اجلس", p: "تبقى صفحة الطلب مفتوحة على هاتفه. لا جهاز نداء يحمله، ولا طابور عند الكاونتر." },
      { h: "ألو! طلبك جاهز", p: "يضغط الباريستا «جاهز»، فيرن هاتف الضيف ويهتز، ويأتي لاستلام طلبه." },
    ],
  },
  roll: { h2: ["رمز QR واحد.", "ثلاث طرق للطلب."], p: "عند الكاونتر، أو من السيارة، أو على الطاولة. فعّل ما يحتاجه مقهاك.", ticketOf: "تذكرة" },
  tickets: {
    scan: {
      top: "مسح QR",
      h3: ["امسح. اجلس.", "سنتصل بك."],
      sub: "يطلب الضيف عند الكاونتر، ويمسح رمز QR على الإيصال، ثم يجلس. عندما يضغط الباريستا «جاهز» يرن هاتفه.",
      items: [
        { l: "امسح رمز QR على الإيصال", v: "ثانيتان" },
        { l: "اجلس أينما تحب", v: "بحرية" },
        { l: "يرن الهاتف عند الجاهزية", v: "ألو!" },
      ],
      total: { l: "وقت الانتظار في الطابور", v: "0 د" },
      thanks: "بلا تطبيق. بلا جهاز.",
      stub: ["استلام", "#07"],
    },
    car: {
      top: "QR السيارة",
      h3: ["اطلب من", "سيارتك."],
      sub: "اركن سيارتك، وامسح رمز QR على اللوحة، واطلب من مقعدك. الدفع مباشرة للمقهى.",
      items: [
        { l: "امسح رمز QR على لوحة الموقف", v: "من المقعد" },
        { l: "اطلب وأضف رقم اللوحة", v: "دقيقة" },
        { l: "يوصله الباريستا إليك", v: "ALO 07" },
      ],
      total: { l: "مرات النزول من السيارة", v: "0" },
      thanks: "حتى باب السيارة.",
      stub: ["للسيارة", "موقف 3"],
    },
    table: {
      top: "QR الطاولة",
      h3: ["اطلب من", "طاولتك."],
      sub: "لكل طاولة رمز QR خاص بها. يفتح الضيف القائمة ويطلب من مكانه. الدفع في المقهى.",
      items: [
        { l: "امسح رمز QR على الطاولة 12", v: "تفتح القائمة" },
        { l: "اختر، أضف ملاحظة، واطلب", v: "في المتصفح" },
        { l: "يصل الطلب إلى شاشة البار", v: "مباشرة" },
      ],
      total: { l: "مرات الذهاب إلى الكاونتر", v: "0" },
      thanks: "ابقَ في مكانك.",
      stub: ["داخل المقهى", "طاولة 12"],
    },
    loyalty: {
      top: "الولاء",
      h3: ["العاشر", "علينا."],
      sub: "كل طلب يضيف ختماً إلى بطاقة الضيف، ويمكنه حفظها في Apple Wallet أو Google Wallet. لا بطاقة ورقية تضيع، ولا تطبيق للتحميل.",
      items: [
        { l: "كل طلب يضيف ختماً", v: "+1" },
        { l: "أضفها إلى Apple / Google Wallet", v: "بلمسة" },
        { l: "القهوة العاشرة", v: "مجاناً" },
      ],
      total: { l: "بطاقات ورقية مطبوعة", v: "0" },
      thanks: "ننتظر زيارتك.",
      stub: ["الولاء", "7 / 10"],
      wallet: "أضف إلى المحفظة",
    },
  },
  pricing: {
    eyebrow: "الأسعار",
    h2: "بسيطة. لكل فرع.",
    sub: "ابدأ مجاناً دون بطاقة. وتوقّف متى شئت.",
    monthly: "شهري",
    yearly: "سنوي",
    save: "شهران مجاناً",
    perMonth: "/ شهرياً",
    yearlyNote: "يُدفع سنوياً",
    saved: "وفّر {n}",
    perYear: "{n} تُدفع سنوياً",
    vat: "الأسعار بالليرة التركية لكل فرع شهرياً وتشمل ضريبة القيمة المضافة. الدفع بالبطاقة عبر iyzico. يمكنك الإلغاء في أي وقت.",
    free: "مجاني",
    custom: "لنتحدث",
    popular: "الأكثر طلباً",
    plans: {
      free: { name: "مجاني", tag: "للتجربة وللأماكن الصغيرة.", cta: "ابدأ مجاناً", features: ["حتى 100 ضيف شهرياً", "نداء مسح QR", "شاشة الباريستا", "حساب موظف واحد"] },
      basic: { name: "أساسي", tag: "لكل مقهى فيه كاونتر.", cta: "ابدأ بالأساسي", features: ["ضيوف بلا حدود", "شعارك وألوانك", "طباعة إيصالات بـQR", "شاشة منطقة الانتظار", "3 حسابات موظفين"] },
      pro: { name: "برو", tag: "طرق الطلب الثلاث مع بطاقة الولاء.", cta: "ابدأ ببرو", features: ["كل ما في الأساسي", "طلبات من السيارة والطاولة", "قائمة بالصور", "بطاقة ولاء + Apple / Google Wallet", "تقييمات وتحليلات", "موظفون بلا حدود"] },
      custom: { name: "السلاسل", tag: "فروع كثيرة، لوحة واحدة.", cta: "تواصل معنا", features: ["كل ما في برو", "فروع بلا حدود", "قائمة واحدة لكل الفروع", "إعداد ودعم بأولوية"] },
    },
  },
  faq: {
    eyebrow: "الأسئلة الشائعة",
    h2: "من المفيد أن تعرف.",
    items: [
      { q: "هل يحتاج الضيف إلى تحميل تطبيق؟", a: "لا. يمسح رمز QR بكاميرا الهاتف فتفتح صفحة الطلب في المتصفح. هذا كل شيء." },
      { q: "كيف يرن الهاتف؟", a: "ما دامت صفحة الطلب مفتوحة، يرن الهاتف ويهتز عندما يضغط الباريستا «جاهز». ويمكن للضيف تفعيل الإشعارات ليصله التنبيه والشاشة مقفلة." },
      { q: "هل أحتاج إلى شراء أجهزة؟", a: "لا. تعمل شاشة الباريستا على أي هاتف أو جهاز لوحي أو حاسوب، وتطبع طابعة الإيصالات الحالية رمز QR." },
      { q: "هل يستطيع الضيف حفظ بطاقة الولاء في Apple Wallet أو Google Wallet؟", a: "نعم. بلمسة واحدة تُضاف بطاقة الأختام إلى Apple Wallet على iPhone أو Google Wallet على Android، ويمسحها الكاشير عند تقديم القهوة المجانية." },
      { q: "ما اللغات المتوفرة؟", a: "صفحة الضيف بالتركية والإنجليزية، وهذا الموقع بالتركية والإنجليزية والعربية." },
      { q: "كم يستغرق الإعداد؟", a: "عادةً في اليوم نفسه. نجهّز قائمتك ورموز QR، ونعرّف فريقك على شاشة الباريستا في 15 دقيقة." },
      { q: "هل هناك عقد؟", a: "لا. تدفع شهرياً أو سنوياً لكل فرع، وتتوقف متى أردت." },
    ],
  },
  cafe: {
    top: "لأصحاب المقاهي",
    h3: ["أحضر alocup", "إلى مقهاك."],
    sub: "نطبع رموز QR، ونجهّز قائمتك، ونعرّف فريقك على شاشة الباريستا. يعمل على الجهاز اللوحي أو الهاتف الذي لديك.",
    items: [
      { l: "ملصقات QR وبطاقات الطاولات", v: "مشمولة" },
      { l: "شاشة الباريستا على أي جهاز", v: "المتصفح" },
      { l: "صفحة الضيف بالتركية والإنجليزية", v: "TR / EN" },
    ],
    total: { l: "أجهزة للشراء", v: "0" },
    thanks: "",
    stub: ["احجز عرضاً", "15 د"],
    form: { cafe: "اسم المقهى", phone: "الهاتف", city: "المدينة", cafeHint: "محطة القهوة", phoneHint: "رمز الدولة ثم الرقم", cityHint: "المدينة، الدولة", send: "اتصلوا بي", done: "شكراً. سنتصل بك. ألو!", demo: "إعداد في اليوم نفسه" },
  },
  foot: { tag: "سنتصل بك.", login: "دخول المقهى", dashboard: "لوحة التحكم", wa: "راسلنا على واتساب", waMsg: "مرحباً alocup! أريد معرفة المزيد.", blurb: "بديل لجهاز النداء في المقاهي: يمسح الضيف الرمز ويجلس، ويرنّ هاتفه عندما يصبح طلبه جاهزاً.", follow: "تابعنا", product: "المنتج", company: "الشركة", legal: "قانوني", how: "كيف يعمل", order: "طرق الطلب", menu: "القائمة الرقمية", loyalty: "بطاقة الولاء", pricing: "الأسعار", contact: "تواصل معنا", demo: "احجز عرضاً تجريبياً", privacy: "الخصوصية", terms: "الشروط", refunds: "الإلغاء والاسترداد", distance: "عقد البيع عن بُعد", kvkk: "إشعار KVKK", copy: "© 2026 Alocup. جميع الحقوق محفوظة." },
  free: "مجاناً",
  menuSec: {
    eyebrow: "القائمة الرقمية",
    h2: "قائمة تستحق المسح.",
    p: "الصور والأسعار والأقسام على هاتف الضيف. عدّل الصنف مرة واحدة فيظهر في كل رمز QR. ومنها تبدأ طلبات السيارة والطاولة.",
    points: ["صور وأسعار", "أقسام يلمسها الضيف", "عدّل مرة، ويظهر في كل QR"],
    cats: [
      { name: "القهوة", items: [{ n: "لاتيه", d: "جرعة مزدوجة، حليب شوفان أو بقر", p: "4.50" }, { n: "فلات وايت", d: "ناعمة وقوية", p: "4.25" }, { n: "قهوة مقطّرة", d: "محصول اليوم", p: "3.50" }] },
      { name: "الشاي", items: [{ n: "شاي أسود", d: "طازج", p: "2.00" }, { n: "ماتشا لاتيه", d: "درجة فاخرة", p: "5.00" }] },
      { name: "المخبوزات", items: [{ n: "كوكيز", d: "مخبوز هذا الصباح", p: "2.50" }, { n: "كرواسون", d: "بالزبدة، هشّ", p: "3.75" }, { n: "سان سباستيان", d: "شريحة تشيز كيك محروقة", p: "6.50" }] },
    ],
    add: "أضف",
    inOrder: "{n} في طلبك",
    send: "أرسل إلى البار",
    sent: "على شاشة الباريستا",
    demo: "قائمة تجريبية",
  },
  loyaltySec: { eyebrow: "بطاقة الولاء", demoNote: "بطاقة تجريبية. لا تغيّر أختام أي ضيف حقيقي.", reward: "قهوة مجانية" },
  signal: {
    eyebrow: "إشارة ألو",
    h2: ["ألو صغيرة.", "وهم يعرفون."],
    p: "من القهوة على كاونترك إلى الهاتف في جيبهم.",
    send: "أرسل ألو",
    again: "أرسل ألو أخرى",
    caption: "طلب تجريبي · اضغط للمعاينة",
    line: "كاونتر أهدأ يبدأ بألو صغيرة.",
    ways: ["الكاونتر", "السيارة", "الطاولة"],
    cupLabel: "على الكاونتر.",
    phoneLabel: "في جيبهم.",
    alo: "ألو!",
    cafe: "محطة القهوة",
    order: "طلب",
    item: "لاتيه",
    where: "الكاونتر",
    status: ["قيد التحضير", "جاهز للاستلام"],
    msg: ["تفضّل بالجلوس. سنرسل لك ألو.", "لاتيهك بانتظارك على الكاونتر."],
    notif: ["ALOCUP · الآن", "لاتيهك جاهز."],
    reply: "في الطريق ✓",
    live: "أُرسلت ألو. على هاتف الضيف: لاتيهك جاهز.",
  },
};

export const HOME_COPY: Record<HomeLang, HomeCopy> = { en, tr, ar };
