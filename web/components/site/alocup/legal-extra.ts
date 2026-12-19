/** Distance sales agreement, KVKK notice and contact page. Seller details come from COMPANY in lib/site.ts. */
import { COMPANY, PRICES, PRICES_INCLUDE_VAT, SUPPORT } from "@/lib/site";
import type { HomeLang } from "./copy";
import type { LegalText } from "./legal";

const EM = SUPPORT.email;

const L10N = {
  en: { name: "Title", taxOffice: "Tax office", taxNo: "Tax ID", mersis: "MERSIS no.", address: "Address", phone: "Phone", email: "Email", site: "Website" },
  tr: { name: "Unvan", taxOffice: "Vergi dairesi", taxNo: "Vergi kimlik no", mersis: "MERSİS no", address: "Adres", phone: "Telefon", email: "E-posta", site: "Web sitesi" },
  ar: { name: "الاسم التجاري", taxOffice: "الدائرة الضريبية", taxNo: "الرقم الضريبي", mersis: "رقم ميرسيس", address: "العنوان", phone: "الهاتف", email: "البريد الإلكتروني", site: "الموقع" },
} as const;

/** The seller's identity as short lines; empty fields are left out. */
function seller(lang: HomeLang): string[] {
  const t = L10N[lang];
  const rows: [string, string][] = [
    [t.name, COMPANY.name],
    [t.taxOffice, COMPANY.taxOffice],
    [t.taxNo, COMPANY.taxNo],
    [t.mersis, COMPANY.mersis],
    [t.address, COMPANY.address],
    [t.phone, COMPANY.phone],
    [t.email, EM],
    [t.site, "https://alocup.com"],
  ];
  return rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
}

const money = (n: number | null) => (n === null ? "-" : `${n.toLocaleString("tr-TR")} ₺`);
const planLine = (lang: HomeLang) => {
  const vat = PRICES_INCLUDE_VAT
    ? { en: "VAT (KDV) included", tr: "KDV dahil", ar: "شامل ضريبة القيمة المضافة" }[lang]
    : { en: "plus VAT (KDV)", tr: "KDV hariç", ar: "لا تشمل ضريبة القيمة المضافة" }[lang];
  const per = { en: "per branch per month", tr: "şube başına aylık", ar: "لكل فرع شهرياً" }[lang];
  return `Basic: ${money(PRICES.basic)}, Pro: ${money(PRICES.pro)} (${per}, ${vat}).`;
};

export const LEGAL_EXTRA: Record<"distance" | "kvkk" | "contact", Record<HomeLang, LegalText>> = {
  distance: {
    en: {
      title: "Distance sales agreement",
      intro: "This agreement is made online under Turkish Consumer Protection Law no. 6502 and the Distance Contracts Regulation, between the seller and the buyer named below, when the buyer subscribes to a paid alocup plan on alocup.com. Please read it before you pay.",
      sections: [
        { h: "1. Seller", p: seller("en") },
        { h: "2. Buyer", p: ["The café owner or business that creates the account and orders the plan. The buyer's name, phone, email and café details are the ones given at sign-up and shown in the dashboard."] },
        { h: "3. Subject", p: ["The seller provides the buyer with a monthly (or, if chosen, yearly) subscription to the alocup order-ready pager, digital menu, ordering and loyalty software service, at the plan the buyer selects. The service is digital: no physical product is shipped."] },
        { h: "4. Plans and price", p: [planLine("en"), "The final price, including VAT, is shown to the buyer before payment. Prices may change for future periods with notice; a change never affects a period that is already paid."] },
        { h: "5. Payment", p: ["Payment is made by credit or debit card through the licensed payment institution iyzico. We do not see or store card numbers. A paid plan renews each period until the buyer cancels."] },
        { h: "6. Delivery and performance", p: ["The service is delivered electronically. The plan is activated on the buyer's account right after payment is confirmed, with no waiting or shipping time."] },
        { h: "7. Right of withdrawal and cancellation", p: [
          "A consumer has the right to withdraw from a distance contract within 14 days without giving a reason. For this service we apply that period in full: if the buyer asks within 14 days of the first payment for a plan, the payment is refunded in full.",
          `After that the buyer can cancel at any time to stop the next renewal; the plan then stays active until the end of the paid period. To cancel or withdraw, write to ${EM}. Details are on the Cancellation and refunds page.`,
        ] },
        { h: "8. Refund", p: ["Refunds go back to the card used for payment within 14 days of approval; depending on the bank it may take a few more days to appear."] },
        { h: "9. Buyer's duties", p: ["The buyer gives correct information, keeps sign-in details safe and uses the service as described in the Terms of use."] },
        { h: "10. Personal data", p: ["Personal data is processed as described in the Privacy page and the KVKK information notice."] },
        { h: "11. Disputes", p: ["For consumer disputes the Consumer Arbitration Committee or Consumer Court at the buyer's residence or the seller's address is authorised, within the limits set by law. Mandatory consumer rights are not reduced by this agreement."] },
        { h: "12. In force", p: ["The buyer confirms that they read and accepted this agreement and the preliminary information electronically before paying. The agreement comes into force when the order is placed."] },
      ],
    },
    tr: {
      title: "Mesafeli satış sözleşmesi",
      intro: "Bu sözleşme, alıcı alocup.com üzerinden ücretli bir alocup planına abone olduğunda, 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği uyarınca aşağıda bilgileri yer alan satıcı ile alıcı arasında elektronik ortamda kurulur. Ödeme yapmadan önce lütfen okuyun.",
      sections: [
        { h: "1. Satıcı", p: seller("tr") },
        { h: "2. Alıcı", p: ["Hesabı oluşturan ve planı sipariş eden kafe sahibi veya işletme. Alıcının adı, telefonu, e-postası ve kafe bilgileri kayıt sırasında verilen ve panelde görünen bilgilerdir."] },
        { h: "3. Sözleşmenin konusu", p: ["Satıcının, alıcının seçtiği plan kapsamında alocup sipariş hazır çağrı sistemi, dijital menü, sipariş ve sadakat yazılım hizmetini aylık (seçilirse yıllık) abonelik olarak sunmasıdır. Hizmet dijitaldir; fiziksel bir ürün gönderilmez."] },
        { h: "4. Plan ve fiyat", p: [planLine("tr"), "KDV dahil nihai fiyat ödemeden önce alıcıya gösterilir. Fiyatlar sonraki dönemler için önceden bildirimle değişebilir; değişiklik ödenmiş bir dönemi etkilemez."] },
        { h: "5. Ödeme", p: ["Ödeme, lisanslı ödeme kuruluşu iyzico üzerinden kredi veya banka kartı ile yapılır. Kart numaraları bizim tarafımızdan görülmez ve saklanmaz. Ücretli plan, alıcı iptal edene kadar her dönem yenilenir."] },
        { h: "6. Teslimat ve ifa", p: ["Hizmet elektronik ortamda sunulur. Ödeme onaylandıktan hemen sonra plan alıcının hesabında etkinleştirilir; bekleme veya kargo süresi yoktur."] },
        { h: "7. Cayma hakkı ve iptal", p: [
          "Tüketici, mesafeli sözleşmeden 14 gün içinde gerekçe göstermeksizin cayma hakkına sahiptir. Bu hizmet için bu süreyi tam olarak uygularız: alıcı bir planın ilk ödemesinden sonraki 14 gün içinde talep ederse ödeme tam olarak iade edilir.",
          `Bundan sonra alıcı istediği zaman iptal ederek bir sonraki yenilemeyi durdurabilir; plan ödenen dönemin sonuna kadar aktif kalır. İptal veya cayma için ${EM} adresine yazın. Ayrıntılar İptal ve iade sayfasındadır.`,
        ] },
        { h: "8. İade", p: ["İadeler, onaydan itibaren 14 gün içinde ödemede kullanılan karta yapılır; bankaya bağlı olarak kartınıza yansıması birkaç gün daha sürebilir."] },
        { h: "9. Alıcının yükümlülükleri", p: ["Alıcı doğru bilgi verir, giriş bilgilerini güvende tutar ve hizmeti Kullanım koşullarında anlatıldığı şekilde kullanır."] },
        { h: "10. Kişisel veriler", p: ["Kişisel veriler Gizlilik sayfasında ve KVKK aydınlatma metninde açıklandığı şekilde işlenir."] },
        { h: "11. Uyuşmazlıklar", p: ["Tüketici uyuşmazlıklarında kanunda belirtilen sınırlar dahilinde alıcının yerleşim yerindeki veya satıcının adresindeki Tüketici Hakem Heyeti ya da Tüketici Mahkemesi yetkilidir. Bu sözleşme zorunlu tüketici haklarını azaltmaz."] },
        { h: "12. Yürürlük", p: ["Alıcı, ödeme yapmadan önce bu sözleşmeyi ve ön bilgilendirmeyi elektronik ortamda okuyup kabul ettiğini onaylar. Sözleşme sipariş verildiğinde yürürlüğe girer."] },
      ],
    },
    ar: {
      title: "عقد البيع عن بُعد",
      intro: "يُبرم هذا العقد إلكترونياً وفق قانون حماية المستهلك التركي رقم 6502 ولائحة العقود عن بُعد بين البائع والمشتري المذكورين أدناه عندما يشترك المشتري في باقة alocup مدفوعة عبر alocup.com. يُرجى قراءته قبل الدفع.",
      sections: [
        { h: "1. البائع", p: seller("ar") },
        { h: "2. المشتري", p: ["صاحب المقهى أو النشاط الذي ينشئ الحساب ويطلب الباقة. بيانات المشتري ومقهاه هي التي أدخلها عند التسجيل وتظهر في لوحة التحكم."] },
        { h: "3. موضوع العقد", p: ["تقديم البائع للمشتري اشتراكاً شهرياً (أو سنوياً إن اختاره) في خدمة alocup لتنبيه جاهزية الطلب والقائمة الرقمية والطلب والولاء، بحسب الباقة التي يختارها. الخدمة رقمية ولا يُشحن أي منتج مادي."] },
        { h: "4. الباقات والسعر", p: [planLine("ar"), "يُعرض السعر النهائي شاملاً الضريبة على المشتري قبل الدفع. قد تتغير الأسعار للفترات القادمة بعد إشعار، ولا يؤثر التغيير على فترة مدفوعة."] },
        { h: "5. الدفع", p: ["يتم الدفع ببطاقة ائتمان أو خصم عبر مؤسسة الدفع المرخّصة iyzico. لا نرى أرقام البطاقات ولا نخزّنها. تتجدد الباقة المدفوعة كل فترة حتى يلغيها المشتري."] },
        { h: "6. التسليم والتنفيذ", p: ["تُقدَّم الخدمة إلكترونياً. تُفعَّل الباقة في حساب المشتري فور تأكيد الدفع دون انتظار أو شحن."] },
        { h: "7. حق العدول والإلغاء", p: [
          "للمستهلك حق العدول عن العقد عن بُعد خلال 14 يوماً دون إبداء سبب. نطبّق هذه المدة كاملة على هذه الخدمة: إذا طلب المشتري خلال 14 يوماً من أول دفعة لباقة ما فتُردّ الدفعة كاملة.",
          `بعد ذلك يمكنه الإلغاء في أي وقت لإيقاف التجديد التالي، وتبقى الباقة فعّالة حتى نهاية الفترة المدفوعة. للإلغاء أو العدول راسلنا على ${EM}. التفاصيل في صفحة الإلغاء والاسترداد.`,
        ] },
        { h: "8. الاسترداد", p: ["يُردّ المبلغ إلى البطاقة المستخدمة في الدفع خلال 14 يوماً من الموافقة، وقد يستغرق ظهوره بضعة أيام إضافية بحسب البنك."] },
        { h: "9. التزامات المشتري", p: ["يقدّم المشتري بيانات صحيحة ويحافظ على سرية تسجيل الدخول ويستخدم الخدمة كما في شروط الاستخدام."] },
        { h: "10. البيانات الشخصية", p: ["تُعالج البيانات الشخصية كما في صفحة الخصوصية وإشعار KVKK."] },
        { h: "11. النزاعات", p: ["في نزاعات المستهلك تختص لجنة تحكيم المستهلك أو محكمة المستهلك في محل إقامة المشتري أو عنوان البائع ضمن الحدود التي يقررها القانون. لا ينتقص هذا العقد من حقوق المستهلك الإلزامية."] },
        { h: "12. السريان", p: ["يقرّ المشتري بأنه قرأ هذا العقد والمعلومات المسبقة ووافق عليهما إلكترونياً قبل الدفع. يسري العقد عند تقديم الطلب."] },
      ],
    },
  },

  kvkk: {
    en: {
      title: "KVKK information notice",
      intro: "Information notice under Article 10 of the Turkish Personal Data Protection Law no. 6698 (KVKK) and the Communiqué on the Procedures and Principles of Fulfilling the Obligation to Inform.",
      sections: [
        { h: "Data controller", p: seller("en") },
        { h: "Personal data processed", p: ["Identity and contact data (name, phone, email); café and branch details; account and sign-in data; order and notification data; loyalty data (stamps, points, credit, optional birthday); technical data (device, browser, logs)."] },
        { h: "Purposes", p: ["Providing the order-ready pager, dashboard, menu, ordering and loyalty services; managing accounts, billing and support; keeping the service secure; meeting legal obligations; and improving the service."] },
        { h: "Legal bases", p: ["Performance of a contract, legal obligation, our legitimate interest in running and securing the service (without harming your rights), and your explicit consent where required, for example for offers and push notifications."] },
        { h: "Who receives it and transfers abroad", p: ["Hosting, database, email, notification and payment (iyzico) providers, and authorities where the law requires. Some providers are located abroad; data is transferred only as the KVKK allows, including on the basis of your explicit consent where required."] },
        { h: "Collection method", p: ["Data is collected electronically: forms on alocup.com, the guest pages when a QR code is scanned, and the dashboard."] },
        { h: "Your rights (Article 11)", p: [`You may learn whether your data is processed, request information, learn the purpose, know the third parties it is shared with, request correction or deletion, object to results, and claim damages for unlawful processing. Apply to ${EM}; we reply within 30 days. See also the Privacy page.`] },
      ],
    },
    tr: {
      title: "KVKK aydınlatma metni",
      intro: "6698 sayılı Kişisel Verilerin Korunması Kanunu'nun (KVKK) 10. maddesi ve Aydınlatma Yükümlülüğünün Yerine Getirilmesinde Uyulacak Usul ve Esaslar Hakkında Tebliğ uyarınca hazırlanmış aydınlatma metnidir.",
      sections: [
        { h: "Veri sorumlusu", p: seller("tr") },
        { h: "İşlenen kişisel veriler", p: ["Kimlik ve iletişim verileri (ad, telefon, e-posta); kafe ve şube bilgileri; hesap ve oturum verileri; sipariş ve bildirim verileri; sadakat verileri (damga, puan, bakiye, isteğe bağlı doğum günü); teknik veriler (cihaz, tarayıcı, kayıtlar)."] },
        { h: "İşleme amaçları", p: ["Sipariş hazır çağrı sistemi, panel, menü, sipariş ve sadakat hizmetlerinin sunulması; hesap, faturalama ve destek süreçlerinin yürütülmesi; hizmetin güvenliğinin sağlanması; yasal yükümlülüklerin yerine getirilmesi ve hizmetin geliştirilmesi."] },
        { h: "Hukuki sebepler", p: ["Sözleşmenin ifası, kanundan doğan yükümlülük, haklarınıza zarar vermemek kaydıyla hizmetin işletilmesi ve güvenliği konusundaki meşru menfaatimiz ve gereken hallerde açık rızanız (örneğin kampanyalar ve anlık bildirimler için)."] },
        { h: "Aktarım ve yurt dışına aktarım", p: ["Barındırma, veritabanı, e-posta, bildirim ve ödeme (iyzico) sağlayıcılarına ve kanunen gereken hallerde yetkili makamlara aktarılır. Bazı sağlayıcılar yurt dışındadır; aktarım yalnızca KVKK'nın izin verdiği şekilde, gereken hallerde açık rızanıza dayanarak yapılır."] },
        { h: "Toplama yöntemi", p: ["Veriler elektronik ortamda toplanır: alocup.com üzerindeki formlar, QR kod okutulduğunda açılan misafir sayfaları ve panel."] },
        { h: "Haklarınız (madde 11)", p: [`Kişisel verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, işleme amacını öğrenme, aktarıldığı üçüncü kişileri bilme, düzeltme veya silme isteme, sonuçlara itiraz etme ve kanuna aykırı işleme nedeniyle zararın giderilmesini talep etme haklarına sahipsiniz. ${EM} adresine başvurabilirsiniz; 30 gün içinde yanıtlarız. Gizlilik sayfasına da bakın.`] },
      ],
    },
    ar: {
      title: "إشعار KVKK",
      intro: "إشعار إعلامي وفق المادة 10 من قانون حماية البيانات الشخصية التركي رقم 6698 (KVKK) والبلاغ الخاص بإجراءات الوفاء بواجب الإعلام.",
      sections: [
        { h: "مسؤول البيانات", p: seller("ar") },
        { h: "البيانات المعالَجة", p: ["بيانات الهوية والاتصال (الاسم والهاتف والبريد)، وبيانات المقهى والفرع، وبيانات الحساب وتسجيل الدخول، وبيانات الطلبات والإشعارات، وبيانات الولاء (الأختام والنقاط والرصيد وعيد الميلاد الاختياري)، والبيانات التقنية (الجهاز والمتصفح والسجلات)."] },
        { h: "الأغراض", p: ["تقديم خدمات تنبيه جاهزية الطلب ولوحة التحكم والقائمة والطلب والولاء، وإدارة الحسابات والفوترة والدعم، وحماية الخدمة، والوفاء بالالتزامات القانونية، وتحسين الخدمة."] },
        { h: "الأسس القانونية", p: ["تنفيذ العقد والالتزام القانوني ومصلحتنا المشروعة في تشغيل الخدمة وحمايتها دون الإضرار بحقوقك، وموافقتك الصريحة عند اللزوم، مثل العروض والإشعارات."] },
        { h: "الجهات المستلمة والنقل إلى الخارج", p: ["مزوّدو الاستضافة وقاعدة البيانات والبريد والإشعارات والدفع (iyzico)، والجهات الرسمية عندما يوجب القانون. بعض المزوّدين خارج تركيا، ولا تُنقل البيانات إلا وفق ما يسمح به KVKK بما في ذلك بموافقتك الصريحة عند اللزوم."] },
        { h: "طريقة الجمع", p: ["تُجمع البيانات إلكترونياً: نماذج alocup.com وصفحات الضيف عند مسح رمز QR ولوحة التحكم."] },
        { h: "حقوقك (المادة 11)", p: [`يحق لك معرفة ما إذا كانت بياناتك تُعالج، وطلب معلومات عنها، ومعرفة الغرض، ومعرفة الأطراف التي تُنقل إليها، وطلب التصحيح أو الحذف، والاعتراض على النتائج، والمطالبة بالتعويض عن المعالجة المخالفة للقانون. راسلنا على ${EM} وسنرد خلال 30 يوماً.`] },
      ],
    },
  },

  contact: {
    en: { title: "Contact", intro: "Questions about alocup, your plan, billing or a refund? Reach us here.", sections: [
      { h: "Company details", p: seller("en") },
      { h: "Support", p: [`Email ${EM}${SUPPORT.whatsapp ? " or message us on WhatsApp" : ""}. We usually reply within one business day.`] },
    ] },
    tr: { title: "İletişim", intro: "alocup, planınız, faturalama veya iade hakkında sorularınız mı var? Bize buradan ulaşın.", sections: [
      { h: "Şirket bilgileri", p: seller("tr") },
      { h: "Destek", p: [`${EM} adresine yazın${SUPPORT.whatsapp ? " veya WhatsApp'tan mesaj atın" : ""}. Genellikle bir iş günü içinde yanıtlarız.`] },
    ] },
    ar: { title: "تواصل معنا", intro: "أسئلة عن alocup أو باقتك أو الفوترة أو الاسترداد؟ تواصل معنا هنا.", sections: [
      { h: "بيانات الشركة", p: seller("ar") },
      { h: "الدعم", p: [`راسلنا على ${EM}${SUPPORT.whatsapp ? " أو عبر واتساب" : ""}. نرد عادةً خلال يوم عمل.`] },
    ] },
  },
};
