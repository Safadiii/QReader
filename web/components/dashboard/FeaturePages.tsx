"use client";

import "./forms.css";
import "./extras.css";
import { useLang } from "@/lib/i18n";
import { MobileOrdersPanel } from "@/components/mobile/MobileOrdersPanel";
import { MenuPanel } from "@/components/mobile/MenuPanel";
import { OrderingDesk } from "@/components/mobile/OrderingDesk";
import { PlanNote } from "./PlanNote";

/** Ordering: the three ways a guest gets an order (counter, car, table). Nothing else lives here. */
export function OrderingView() {
  const { t } = useLang();
  return (
    <div className="fm-page ex-page">
      <h1 className="fm-title">{t("Sipariş yolları", "Ordering", "طرق الطلب")}</h1>
      <p className="fm-sub">
        {t(
          "Üç yol: kasa, araba ve masa. Kasada fişteki QR her zaman açıktır; araba ve masa siparişlerini buradan açarsınız.",
          "Three ways: counter, car and table. The receipt QR at the counter is always on; car and table orders are switched on here.",
          "ثلاث طرق: الكاونتر والسيارة والطاولة. رمز QR على الإيصال عند الكاونتر مفعّل دائماً؛ وتُفعَّل طلبات السيارة والطاولة من هنا.",
        )}
      </p>
      <PlanNote feature="mobile_orders" />
      <MobileOrdersPanel />
      <OrderingDesk />
    </div>
  );
}

/** The digital menu: a feature that supports ordering, not a way to order. */
export function MenuView() {
  const { t } = useLang();
  return (
    <div className="fm-page ex-page">
      <h1 className="fm-title">{t("Dijital menü", "Digital menu", "القائمة الرقمية")}</h1>
      <p className="fm-sub">
        {t(
          "Misafirin telefonundaki menü: kategoriler, ürünler, fiyatlar ve fotoğraflar. Araba ve masa siparişleri buradan seçilir.",
          "The menu on the guest's phone: sections, items, prices and photos. Car and table orders are picked from it.",
          "القائمة على هاتف الضيف: الأقسام والأصناف والأسعار والصور. ومنها تُختار طلبات السيارة والطاولة.",
        )}
      </p>
      <PlanNote feature="menu" />
      <MenuPanel />
    </div>
  );
}
