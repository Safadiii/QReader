/** The privacy policy, terms and cancellation/refund policy, in English, Turkish and Arabic. */
import type { HomeLang } from "./copy";
import { LEGAL_EXTRA } from "./legal-extra";

export type LegalDoc = "privacy" | "terms" | "refunds" | "distance" | "kvkk" | "contact";
export type LegalText = { title: string; intro: string; sections: { h: string; p: string[] }[] };

export const LEGAL_UPDATED_LABEL: Record<HomeLang, string> = {
  en: "Last updated: 5 December 2026",
  tr: "Son güncelleme: 5 Aralık 2026",
  ar: "آخر تحديث: 5 ديسمبر 2026",
};

const EM = "hello@alocup.com";

const BASE: Record<"privacy" | "terms" | "refunds", Record<HomeLang, LegalText>> = {
  privacy: {
    en: {
      title: "Privacy",
      intro: `This policy explains what Alocup (Turkey, "we") collects when cafés and their guests use alocup.com, and what we do with it. Questions: ${EM}.`,
      sections: [
        { h: "Who we are", p: ["Alocup runs the alocup order-ready pager and the café dashboard. For café owner and staff accounts we decide how personal data is used. For guest data entered in a café, the café is the one that decides and we process it on the café's behalf."] },
        { h: "What we collect", p: [
          "Café owners and staff: name, phone number, email, café and branch details, plan, and sign-in sessions.",
          "Guests: the order number and status, the time of each step, an optional rating, and, if you allow notifications, the push subscription of your browser or phone. If you join a loyalty card, the details you give to join it. We do not ask guests to create an account.",
          "Loyalty includes stamps, purchases, points, store credit, rewards and optional birthday month and day. Cafés may import existing member data. You can opt into café offers in the card inbox and separately enable browser notifications. You can withdraw consent on the card. We record preferences, inbox opens and subsequent visits. Saving a pass shares the card identifier and rewards information with your chosen wallet provider.",
          "Technical data: device and browser type, language, and basic logs we need to keep the service secure and working.",
        ] },
        { h: "Why we use it", p: ["To tell a guest their order is ready, to run the dashboard and loyalty cards, to keep the service safe, to answer support requests, and to improve speed and reliability. We do not sell personal data. We deliver café offers to members who opt in."] },
        { h: "Who sees it", p: ["Cafés see their own orders and guests. Our infrastructure providers (hosting, database, email and notification delivery) process data for us under their own terms. We share data with authorities only when the law requires it."] },
        { h: "Where it is stored and for how long", p: ["Data is stored with our cloud providers, which may be outside Turkey. We keep it while an account is active and for as long as the law or a dispute requires, then delete or anonymise it. Order data may be kept in aggregate form for statistics."] },
        { h: "Your rights", p: [`Under the Turkish Personal Data Protection Law (KVKK, no. 6698) you can ask whether we process your data, ask for a copy, correction or deletion, and object to certain uses. Write to ${EM} and we will answer within 30 days. Guests can also stop notifications at any time in their browser or phone settings.`] },
        { h: "Cookies", p: ["We use only the cookies and local storage the site needs: your sign-in session, loyalty card identifier and language choice. We do not use advertising cookies."] },
        { h: "Changes", p: ["If we change this policy we will update the date above and, for important changes, tell café owners by email."] },
      ],
    },
    tr: {
      title: "Gizlilik",
      intro: `Bu metin, kafeler ve misafirleri alocup.com'u kullandığında Alocup'un (Türkiye, "biz") hangi verileri topladığını ve bunları nasıl kullandığını açıklar. Sorular için: ${EM}.`,
      sections: [
        { h: "Biz kimiz", p: ["Alocup, sipariş hazır çağrı sistemini ve kafe panelini işletir. Kafe sahibi ve personel hesaplarındaki kişisel verilerin nasıl kullanılacağına biz karar veririz. Bir kafede misafirin girdiği veriler için kararı kafe verir, biz kafe adına işleriz."] },
        { h: "Neleri topluyoruz", p: [
          "Kafe sahipleri ve personel: ad, telefon numarası, e-posta, kafe ve şube bilgileri, plan ve oturum bilgileri.",
          "Misafirler: sipariş numarası ve durumu, her adımın zamanı, isteğe bağlı puan ve bildirime izin verirseniz tarayıcınızın veya telefonunuzun bildirim kaydı. Sadakat kartına katılırsanız katılmak için verdiğiniz bilgiler. Misafirlerden hesap açmalarını istemeyiz.",
          "Sadakat programında damgalar, alışverişler, puanlar, mağaza bakiyesi, ödüller ve isteğe bağlı olarak doğum günü ve ayı kaydedilir. Kafeler mevcut üye bilgilerini aktarabilir. Kartınızdan kampanya mesajlarına ve ayrıca tarayıcı bildirimlerine izin verebilir, izninizi geri çekebilirsiniz. Tercihleri, mesaj kutusunun açılmasını ve sonraki ziyaretleri kaydederiz. Kartı dijital cüzdanınıza eklediğinizde kart kodu ve ödül bilgileri cüzdan sağlayıcınızla paylaşılır.",
          "Teknik veriler: cihaz ve tarayıcı türü, dil ve hizmeti güvenli ve çalışır tutmak için gereken temel kayıtlar.",
        ] },
        { h: "Neden kullanıyoruz", p: ["Misafire siparişinin hazır olduğunu bildirmek, paneli ve sadakat kartlarını çalıştırmak, hizmeti güvende tutmak, destek taleplerini yanıtlamak ve hız ile güvenilirliği artırmak için. Kişisel verileri satmayız. İzin veren üyelere kafe kampanyalarını iletiriz."] },
        { h: "Kimler görür", p: ["Kafeler kendi siparişlerini ve misafirlerini görür. Altyapı sağlayıcılarımız (barındırma, veritabanı, e-posta ve bildirim iletimi) kendi şartları çerçevesinde bizim adımıza veri işler. Verileri yalnızca kanunen gerektiğinde yetkili makamlarla paylaşırız."] },
        { h: "Nerede ve ne kadar saklanır", p: ["Veriler, Türkiye dışında olabilecek bulut sağlayıcılarımızda saklanır. Hesap aktif olduğu sürece ve kanunun veya bir uyuşmazlığın gerektirdiği süre boyunca tutar, sonra sileriz veya anonim hale getiririz. Sipariş verileri istatistik için toplu biçimde saklanabilir."] },
        { h: "Haklarınız", p: [`6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında verilerinizin işlenip işlenmediğini sorabilir, bir kopyasını, düzeltilmesini veya silinmesini isteyebilir ve bazı kullanımlara itiraz edebilirsiniz. ${EM} adresine yazın, 30 gün içinde yanıtlarız. Misafirler bildirimleri tarayıcı veya telefon ayarlarından istediği zaman kapatabilir.`] },
        { h: "Çerezler", p: ["Yalnızca sitenin ihtiyaç duyduğu çerezleri ve yerel depolamayı kullanırız: oturumunuz ve dil seçiminiz. Reklam çerezi kullanmayız."] },
        { h: "Değişiklikler", p: ["Bu metni değiştirirsek yukarıdaki tarihi güncelleriz, önemli değişiklikleri kafe sahiplerine e-posta ile bildiririz."] },
      ],
    },
    ar: {
      title: "الخصوصية",
      intro: `توضح هذه السياسة ما تجمعه Alocup (تركيا، "نحن") عندما تستخدم المقاهي وضيوفها alocup.com، وماذا نفعل به. للأسئلة: ${EM}.`,
      sections: [
        { h: "من نحن", p: ["تدير Alocup نظام تنبيه جاهزية الطلب ولوحة تحكم المقهى. بالنسبة لحسابات أصحاب المقاهي والموظفين نحن من يقرر كيفية استخدام البيانات الشخصية. أما بيانات الضيوف المُدخلة في المقهى فالمقهى هو من يقرر بشأنها ونحن نعالجها نيابةً عنه."] },
        { h: "ما الذي نجمعه", p: [
          "أصحاب المقاهي والموظفون: الاسم ورقم الهاتف والبريد الإلكتروني وبيانات المقهى والفرع والباقة وجلسات تسجيل الدخول.",
          "الضيوف: رقم الطلب وحالته ووقت كل خطوة وتقييم اختياري، وإذا سمحت بالإشعارات فاشتراك الإشعارات لمتصفحك أو هاتفك. وإن انضممت إلى بطاقة ولاء فالبيانات التي تقدّمها للانضمام. لا نطلب من الضيوف إنشاء حساب.",
          "بيانات تقنية: نوع الجهاز والمتصفح واللغة وسجلات أساسية نحتاجها لإبقاء الخدمة آمنة وتعمل.",
        ] },
        { h: "لماذا نستخدمها", p: ["لإخبار الضيف بأن طلبه جاهز، ولتشغيل لوحة التحكم وبطاقات الولاء، ولحماية الخدمة، وللرد على طلبات الدعم، ولتحسين السرعة والموثوقية. لا نبيع البيانات الشخصية ولا نستخدمها للإعلانات."] },
        { h: "من يطّلع عليها", p: ["ترى المقاهي طلباتها وضيوفها فقط. ويعالج مزوّدو البنية التحتية لدينا (الاستضافة وقاعدة البيانات والبريد وإرسال الإشعارات) البيانات نيابةً عنا بموجب شروطهم. ولا نشارك البيانات مع الجهات الرسمية إلا عندما يوجب القانون ذلك."] },
        { h: "أين تُخزَّن ولكم من الوقت", p: ["تُخزَّن البيانات لدى مزوّدي السحابة لدينا وقد يكونون خارج تركيا. نحتفظ بها ما دام الحساب نشطاً وللمدة التي يتطلبها القانون أو أي نزاع، ثم نحذفها أو نجعلها مجهولة. وقد تُحفظ بيانات الطلبات بشكل مجمّع للإحصاءات."] },
        { h: "حقوقك", p: [`بموجب قانون حماية البيانات الشخصية التركي (KVKK رقم 6698) يمكنك السؤال عمّا إذا كنا نعالج بياناتك وطلب نسخة منها أو تصحيحها أو حذفها والاعتراض على بعض الاستخدامات. راسلنا على ${EM} وسنرد خلال 30 يوماً. ويمكن للضيوف إيقاف الإشعارات في أي وقت من إعدادات المتصفح أو الهاتف.`] },
        { h: "ملفات الارتباط", p: ["نستخدم فقط ملفات الارتباط والتخزين المحلي التي يحتاجها الموقع: جلسة تسجيل الدخول واختيار اللغة. لا نستخدم ملفات ارتباط إعلانية."] },
        { h: "التغييرات", p: ["إذا غيّرنا هذه السياسة فسنحدّث التاريخ أعلاه، وللتغييرات المهمة سنبلغ أصحاب المقاهي بالبريد الإلكتروني."] },
      ],
    },
  },

  terms: {
    en: {
      title: "Terms of use",
      intro: `These terms apply when you use alocup.com and the alocup service ("the Service") provided by Alocup, Turkey. By creating an account or using the Service you agree to them. Questions: ${EM}.`,
      sections: [
        { h: "The Service", p: ["alocup lets a café give guests an order number and QR code, tell their phone when the order is ready, and manage orders, a digital menu and a loyalty card from a dashboard. Features depend on the plan you choose."] },
        { h: "Your account", p: ["You must give correct details and keep your sign-in safe. You are responsible for what happens under your account and for the staff you invite. Tell us at once if you think someone else has access."] },
        { h: "Acceptable use", p: ["Do not misuse the Service: no unlawful content, no attempts to break, overload or reverse-engineer it, no sending spam through it, and no use that harms guests or other cafés."] },
        { h: "Your café and your guests", p: ["You are responsible for the prices, menu items, offers and loyalty rewards you publish, for fulfilling orders, and for informing your guests about how their data is used. alocup notifications are an aid and not a promise: network, phone settings or a closed browser can delay or block a notification, so a café should keep a way to call a guest in person."] },
        { h: "Plans and payment", p: ["Plans, prices and what each includes are shown on the pricing section of alocup.com. Prices are per branch per month, in Turkish lira, and may change for future periods with notice. See the cancellation and refund page for how to cancel."] },
        { h: "Availability", p: ["We work to keep the Service running but do not promise it will be uninterrupted or error free. We may update, change or pause parts of it, for example for maintenance."] },
        { h: "Liability", p: ["To the extent the law allows, we are not liable for indirect loss such as lost sales or profit, and our total liability for a claim is limited to the fees you paid for the Service in the three months before it. Nothing here limits liability that cannot be limited by law."] },
        { h: "Ending the agreement", p: ["You may stop using the Service and cancel at any time. We may suspend or end an account that breaks these terms or puts the Service or others at risk."] },
        { h: "Law and changes", p: ["These terms are governed by the laws of Turkey and the courts of Turkey have jurisdiction, without removing any mandatory consumer rights. We may update these terms and will change the date above; continuing to use the Service means you accept the update."] },
      ],
    },
    tr: {
      title: "Kullanım koşulları",
      intro: `Bu koşullar, Türkiye merkezli Alocup tarafından sunulan alocup.com ve alocup hizmetini ("Hizmet") kullandığınızda geçerlidir. Hesap oluşturarak veya Hizmeti kullanarak bunları kabul etmiş olursunuz. Sorular için: ${EM}.`,
      sections: [
        { h: "Hizmet", p: ["alocup, kafenin misafire sipariş numarası ve QR kod vermesini, sipariş hazır olduğunda misafirin telefonuna haber vermesini ve siparişleri, dijital menüyü ve sadakat kartını bir panelden yönetmesini sağlar. Özellikler seçtiğiniz plana göre değişir."] },
        { h: "Hesabınız", p: ["Doğru bilgi vermeli ve giriş bilgilerinizi güvende tutmalısınız. Hesabınızda olanlardan ve davet ettiğiniz personelden siz sorumlusunuz. Başkasının erişimi olduğunu düşünürseniz hemen bize bildirin."] },
        { h: "Kabul edilebilir kullanım", p: ["Hizmeti kötüye kullanmayın: yasa dışı içerik, Hizmeti bozma, aşırı yükleme veya tersine mühendislik girişimi, üzerinden spam gönderme ve misafirlere veya diğer kafelere zarar veren kullanım yasaktır."] },
        { h: "Kafeniz ve misafirleriniz", p: ["Yayınladığınız fiyatlardan, menü ürünlerinden, tekliflerden ve sadakat ödüllerinden, siparişlerin yerine getirilmesinden ve misafirlerinizi verilerinin nasıl kullanıldığı konusunda bilgilendirmekten siz sorumlusunuz. alocup bildirimleri bir yardımcıdır, taahhüt değildir: ağ, telefon ayarları veya kapalı bir tarayıcı bildirimi geciktirebilir ya da engelleyebilir. Bu yüzden kafe, misafiri yüz yüze çağırabilecek bir yöntemi de bulundurmalıdır."] },
        { h: "Planlar ve ödeme", p: ["Planlar, fiyatlar ve içerikleri alocup.com'daki fiyatlar bölümünde gösterilir. Fiyatlar şube başına aylıktır, Türk lirası cinsindendir ve sonraki dönemler için önceden bildirimle değişebilir. İptal için iptal ve iade sayfasına bakın."] },
        { h: "Erişilebilirlik", p: ["Hizmetin çalışır kalması için çabalarız ancak kesintisiz veya hatasız olacağını taahhüt etmeyiz. Bakım gibi nedenlerle bazı bölümleri güncelleyebilir, değiştirebilir veya durdurabiliriz."] },
        { h: "Sorumluluk", p: ["Kanunun izin verdiği ölçüde satış veya kâr kaybı gibi dolaylı zararlardan sorumlu değiliz; bir talep için toplam sorumluluğumuz, talepten önceki üç ayda Hizmet için ödediğiniz ücretle sınırlıdır. Kanunen sınırlandırılamayan sorumluluk bu hükümden etkilenmez."] },
        { h: "Sözleşmenin sona ermesi", p: ["Hizmeti istediğiniz zaman bırakabilir ve iptal edebilirsiniz. Bu koşulları ihlal eden veya Hizmeti ya da başkalarını riske atan hesabı askıya alabilir veya kapatabiliriz."] },
        { h: "Uygulanacak hukuk ve değişiklikler", p: ["Bu koşullara Türkiye hukuku uygulanır ve Türkiye mahkemeleri yetkilidir; zorunlu tüketici hakları saklıdır. Koşulları güncelleyebiliriz ve yukarıdaki tarihi değiştiririz; Hizmeti kullanmaya devam etmeniz güncellemeyi kabul ettiğiniz anlamına gelir."] },
      ],
    },
    ar: {
      title: "شروط الاستخدام",
      intro: `تسري هذه الشروط عند استخدامك alocup.com وخدمة alocup ("الخدمة") المقدّمة من Alocup في تركيا. بإنشاء حساب أو باستخدام الخدمة فإنك توافق عليها. للأسئلة: ${EM}.`,
      sections: [
        { h: "الخدمة", p: ["تتيح alocup للمقهى إعطاء الضيف رقم طلب ورمز QR، وإبلاغ هاتفه عندما يصبح الطلب جاهزاً، وإدارة الطلبات والقائمة الرقمية وبطاقة الولاء من لوحة تحكم. تختلف الميزات حسب الباقة التي تختارها."] },
        { h: "حسابك", p: ["يجب أن تقدّم بيانات صحيحة وأن تحافظ على أمان تسجيل دخولك. أنت مسؤول عمّا يحدث في حسابك وعن الموظفين الذين تدعوهم. أبلغنا فوراً إذا ظننت أن شخصاً آخر يصل إلى حسابك."] },
        { h: "الاستخدام المقبول", p: ["لا تسئ استخدام الخدمة: لا محتوى مخالفاً للقانون، ولا محاولة لتعطيلها أو إرهاقها أو فك شفرتها، ولا إرسال رسائل مزعجة عبرها، ولا استخدام يضر بالضيوف أو المقاهي الأخرى."] },
        { h: "مقهاك وضيوفك", p: ["أنت مسؤول عن الأسعار وأصناف القائمة والعروض ومكافآت الولاء التي تنشرها، وعن تجهيز الطلبات، وعن إبلاغ ضيوفك بكيفية استخدام بياناتهم. إشعارات alocup وسيلة مساعدة وليست وعداً: قد تؤخر الشبكة أو إعدادات الهاتف أو المتصفح المغلق الإشعار أو تمنعه، لذا ينبغي أن يحتفظ المقهى بطريقة لمناداة الضيف مباشرة."] },
        { h: "الباقات والدفع", p: ["تظهر الباقات والأسعار وما تشمله في قسم الأسعار في alocup.com. الأسعار لكل فرع شهرياً بالليرة التركية، وقد تتغير للفترات القادمة بعد إشعار. راجع صفحة الإلغاء والاسترداد لمعرفة كيفية الإلغاء."] },
        { h: "التوفّر", p: ["نعمل على إبقاء الخدمة تعمل لكننا لا نعد بأنها ستكون دون انقطاع أو أخطاء. وقد نحدّث أجزاء منها أو نغيّرها أو نوقفها مؤقتاً، مثلاً للصيانة."] },
        { h: "المسؤولية", p: ["بالقدر الذي يسمح به القانون لا نتحمل مسؤولية الخسائر غير المباشرة مثل خسارة المبيعات أو الأرباح، وتقتصر مسؤوليتنا الإجمالية عن أي مطالبة على الرسوم التي دفعتها مقابل الخدمة في الأشهر الثلاثة السابقة لها. ولا يقيّد هذا أي مسؤولية لا يجوز تقييدها قانوناً."] },
        { h: "إنهاء الاتفاق", p: ["يمكنك التوقف عن استخدام الخدمة والإلغاء في أي وقت. ويجوز لنا تعليق أو إنهاء حساب يخالف هذه الشروط أو يعرّض الخدمة أو الآخرين للخطر."] },
        { h: "القانون والتغييرات", p: ["تخضع هذه الشروط لقوانين تركيا وتختص بها محاكم تركيا، دون المساس بأي حقوق إلزامية للمستهلك. قد نحدّث هذه الشروط ونغيّر التاريخ أعلاه، واستمرارك في استخدام الخدمة يعني قبولك للتحديث."] },
      ],
    },
  },

  refunds: {
    en: {
      title: "Cancellation and refunds",
      intro: `How to cancel an alocup plan and when we refund. Questions or requests: ${EM}.`,
      sections: [
        { h: "Free plan", p: ["The free plan costs nothing and can be stopped at any time by simply not using it. We can delete your account on request."] },
        { h: "Cancelling a paid plan", p: [`You can cancel at any time by emailing ${EM} or messaging us on WhatsApp. Cancellation stops the next renewal. Your plan stays active until the end of the period you have already paid for, then moves to the free plan.`] },
        { h: "Refunds", p: [
          "If you cancel within 14 days of your first payment for a plan, tell us and we will refund that payment in full.",
          "After that, payments for a period already started are not refunded, and we do not refund partly used months.",
          "If we charged you by mistake, charged twice, or the Service was unavailable for a long period, we will correct it or refund the affected amount.",
        ] },
        { h: "How refunds are paid", p: ["Refunds go back to the original payment method. Depending on your bank this can take up to 10 business days after we approve it."] },
        { h: "Consumer rights", p: ["This page does not reduce any mandatory right you have under Turkish consumer law."] },
      ],
    },
    tr: {
      title: "İptal ve iade",
      intro: `Bir alocup planı nasıl iptal edilir ve ne zaman iade yaparız. Soru ve talepler için: ${EM}.`,
      sections: [
        { h: "Ücretsiz plan", p: ["Ücretsiz plan hiçbir ücret gerektirmez, kullanmayı bırakarak istediğiniz zaman sona erdirebilirsiniz. İsterseniz hesabınızı sileriz."] },
        { h: "Ücretli planı iptal etme", p: [`İstediğiniz zaman ${EM} adresine yazarak veya WhatsApp'tan mesaj atarak iptal edebilirsiniz. İptal, bir sonraki yenilemeyi durdurur. Planınız ödediğiniz dönemin sonuna kadar aktif kalır, sonra ücretsiz plana geçer.`] },
        { h: "İadeler", p: [
          "Bir planın ilk ödemesinden sonraki 14 gün içinde iptal ederseniz bize bildirin, o ödemeyi tam olarak iade ederiz.",
          "Bundan sonra, başlamış bir dönemin ödemesi iade edilmez ve kısmen kullanılmış aylar için iade yapmayız.",
          "Size yanlışlıkla ücret yansıtırsak, iki kez çekersek veya Hizmet uzun süre kullanılamazsa bunu düzeltir veya etkilenen tutarı iade ederiz.",
        ] },
        { h: "İadeler nasıl ödenir", p: ["İadeler ilk ödeme yöntemine yapılır. Bankanıza bağlı olarak onayımızdan sonra 10 iş gününe kadar sürebilir."] },
        { h: "Tüketici hakları", p: ["Bu sayfa, Türk tüketici hukuku kapsamındaki zorunlu haklarınızı azaltmaz."] },
      ],
    },
    ar: {
      title: "الإلغاء والاسترداد",
      intro: `كيفية إلغاء باقة alocup ومتى نردّ المبلغ. للأسئلة والطلبات: ${EM}.`,
      sections: [
        { h: "الباقة المجانية", p: ["الباقة المجانية لا تكلّف شيئاً ويمكنك إيقافها في أي وقت بعدم استخدامها. ويمكننا حذف حسابك عند الطلب."] },
        { h: "إلغاء باقة مدفوعة", p: [`يمكنك الإلغاء في أي وقت بمراسلتنا على ${EM} أو عبر واتساب. يوقف الإلغاء التجديد التالي. تبقى باقتك فعّالة حتى نهاية الفترة التي دفعتها، ثم تنتقل إلى الباقة المجانية.`] },
        { h: "الاسترداد", p: [
          "إذا ألغيت خلال 14 يوماً من أول دفعة لباقة ما فأخبرنا وسنردّ تلك الدفعة كاملة.",
          "بعد ذلك لا تُسترد دفعات فترة بدأت بالفعل، ولا نسترد الأشهر المستخدمة جزئياً.",
          "إذا حاسبناك بالخطأ أو خصمنا مرتين أو تعذّر الوصول إلى الخدمة لفترة طويلة فسنصحّح ذلك أو نردّ المبلغ المتأثر.",
        ] },
        { h: "كيف يُدفع الاسترداد", p: ["يعود المبلغ إلى وسيلة الدفع الأصلية. وقد يستغرق ذلك حتى 10 أيام عمل بعد موافقتنا، بحسب بنكك."] },
        { h: "حقوق المستهلك", p: ["لا تنتقص هذه الصفحة من أي حقوق إلزامية لك بموجب قانون المستهلك التركي."] },
      ],
    },
  },
};

export const LEGAL: Record<LegalDoc, Record<HomeLang, LegalText>> = { ...BASE, ...LEGAL_EXTRA };
