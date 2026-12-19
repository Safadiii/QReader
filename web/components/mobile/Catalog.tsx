import { useState, useRef, useEffect } from "react";
import type { MenuItem } from "./MenuBrowser";
import "./catalog.css";

export type Language = "tr" | "en" | "ar";
type Label = { name: string; en?: string; ar?: string };
type Choice = Label & { id: string; cents: number; available: boolean };
type Group = Label & {
  required: boolean;
  multiple: boolean;
  choices: Choice[];
};
type Info = { dietary?: string; allergens?: string };
type Translation = Info & {
  name?: string;
  description?: string;
  category?: string;
};
export type Catalog = Info & {
  en?: Translation;
  ar?: Translation;
  groups?: Group[];
};

const label = (v: Label, lang: Language) =>
  (lang !== "tr" && v[lang]) || v.name;
export function localize(i: MenuItem, lang: Language) {
  const cat = i.catalog;
  const tr = lang === "tr" ? undefined : cat?.[lang];
  return {
    ...i,
    name: tr?.name || i.name,
    description: tr?.description || i.description,
    category: tr?.category || i.category,
    allergens: tr?.allergens || cat?.allergens,
    dietary: tr?.dietary || cat?.dietary,
    available:
      i.available &&
      !cat?.groups?.some(
        (g) => g.required && !g.choices.some((c) => c.available),
      ),
  };
}
export function variant(i: MenuItem, ids: string[], lang: Language) {
  const picks: Choice[] = [];
  for (const g of i.catalog?.groups ?? []) {
    const selected = g.choices.filter((c) => c.available && ids.includes(c.id));
    if (
      (g.required && !selected.length) ||
      (!g.multiple && selected.length > 1)
    )
      return null;
    picks.push(...selected);
  }
  if (picks.length !== ids.length || !i.available) return null;
  return {
    ...i,
    item_id: i.id,
    choices: ids,
    id: [i.id, ...ids].join(":"),
    detail: picks.map((c) => label(c, lang)).join(" · "),
    price_cents: picks.reduce((n, c) => n + c.cents, i.price_cents),
  };
}

export function Customize({
  item,
  lang,
  currency,
  close,
  add,
  can,
}: {
  item: MenuItem;
  lang: Language;
  currency: string;
  close: () => void;
  add: (key: string) => void;
  can: boolean;
}) {
  const [ids, select] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const t = (tr: string, en: string, ar: string) => ({ tr, en, ar })[lang];
  const price = (n: number) =>
    currency + (n / 100).toLocaleString(lang, { maximumFractionDigits: 2 });
  const selected = variant(item, ids, lang);
  return (
    <dialog
      className="cup-picker"
      ref={dialog}
      onCancel={close}
      aria-label={item.name}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      <header>
        <strong>{item.name}</strong>
        <button onClick={close} aria-label={t("Kapat", "Close", "إغلاق")}>
          ×
        </button>
      </header>
      {item.catalog?.groups?.map((g, index) => (
        <fieldset key={index}>
          <legend>
            {label(g, lang)}{" "}
            <small>
              {g.required
                ? t("Zorunlu", "Required", "مطلوب")
                : t("İsteğe bağlı", "Optional", "اختياري")}
            </small>
          </legend>
          {g.choices.map((c) => (
            <label key={c.id} aria-disabled={!c.available}>
              <input
                type={g.multiple || !g.required ? "checkbox" : "radio"}
                name={"group" + index}
                checked={ids.includes(c.id)}
                disabled={!c.available || !can}
                onChange={(e) => {
                  const rest = ids.filter((id) =>
                    g.multiple
                      ? id !== c.id
                      : !g.choices.some((o) => o.id === id),
                  );
                  select(e.target.checked ? [...rest, c.id].sort() : rest);
                }}
              />
              {label(c, lang)}
              <span>
                {!c.available
                  ? t("Tükendi", "Sold out", "نفد")
                  : c.cents
                    ? "+" + price(c.cents)
                    : "—"}
              </span>
            </label>
          ))}
        </fieldset>
      ))}
      {can && (
        <footer>
          <button
            disabled={!selected}
            onClick={() => {
              if (selected) {
                add(selected.id);
                close();
              }
            }}
          >
            {selected
              ? t("Sepete ekle", "Add to bag", "أضف للسلة") +
                " · " +
                price(selected.price_cents)
              : t(
                  "Seçimini tamamla",
                  "Choose required options",
                  "أكمل اختياراتك",
                )}
          </button>
        </footer>
      )}
    </dialog>
  );
}

function choice(name = "", en = "", ar = "", cents = 0): Choice {
  return { id: crypto.randomUUID(), name, en, ar, cents, available: true };
}
function presets(): Group[] {
  return [
    {
      name: "Boy",
      en: "Size",
      ar: "الحجم",
      required: true,
      multiple: false,
      choices: [
        choice("Küçük", "Small", "صغير"),
        choice("Orta", "Medium", "وسط", 1500),
        choice("Büyük", "Large", "كبير", 2500),
      ],
    },
    {
      name: "Süt",
      en: "Milk",
      ar: "الحليب",
      required: true,
      multiple: false,
      choices: [
        choice("Tam yağlı", "Whole", "كامل الدسم"),
        choice("Yulaf", "Oat", "شوفان", 3000),
        choice("Laktozsuz", "Lactose-free", "خالٍ من اللاكتوز", 1500),
      ],
    },
    {
      name: "Ekstralar",
      en: "Extras",
      ar: "إضافات",
      required: false,
      multiple: true,
      choices: [
        choice("Ekstra shot", "Extra shot", "جرعة إضافية", 2000),
        choice("Vanilya şurubu", "Vanilla syrup", "شراب الفانيلا", 1500),
      ],
    },
  ];
}

export function CatalogEditor({
  value = {},
  change,
  t,
  currency,
}: {
  value?: Catalog;
  change: (v: Catalog) => void;
  t: (tr: string, en: string) => string;
  currency: string;
}) {
  const groups = value.groups ?? [];
  const set = (groups: Group[]) => change({ ...value, groups });
  const field = (
    title: string,
    text: string | undefined,
    update: (s: string) => void,
    maxLength = 45,
  ) => (
    <input
      className="fm-input"
      placeholder={title}
      aria-label={title}
      value={text ?? ""}
      maxLength={maxLength}
      onChange={(e) => update(e.target.value)}
    />
  );
  const names = (v: Label, update: (p: Partial<Label>) => void) => (
    <>
      {field(t("Ad", "Name"), v.name, (name) => update({ name }))}
      {field("English", v.en, (en) => update({ en }))}
      {field("العربية", v.ar, (ar) => update({ ar }))}
    </>
  );
  const diet = t("Beslenme bilgisi", "Dietary information"),
    allergy = t("Alerjenler", "Allergens");
  return (
    <details className="cup-edit">
      <summary>
        {t(
          "Seçenekler, alerjenler ve diller",
          "Options, allergens and languages",
        )}{" "}
        · {groups.length}
      </summary>
      <div>
        {field(
          diet,
          value.dietary,
          (dietary) => change({ ...value, dietary }),
          120,
        )}
        {field(
          allergy,
          value.allergens,
          (allergens) => change({ ...value, allergens }),
          200,
        )}
      </div>
      {(["en", "ar"] as const).map((lang) => (
        <details key={lang}>
          <summary>{lang === "en" ? "English" : "العربية"}</summary>
          <div>
            {(
              [
                "name",
                "category",
                "description",
                "dietary",
                "allergens",
              ] as const
            ).map((k, n) => (
              <span key={k}>
                {field(
                  [
                    t("Ürün", "Product"),
                    t("Kategori", "Category"),
                    t("Açıklama", "Description"),
                    diet,
                    allergy,
                  ][n],
                  value[lang]?.[k],
                  (s) =>
                    change({ ...value, [lang]: { ...value[lang], [k]: s } }),
                  [80, 40, 200, 120, 200][n],
                )}
              </span>
            ))}
          </div>
        </details>
      ))}
      {!groups.length && (
        <button type="button" onClick={() => set(presets())}>
          +{" "}
          {t(
            "Kahve şablonu · Örnek fiyatları kontrol edin",
            "Coffee template · Review sample prices",
          )}
        </button>
      )}
      {groups.map((g, n) => {
        const patch = (p: Partial<Group>) =>
          set(groups.map((v, j) => (j === n ? { ...v, ...p } : v)));
        return (
          <fieldset key={n}>
            <legend>
              {t("Grup", "Group")} {n + 1}
            </legend>
            <div>{names(g, patch)}</div>
            <div>
              <label>
                <input
                  type="checkbox"
                  checked={g.required}
                  onChange={(e) => patch({ required: e.target.checked })}
                />{" "}
                {t("Zorunlu", "Required")}
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={g.multiple}
                  onChange={(e) => patch({ multiple: e.target.checked })}
                />{" "}
                {t("Çoklu seçim", "Multiple choices")}
              </label>
              <button
                type="button"
                onClick={() => set(groups.filter((x) => x !== g))}
              >
                {t("Grubu sil", "Remove group")}
              </button>
            </div>
            {g.choices.map((c) => {
              const update = (p: Partial<Choice>) =>
                patch({
                  choices: g.choices.map((x) => (x === c ? { ...c, ...p } : x)),
                });
              return (
                <div key={c.id} className="cup-option">
                  {names(c, update)}
                  <label>
                    + {currency}{" "}
                    <input
                      type="number"
                      min="0"
                      max="10000"
                      step="0.01"
                      defaultValue={c.cents / 100}
                      onChange={(e) =>
                        update({
                          cents: Math.round(Number(e.target.value) * 100),
                        })
                      }
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={c.available}
                      onChange={(e) => update({ available: e.target.checked })}
                    />{" "}
                    {t("Satışta", "Available")}
                  </label>
                  <button
                    type="button"
                    disabled={g.choices.length === 1}
                    onClick={() =>
                      patch({ choices: g.choices.filter((x) => x !== c) })
                    }
                  >
                    {t("Sil", "Remove")}
                  </button>
                </div>
              );
            })}
            <button
              type="button"
              disabled={g.choices.length >= 20}
              onClick={() => patch({ choices: [...g.choices, choice()] })}
            >
              + {t("Seçenek", "Choice")}
            </button>
          </fieldset>
        );
      })}
      <button
        type="button"
        disabled={groups.length >= 8}
        onClick={() =>
          set([
            ...groups,
            { name: "", multiple: false, required: false, choices: [choice()] },
          ])
        }
      >
        + {t("Yeni grup", "New group")}
      </button>
    </details>
  );
}
