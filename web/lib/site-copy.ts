export type Lang = "tr" | "en";

type Plan = { name: string; tag: string; cta: string; features: string[] };

export type Copy = {
  nav: { how: string; features: string; try: string; pricing: string; signin: string; cta: string; menu: string };
  hero: { eyebrow: string; l1: string; l2: string; lede: string; cta: string; try: string; preparing: string; ready: string; note: string; ring: string; chips: string[]; board: { title: string; mine: string; o1: string; o2: string; prep: string; done: string; btn: string; reset: string; hint: string; sent: string } };
  trusted: string;
  pager: { preparing: string; ready: string; waitNote: string; readyNote: string };
  story: { label: string; h2: string; steps: { h: string; p: string }[]; receipt: string; scan: string; car: string; carNote: string };
  features: {
    eyebrow: string;
    h2: string;
    pager: [string, string, string];
    menu: [string, string, string];
    car: [string, string, string];
    tables: [string, string, string];
    loyalty: [string, string, string];
    analytics: [string, string, string];
    screens: [string, string, string];
    brand: [string, string, string];
  };
  lab: {
    eyebrow: string;
    h2: string;
    sub: string;
    s1: string;
    s1h: string;
    shop: string;
    shopDefault: string;
    create: string;
    s2: string;
    s2h: string;
    receiptNo: string;
    scanMe: string;
    scanHint: string;
    openHere: string;
    linked: string;
    s3: string;
    s3h: string;
    markReady: string;
    undo: string;
    idle: string;
    again: string;
    soundHint: string;
    done: string;
    cta: string;
    real: string;
    phoneTitle: string;
  };
  phone: { tap: string; tapSub: string; start: string; missing: string };
  setup: { eyebrow: string; h2: string; steps: { h: string; p: string }[] };
  pricing: {
    eyebrow: string;
    h2: string;
    sub: string;
    monthly: string;
    yearly: string;
    save: string;
    perMonth: string;
    billedYear: string;
    billedMonth: string;
    free: string;
    foreverFree: string;
    popular: string;
    custom: string;
    plans: Record<"free" | "basic" | "pro" | "custom", Plan>;
  };
  faq: { eyebrow: string; h2: string; items: { q: string; a: string }[] };
  final: { h2: string; sub: string; cta: string; try: string };
  foot: { tag: string; copy: string; kitchen: string };
  page: { pricingH1: [string, string]; pricingSub: string; tryH1: [string, string]; trySub: string };
  statement: { text: string; rows: [string, string] };
  ticket: { shop: string; lines: { t: string; stamp: string }[] };
  scene: {
    scroll: string;
    beats: { k: string; h: string; p: string }[];
    parts: { coming: string; stamps: string; track: string; lang: string };
    tablet: { title: string; o1: string; o2: string; mine: string; prep: string; done: string; btn: string; sent: string };
    slip: string;
  };
  meta: { title: string; desc: string };
  home: {
    nav: { how: string; benefits: string; try: string; pricing: string; faq: string };
    hero: { eyebrow: string; h1a: string; h1b: string; lede: string; primary: string; demo: string; whatsapp: string; chips: string[]; photoAlt: string; shop: string; notif: string; now: string; ready: string; readyNote: string };
    problem: { k: string; h: string; items: { h: string; p: string }[] };
    how: {
      k: string; h: string; sub: string;
      steps: { n: string; h: string; p: string }[];
      screen: { scan: string; shop: string; order: string; wait: string; queue: string; ahead: string; ready: string; readyNote: string; staff: string; staffBtn: string; now: string };
    };
    benefits: { k: string; h: string; owner: { t: string; items: { h: string; p: string }[] }; guest: { t: string; items: { h: string; p: string }[] } };
    contact: { k: string; h: string; sub: string; demoSubject: string; waText: string; email: string };
  };
};

const tr: Copy = {
  nav: { how: "Nasıl çalışır", features: "Özellikler", try: "Dene", pricing: "Fiyatlar", signin: "Giriş yap", cta: "Ücretsiz başla", menu: "Menü" },
  hero: {
    eyebrow: "Telefonunuz artık sipariş zili.",
    l1: "Numara bağırmaya",
    l2: "son.",
    lede: "Müşteriniz fişteki kodu okutur, istediği yere oturur. Sipariş hazır olunca telefonu çalar. Kafe, restoran, fırın, büfe… sırayla hizmet veren her yer için.",
    cta: "Ücretsiz başla",
    try: "Hemen dene",
    preparing: "Hazırlanıyor…",
    ready: "Çalar. Titrer. Tamam.",
    note: "bu gerçek sipariş sayfası, taslak değil",
    ring: "ÇALDI!",
    chips: ["Uygulama yok", "Kart gerekmez", "Dakikalar içinde kurulum"],
    board: { title: "Sipariş panosu", mine: "2 filtre kahve", o1: "1 simit", o2: "1 latte", prep: "Hazırlanıyor", done: "Hazır", btn: "Hazır", reset: "Baştan oynat", hint: "Dene: Hazır'a bas", sent: "Telefona gönderildi" },
  },
  trusted: "Her gün QReader ile çalışan işletmeler",
  pager: {
    preparing: "Siparişiniz hazırlanıyor",
    ready: "Siparişiniz hazır",
    waitNote: "Hazır olunca telefonunuz çalacak.",
    readyNote: "Teslim noktasına gelin, bu ekranı gösterin.",
  },
  story: {
    label: "Nasıl çalışır",
    h2: "Kasadan telefona, dört adımda.",
    steps: [
      { h: "Siparişi kasada alın.", p: "Kasiyer siparişi girer, fişe numara ve QR kod basılır. Öğrenilecek yeni bir şey yok." },
      { h: "Okut, rahatça otur.", p: "Müşteri telefonunun kamerasıyla okutur. Uygulama da hesap da gerekmez; siparişi canlı takip eder." },
      { h: "Hazır olunca tek dokunuş.", p: "Mutfak ekranında “Hazır”a basılır. Müşterinin telefonu çalar, titrer; bekleme alanındaki ekranda numara yanar." },
      { h: "Gelsin alsın, ya da siz götürün.", p: "Tezgâhta, arabada ya da masada. Fiş, mutfağa nereye gideceğini söyler: plaka, renk, masa numarası." },
    ],
    receipt: "Sipariş",
    scan: "Siparişini takip etmek için okut",
    car: "Araca servis",
    carNote: "Beyaz · Toyota Corolla · Park 4",
  },
  features: {
    eyebrow: "Özellikler",
    h2: "Tezgâhın ihtiyacı olan her şey. Fazlası yok.",
    pager: ["Zil", "Hazır olunca telefon çalar.", "Okut, otur, bekle. Uygulama indirmeden, her telefonda ve her tarayıcıda çalışır."],
    menu: ["Dijital menü", "Fotoğraflı menü.", "Ürünleri, fiyatları ve fotoğrafları ekleyin. Müşteri menüye bakar, telefonundan sipariş verir."],
    car: ["Araçtan sipariş", "Otoparktan sipariş.", "Park yerindeki tabelada bir QR. Müşteri plakasını, rengini ve modelini yazar; siz siparişi arabaya çıkarırsınız."],
    tables: ["Masalar", "Her masaya ayrı QR.", "Kaç masanız olduğunu yazın, numaralı kodları yazdırın, masaya yapıştırın."],
    loyalty: ["Sadakat", "Telefonda damga kartı.", "Dokuz al, onuncusu bizden. Kaybolan kağıt kart yok; müşteri geri gelir."],
    analytics: ["Analiz", "Yoğun saatlerinizi görün.", "Saatlik sipariş, bekleme süreleri ve puanlar. Kimi ne zaman çalıştıracağınızı bilirsiniz."],
    screens: ["Ekranlar", "Duvarda numaralar.", "Bekleme alanındaki herhangi bir TV'de hazır olan numaralar anında görünür."],
    brand: ["Markanız", "Sizin gibi görünür.", "Logonuz, renkleriniz, karşılama mesajınız. Müşteri sayfaları Türkçe ve İngilizce."],
  },
  lab: {
    eyebrow: "Dene",
    h2: "Satın almadan önce hisset.",
    sub: "Kasiyer sensin, müşteri de sen. Telefonunla gerçekten okutabilirsin.",
    s1: "1",
    s1h: "Sipariş al",
    shop: "İşletmenin adı",
    shopDefault: "Benim Mekânım",
    create: "Sipariş oluştur",
    s2: "2",
    s2h: "Fişi okut",
    receiptNo: "Sipariş no",
    scanMe: "Okut ve takip et",
    scanHint: "Telefonunun kamerasıyla okut. Telefonun yoksa sanal telefonu kullan.",
    openHere: "Sanal telefonda aç",
    linked: "Telefon bağlandı",
    s3: "3",
    s3h: "Hazır olarak işaretle",
    markReady: "Hazır!",
    undo: "Geri al",
    idle: "Önce bir sipariş oluştur",
    again: "Yeni sipariş",
    soundHint: "Önce telefonda “Zili aç”a dokun, sonra Hazır!’a bas. Gerçekten çalar.",
    done: "Gördün mü? Müşteri bağırışsız, kuyruksuz haberdar oldu.",
    cta: "Kendi mekânım için kur",
    real: "Gerçek sipariş sayfasına bak",
    phoneTitle: "Müşterinin telefonu",
  },
  phone: { tap: "Dokun ve başla", tapSub: "Hazır olunca çalması için sesi açıyoruz.", start: "Başla", missing: "Bu sipariş artık yok. Yeni bir kod okutun." },
  setup: {
    eyebrow: "Kurulum",
    h2: "Bir kahve soğumadan yayında.",
    steps: [
      { h: "Mekânınızı oluşturun", p: "Ad, telefon, şifre. Paneliniz bir dakikada hazır." },
      { h: "Ayarlayın", p: "Menünüzü ekleyin, mobil siparişi açın, sipariş saatlerini ve masa sayısını girin." },
      { h: "Yazdırıp yerleştirin", p: "Otopark, masa ve kasa tabelalarını yazdırın. Kurulum bu kadar." },
    ],
  },
  pricing: {
    eyebrow: "Fiyatlar",
    h2: "Sade fiyat. Şube başına. İstediğin an bırak.",
    sub: "Ücretsiz planla kart girmeden başlayın, büyüdükçe yükseltin.",
    monthly: "Aylık",
    yearly: "Yıllık",
    save: "2 ay bedava",
    perMonth: "/ ay / şube",
    billedYear: "Yıllık {p} faturalanır",
    billedMonth: "Aylık faturalanır",
    free: "Ücretsiz",
    foreverFree: "Süresiz ücretsiz",
    popular: "En çok tercih edilen",
    custom: "Özel",
    plans: {
      free: {
        name: "Ücretsiz",
        tag: "Denemek ve küçük işler için.",
        cta: "Ücretsiz başla",
        features: ["Ayda 100 müşteriye kadar", "Telefonda sipariş zili", "Sipariş sayfası", "Mutfak ekranı", "1 personel hesabı"],
      },
      basic: {
        name: "Temel",
        tag: "Tezgâhı olan her işletme için.",
        cta: "Temel'e başla",
        features: ["Sınırsız müşteri", "Markalı sipariş sayfası", "Basılı QR fişleri", "Bekleme alanı ekranları", "3 personel hesabı", "Analiz"],
      },
      pro: {
        name: "Pro",
        tag: "Yoğun işletmeler için her şey.",
        cta: "Pro'ya başla",
        features: [
          "Temel'deki her şey",
          "Fotoğraflı dijital menü",
          "Mobil sipariş: gel-al, araca, masaya",
          "Her masa ve otopark için QR",
          "Sadakat damga kartı",
          "Puanlar ve ayrıntılı analiz",
          "Sınırsız personel",
        ],
      },
      custom: {
        name: "Özel",
        tag: "Çok şubeli ve büyük işletmeler.",
        cta: "Bize yazın",
        features: ["Pro'daki her şey", "Sınırsız şube", "Şubeler arası ortak menü", "Öncelikli destek ve kurulum", "Kendi alan adınız"],
      },
    },
  },
  faq: {
    eyebrow: "Sorular",
    h2: "Merak edilenler.",
    items: [
      { q: "Çağrı cihazından (pager) farkı ne?", a: "Cihaz almazsınız, şarj etmezsiniz, kaybolmaz. Zil müşterinin kendi telefonunda çalar; üstelik menü, sadakat kartı ve canlı sıra da aynı sayfada." },
      { q: "Müşterilerim uygulama indirmek zorunda mı?", a: "Hayır. Fişteki kodu kameraya okutuyorlar, her şey telefonun tarayıcısında açılıyor. iPhone'da istenirse App Clip olarak da açılır; yani indirmeden." },
      { q: "Müşteri siparişin hazır olduğunu nasıl anlıyor?", a: "Personel mutfak ekranında “Hazır”a basıyor. Müşterinin telefonu çalıyor ve titriyor, bekleme alanındaki ekranda da numara yanıyor." },
      { q: "Araca, masaya ve gel-al siparişi nasıl işliyor?", a: "Her birinin yazdırılabilir kendi QR tabelası var. Otopark tabelasını okutan müşteri ürünlerini seçer, plakasını, rengini ve modelini yazar; plaka mutfaktaki fişte görünür. Masa tabelaları masa numarasını zaten bilir." },
      { q: "Ücretsiz plan gerçekten ücretsiz mi?", a: "Evet. Ayda 100 müşteriye kadar süresiz ücretsiz, kart bilgisi istemiyoruz. Daha fazlası gerektiğinde istediğiniz planı seçersiniz." },
      { q: "Yeni cihaz almam gerekir mi?", a: "Hayır. Mutfak ekranı için bir telefon, tablet ya da bilgisayar yeter. Fişleri ve tabelaları elinizdeki yazıcıyla basarsınız." },
      { q: "İstediğim zaman bırakabilir miyim?", a: "Evet, sözleşme yok. Menünüz ve sipariş geçmişiniz dışa aktarılabilir kalır." },
    ],
  },
  final: { h2: "Müşterilerinize zamanlarını geri verin.", sub: "Dakikalar içinde kurun. Ücretsiz başlayın.", cta: "Ücretsiz başla", try: "Önce dene" },
  foot: { tag: "Telefonunuz, sipariş zili.", copy: "© QReader. Siparişle hizmet veren işletmeler için.", kitchen: "Mutfak ekranı" },
  page: {
    pricingH1: ["Planını seç.", "Ücretsiz başla."],
    pricingSub: "Ücretsiz plan süresiz. Kayıttan sonra doğrudan panelinize geçersiniz.",
    tryH1: ["Satın almadan", "önce hisset."],
    trySub: "Solda kasiyer sizsiniz, sağda müşterinin telefonu.",
  },
  statement: {
    text: "Müşterin oturur, telefonu çalar. Bağırış* yok, soğuyan* kahve yok, kaybolan* sipariş yok. Sen siparişe bak, gerisini QReader halleder.",
    rows: ["Bağırış yok · Soğuyan kahve yok · Kayıp sipariş yok · Kuyruk yok", "Telefon çalar · Sipariş doğru gelir · Müşteri oturur · Sen rahatsın"],
  },
  ticket: {
    shop: "Element Coffee",
    lines: [
      { t: "Bağırış yok.", stamp: "SESSİZ" },
      { t: "Siparişin ilk seferde doğru gelir.", stamp: "DOĞRU" },
      { t: "Sıcak içecek soğumaz.", stamp: "SICAK" },
      { t: "Kayıp sipariş yok.", stamp: "BULUNDU" },
      { t: "Kuyruğa girme, otur.", stamp: "OTUR" },
      { t: "Hazır olunca çalar.", stamp: "ÇALDI" },
    ],
  },
  scene: {
    scroll: "Kaydır",
    beats: [
      { k: "1 · Okut", h: "Fişteki QR'ı okut.", p: "Uygulama yok, kayıt yok. Telefonun kamerası yeter." },
      { k: "2 · Bekle", h: "Otur. Sıranı canlı gör.", p: "İstediğin masaya geç. Numaran telefonunda." },
      { k: "3 · Çalar", h: "Hazır olunca telefonun çalar.", p: "Sıcak içecek soğumaz. Kimse numara bağırmaz." },
      { k: "Müşteri ne görür", h: "Her şey tek sayfada.", p: "“Geliyorum”a basınca barista haberdar olur. Damga kartı da aynı sayfada." },
      { k: "Kasada", h: "Tek dokunuş.", p: "Hazır'a bas, müşterinin telefonu çalsın. Kurulum dakikalar sürer." },
      { k: "Başla", h: "Ücretsiz başla.", p: "Ayda 100 müşteriye kadar ücretsiz. Kart gerekmez." },
    ],
    parts: { coming: "Geliyorum düğmesi", stamps: "Damga kartı", track: "Canlı sıra takibi", lang: "Türkçe ve İngilizce" },
    tablet: { title: "Sipariş panosu", o1: "1 simit", o2: "1 latte", mine: "2 filtre kahve", prep: "Hazırlanıyor", done: "Hazır", btn: "Hazır", sent: "Telefona gönderildi" },
    slip: "Okut",
  },
  home: {
    nav: { how: "Nasıl çalışır", benefits: "Avantajlar", try: "Deneyin", pricing: "Fiyatlar", faq: "SSS" },
    hero: {
      eyebrow: "Kafe ve restoranlar için sipariş zili",
      h1a: "Sipariş hazır mı?",
      h1b: "Müşterinin telefonu çalsın.",
      lede: "Müşteri kasadaki QR kodu okutur ve yerine oturur. Siparişi hazır olunca tek dokunuşla telefonunu çaldırırsınız. Uygulama yok, cihaz yok, isim bağırmak yok.",
      primary: "Ücretsiz deneyin",
      demo: "Demo isteyin",
      whatsapp: "WhatsApp'tan yazın",
      chips: ["Uygulama indirmek yok", "Ek cihaz yok", "10 dakikada kurulum"],
      photoAlt: "Kafede masada çalan bir telefon ve yanında bir fincan kahve",
      shop: "Köşe Kahve",
      notif: "QReader",
      now: "şimdi",
      ready: "Siparişiniz hazır ☕",
      readyNote: "24 numara · Tezgâhtan alabilirsiniz",
    },
    problem: {
      k: "Bugün",
      h: "Yoğun saatte tezgâhın önü böyle görünüyor.",
      items: [
        { h: "İsim bağırmak", p: "Seslenirsiniz, duyulmaz, bir daha seslenirsiniz. Müzik de sohbet de bölünür; yanlış kişi kalkar gelir." },
        { h: "Kasanın önünde kalabalık", p: "Kimse oturmaya cesaret edemez. Herkes siparişini kaçırmamak için tezgâhın dibinde bekler, sıra birbirine karışır." },
        { h: "Pahalı çağrı cihazları", p: "Pager setleri binlerce lira tutar, şarj ister, kaybolur, kırılır ve günde yüz elden geçer." },
      ],
    },
    how: {
      k: "Nasıl çalışır",
      h: "Okutur, bekler, telefonu çalar.",
      sub: "Müşterinin hiçbir şey indirmesi ya da üye olması gerekmez.",
      steps: [
        { n: "01", h: "Okutur", p: "Müşteri kasadaki ya da fişteki QR kodu telefonunun kamerasıyla okutur. Sayfa tarayıcıda açılır." },
        { n: "02", h: "Bekler", p: "İstediği masaya oturur. Sıra numarası ve siparişin durumu telefonunda canlı görünür." },
        { n: "03", h: "Telefonu çalar", p: "Siz “Hazır”a basınca telefonu çalar ve titrer. Müşteri gelir, siparişini sıcak sıcak alır." },
      ],
      screen: { scan: "QR kodu okutun", shop: "Köşe Kahve", order: "2 latte · 1 simit", wait: "Siparişiniz hazırlanıyor", queue: "Sıra no", ahead: "Hazır olunca telefonunuz çalacak", ready: "Siparişiniz hazır ☕", readyNote: "Tezgâhtan alabilirsiniz", staff: "Kasa", staffBtn: "Hazır", now: "şimdi" },
    },
    benefits: {
      k: "Avantajlar",
      h: "Hem size hem müşterinize iyi gelir.",
      owner: {
        t: "İşletmeniz için",
        items: [
          { h: "Sakin bir tezgâh", p: "Kasanın önü boşalır, ekip bağırmak yerine siparişe odaklanır." },
          { h: "Cihaz masrafı yok", p: "Pager almazsınız, şarj etmezsiniz, kaybetmezsiniz. Elinizdeki telefon ya da tablet yeter." },
          { h: "10 dakikada kurulum", p: "Hesap açın, QR'ı yazdırın, kasaya koyun. Eğitim gerekmez." },
          { h: "Yoğun saatleri görün", p: "Kaç sipariş, ortalama ne kadar bekleme; panelde saat saat." },
        ],
      },
      guest: {
        t: "Müşteriniz için",
        items: [
          { h: "İstediği yere oturur", p: "Tezgâhta dikilmek yok; masasına geçer, sohbetine döner." },
          { h: "Uygulama yok, üyelik yok", p: "Kamerayla okutur, sayfa açılır. Hepsi bu." },
          { h: "Kahvesi soğumaz", p: "Hazır olduğu an haber alır, beklemeden gelip alır." },
          { h: "Sırasını görür", p: "Siparişinin ne durumda olduğunu telefonundan canlı takip eder." },
        ],
      },
    },
    contact: {
      k: "Başlayalım",
      h: "Yarın sabah açılışta kullanmaya başlayın.",
      sub: "Ücretsiz planla hemen kurun, ya da işletmenize özel 15 dakikalık bir demo gösterelim.",
      demoSubject: "QReader demo talebi",
      waText: "Merhaba, QReader hakkında bilgi almak istiyorum.",
      email: "E-posta",
    },
  },
  meta: {
    title: "QReader · Telefonunuz sipariş zili",
    desc: "Müşteri fişteki kodu okutur, sipariş hazır olunca telefonu çalar. Dijital menü, araca ve masaya sipariş, sadakat. Kafe, restoran ve sırayla hizmet veren her yer için.",
  },
};

const en: Copy = {
  nav: { how: "How it works", features: "Features", try: "Try it", pricing: "Pricing", signin: "Sign in", cta: "Start free", menu: "Menu" },
  hero: {
    eyebrow: "Their phone is the pager.",
    l1: "No more shouting",
    l2: "numbers.",
    lede: "Customers scan the code on their receipt and sit wherever they like. When the order is ready, their phone rings. For cafés, restaurants, bakeries, food trucks, anywhere people wait for an order.",
    cta: "Start free",
    try: "Try it now",
    preparing: "Preparing…",
    ready: "Rings. Buzzes. Done.",
    note: "that's the real order page, not a mockup",
    ring: "DING!",
    chips: ["No app to install", "No card needed", "Set up in minutes"],
    board: { title: "Order board", mine: "2 filter coffees", o1: "1 croissant", o2: "1 latte", prep: "Preparing", done: "Ready", btn: "Ready", reset: "Replay", hint: "Try it: press Ready", sent: "Sent to their phone" },
  },
  trusted: "Places that run on QReader every day",
  pager: {
    preparing: "Preparing your order",
    ready: "Your order is ready",
    waitNote: "Your phone will ring when it's ready.",
    readyNote: "Come to the pickup point and show this screen.",
  },
  story: {
    label: "How it works",
    h2: "From the till to their pocket in four steps.",
    steps: [
      { h: "Take the order at the counter.", p: "The cashier enters the order and the receipt prints with a number and a QR code. Nothing new to learn." },
      { h: "Scan it, sit anywhere.", p: "The customer scans with their camera. No app, no account. They follow their order live." },
      { h: "One tap when it's ready.", p: "Staff tap Ready on the kitchen screen. The customer's phone rings and buzzes, and the number lights up on the waiting-area display." },
      { h: "They collect, or you bring it.", p: "At the counter, to the car or to the table. The ticket tells the kitchen where to go: plate, colour, table number." },
    ],
    receipt: "Order",
    scan: "Scan to follow your order",
    car: "To the car",
    carNote: "White · Toyota Corolla · Bay 4",
  },
  features: {
    eyebrow: "Features",
    h2: "Everything the counter needs. Nothing it doesn't.",
    pager: ["Pager", "The phone rings when it's ready.", "Scan, sit, wait. Works on any phone and any browser, with nothing to install."],
    menu: ["Digital menu", "A menu with photos.", "Add items, prices and pictures. Customers browse and order from their own phone."],
    car: ["Car orders", "Order from the car park.", "A QR on the parking sign. They type their plate, colour and model, and you bring it out."],
    tables: ["Tables", "A QR for every table.", "Tell us how many tables you have, print one numbered code each, and stick them down."],
    loyalty: ["Loyalty", "Stamp cards on the phone.", "Buy nine, get the tenth free. No paper cards to lose, and people come back."],
    analytics: ["Analytics", "See your rush hours.", "Orders per hour, waiting times and ratings, so you know who to schedule and when."],
    screens: ["Displays", "Numbers on the wall.", "Put any TV in the waiting area and ready numbers appear instantly."],
    brand: ["Your brand", "Looks like you.", "Your logo, colours and welcome message. Customer pages in Turkish and English."],
  },
  lab: {
    eyebrow: "Try it",
    h2: "Feel it before you buy it.",
    sub: "You're the cashier and the customer. You can really scan it with your phone.",
    s1: "1",
    s1h: "Take an order",
    shop: "Your business name",
    shopDefault: "My Place",
    create: "Create order",
    s2: "2",
    s2h: "Scan the receipt",
    receiptNo: "Order no.",
    scanMe: "Scan to follow",
    scanHint: "Scan with your phone's camera. No phone handy? Use the virtual one.",
    openHere: "Open on virtual phone",
    linked: "Phone connected",
    s3: "3",
    s3h: "Mark it ready",
    markReady: "Ready!",
    undo: "Undo",
    idle: "Create an order first",
    again: "New order",
    soundHint: "First tap “Turn ringer on” on the phone, then press Ready!. It really rings.",
    done: "See that? The customer knew without a shout or a queue.",
    cta: "Set it up for my place",
    real: "See the real order page",
    phoneTitle: "The customer's phone",
  },
  phone: { tap: "Tap to start", tapSub: "We turn the sound on so it can ring when ready.", start: "Start", missing: "This order is gone. Scan a new code." },
  setup: {
    eyebrow: "Setup",
    h2: "Live before your coffee goes cold.",
    steps: [
      { h: "Create your place", p: "A name, a phone number and a password. Your dashboard is ready in a minute." },
      { h: "Set it up", p: "Add your menu, turn on mobile orders, set order hours and your number of tables." },
      { h: "Print and place", p: "Print the car-park, table and counter signs. That's the whole installation." },
    ],
  },
  pricing: {
    eyebrow: "Pricing",
    h2: "Simple. Per branch. Leave any time.",
    sub: "Start on the free plan with no card, and upgrade as you grow.",
    monthly: "Monthly",
    yearly: "Yearly",
    save: "2 months free",
    perMonth: "/ month / branch",
    billedYear: "Billed {p} yearly",
    billedMonth: "Billed monthly",
    free: "Free",
    foreverFree: "Free forever",
    popular: "Most popular",
    custom: "Custom",
    plans: {
      free: {
        name: "Free",
        tag: "To try it, and for small spots.",
        cta: "Start free",
        features: ["Up to 100 customers a month", "Phone pager", "Order page", "Kitchen screen", "1 staff account"],
      },
      basic: {
        name: "Basic",
        tag: "For any business with a counter.",
        cta: "Start with Basic",
        features: ["Unlimited customers", "Branded order page", "Printed QR receipts", "Waiting-area displays", "3 staff accounts", "Analytics"],
      },
      pro: {
        name: "Pro",
        tag: "Everything for a busy place.",
        cta: "Start with Pro",
        features: [
          "Everything in Basic",
          "Digital menu with photos",
          "Mobile orders: collect, car, table",
          "QR for every table and car park",
          "Loyalty stamp cards",
          "Ratings and detailed analytics",
          "Unlimited staff",
        ],
      },
      custom: {
        name: "Custom",
        tag: "Multi-branch and large businesses.",
        cta: "Talk to us",
        features: ["Everything in Pro", "Unlimited branches", "Shared menu across branches", "Priority support and onboarding", "Your own domain"],
      },
    },
  },
  faq: {
    eyebrow: "Questions",
    h2: "Good to know.",
    items: [
      { q: "How is it different from a pager?", a: "There's nothing to buy, charge or lose. The buzzer rings on the customer's own phone, and the menu, loyalty card and live queue are on the same page." },
      { q: "Do my customers need to install an app?", a: "No. They scan the code on their receipt with the camera and everything opens in the phone's browser. On iPhone it can also open as an App Clip, which is the same thing without a download." },
      { q: "How does the customer know their order is ready?", a: "Staff tap Ready on the kitchen screen. The customer's phone rings and buzzes, and the number lights up on any display in the waiting area." },
      { q: "How do car, table and collect orders work?", a: "Each one has its own printable QR sign. A car-park sign opens a page where customers pick their items and type their plate, colour and model; the plate shows on the kitchen ticket. Table signs already know the table number." },
      { q: "Is the free plan really free?", a: "Yes. Up to 100 customers a month, forever, and we don't ask for a card. When you need more, you choose a plan." },
      { q: "Do I need new hardware?", a: "No. A phone, tablet or laptop is enough for the kitchen screen, and any printer you already have will print the receipts and signs." },
      { q: "Can I leave any time?", a: "Yes, there's no contract. Your menu and order history stay available to export." },
    ],
  },
  final: { h2: "Give your customers their time back.", sub: "Set up in minutes. Start free.", cta: "Start free", try: "Try it first" },
  foot: { tag: "Their phone is the pager.", copy: "© QReader. For businesses that serve by order.", kitchen: "Kitchen screen" },
  page: {
    pricingH1: ["Pick a plan.", "Start free."],
    pricingSub: "The free plan never expires. After signing up you go straight to your dashboard.",
    tryH1: ["Feel it before", "you buy it."],
    trySub: "You're the cashier on the left. The customer's phone is on the right.",
  },
  statement: {
    text: "Your customer sits down and their phone rings. No shouting*, no cold* coffee, no lost* orders. You look after the order, QReader looks after the rest.",
    rows: ["No shouting · No cold coffee · No lost orders · No queue", "Phone rings · Order comes right · Customer sits · You stay calm"],
  },
  ticket: {
    shop: "Element Coffee",
    lines: [
      { t: "No more shouting.", stamp: "QUIET" },
      { t: "Your order, right the first time.", stamp: "CORRECT" },
      { t: "No more cold hot drinks.", stamp: "HOT" },
      { t: "No lost orders.", stamp: "FOUND" },
      { t: "Skip the queue. Sit down.", stamp: "SEATED" },
      { t: "It rings when it's ready.", stamp: "DING" },
    ],
  },
  scene: {
    scroll: "Scroll",
    beats: [
      { k: "1 · Scan", h: "Scan the QR on the receipt.", p: "No app, no signup. The phone camera is enough." },
      { k: "2 · Wait", h: "Sit down. Watch your place live.", p: "Take any table you like. Your number is on your phone." },
      { k: "3 · It rings", h: "Your phone rings when it's ready.", p: "Hot drinks stay hot. Nobody shouts a number." },
      { k: "What the customer sees", h: "Everything on one page.", p: "Tap “I'm coming” and the barista knows. The stamp card lives on the same page." },
      { k: "At the counter", h: "One tap.", p: "Press Ready and the customer's phone rings. Setup takes minutes." },
      { k: "Start", h: "Start free.", p: "Free up to 100 customers a month. No card needed." },
    ],
    parts: { coming: "“I'm coming” button", stamps: "Stamp card", track: "Live place in line", lang: "Turkish and English" },
    tablet: { title: "Order board", o1: "1 bagel", o2: "1 latte", mine: "2 filter coffees", prep: "Preparing", done: "Ready", btn: "Ready", sent: "Sent to the phone" },
    slip: "Scan",
  },
  home: {
    nav: { how: "How it works", benefits: "Benefits", try: "Try it", pricing: "Pricing", faq: "FAQ" },
    hero: {
      eyebrow: "The order buzzer for cafés and restaurants",
      h1a: "Order ready?",
      h1b: "Make your customer's phone ring.",
      lede: "Customers scan the QR code at the counter and take a seat. When their order is ready, one tap rings their phone. No app, no hardware, no shouting names.",
      primary: "Try it free",
      demo: "Book a demo",
      whatsapp: "Message us on WhatsApp",
      chips: ["No app to download", "No extra devices", "Set up in 10 minutes"],
      photoAlt: "A phone ringing on a café table next to a cup of coffee",
      shop: "Corner Coffee",
      notif: "QReader",
      now: "now",
      ready: "Your order is ready ☕",
      readyNote: "Number 24 · Pick it up at the counter",
    },
    problem: {
      k: "Today",
      h: "This is your counter at rush hour.",
      items: [
        { h: "Shouting names", p: "You call a name, nobody hears it, you call again. The music and the chat get cut, and the wrong person walks up." },
        { h: "A crowd at the till", p: "Nobody dares sit down. Everyone waits at the counter so they don't miss their order, and the queue turns into a huddle." },
        { h: "Costly pagers", p: "Pager sets cost thousands of lira, need charging, go missing, break, and pass through a hundred hands a day." },
      ],
    },
    how: {
      k: "How it works",
      h: "Scan, wait, and the phone rings.",
      sub: "Your customers don't download anything or sign up.",
      steps: [
        { n: "01", h: "Scan", p: "The customer scans the QR code at the till or on the receipt with their phone camera. It opens in the browser." },
        { n: "02", h: "Wait", p: "They sit wherever they like. Their number and order status update live on their phone." },
        { n: "03", h: "Ring", p: "You tap “Ready” and their phone rings and vibrates. They come up and collect it while it's hot." },
      ],
      screen: { scan: "Scan the QR code", shop: "Corner Coffee", order: "2 lattes · 1 simit", wait: "Your order is being made", queue: "Number", ahead: "Your phone will ring when it's ready", ready: "Your order is ready ☕", readyNote: "Pick it up at the counter", staff: "Till", staffBtn: "Ready", now: "now" },
    },
    benefits: {
      k: "Benefits",
      h: "Good for you, and for your customers.",
      owner: {
        t: "For your business",
        items: [
          { h: "A calm counter", p: "The till clears and your team focuses on orders instead of calling them out." },
          { h: "No hardware to buy", p: "No pagers to buy, charge or lose. The phone or tablet you already have is enough." },
          { h: "Ready in 10 minutes", p: "Open an account, print the QR, put it at the till. No training needed." },
          { h: "See your busy hours", p: "How many orders and how long people wait, hour by hour, in your dashboard." },
        ],
      },
      guest: {
        t: "For your customers",
        items: [
          { h: "Sit anywhere", p: "No standing at the counter. They take a table and get back to their conversation." },
          { h: "No app, no sign-up", p: "Scan with the camera and the page opens. That's it." },
          { h: "Coffee stays hot", p: "They hear the moment it's ready and collect it straight away." },
          { h: "They can see the queue", p: "They follow their order's status live on their phone." },
        ],
      },
    },
    contact: {
      k: "Get started",
      h: "Start using it when you open tomorrow morning.",
      sub: "Set it up now on the free plan, or let us show you a 15-minute demo for your venue.",
      demoSubject: "QReader demo request",
      waText: "Hi, I'd like to know more about QReader.",
      email: "Email",
    },
  },
  meta: {
    title: "QReader · Their phone is the pager",
    desc: "Customers scan the code on their receipt and their phone rings when the order is ready. Digital menu, car and table ordering, loyalty. For cafés, restaurants and anywhere people wait for an order.",
  },
};

export const COPY: Record<Lang, Copy> = { tr, en };
export const isLang = (v: unknown): v is Lang => v === "tr" || v === "en";
export const LANG_COOKIE = "site-lang";
