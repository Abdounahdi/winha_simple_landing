import type { Locale } from "./i18n/config";

// The 24 governorates of Tunisia. `id` is what gets stored with an order.
export type Governorate = { id: string } & Record<Locale, string>;

export const GOVERNORATES: Governorate[] = [
  { id: "tunis", en: "Tunis", fr: "Tunis", ar: "تونس" },
  { id: "ariana", en: "Ariana", fr: "Ariana", ar: "أريانة" },
  { id: "ben-arous", en: "Ben Arous", fr: "Ben Arous", ar: "بن عروس" },
  { id: "manouba", en: "Manouba", fr: "La Manouba", ar: "منوبة" },
  { id: "nabeul", en: "Nabeul", fr: "Nabeul", ar: "نابل" },
  { id: "zaghouan", en: "Zaghouan", fr: "Zaghouan", ar: "زغوان" },
  { id: "bizerte", en: "Bizerte", fr: "Bizerte", ar: "بنزرت" },
  { id: "beja", en: "Beja", fr: "Béja", ar: "باجة" },
  { id: "jendouba", en: "Jendouba", fr: "Jendouba", ar: "جندوبة" },
  { id: "kef", en: "Kef", fr: "Le Kef", ar: "الكاف" },
  { id: "siliana", en: "Siliana", fr: "Siliana", ar: "سليانة" },
  { id: "sousse", en: "Sousse", fr: "Sousse", ar: "سوسة" },
  { id: "monastir", en: "Monastir", fr: "Monastir", ar: "المنستير" },
  { id: "mahdia", en: "Mahdia", fr: "Mahdia", ar: "المهدية" },
  { id: "sfax", en: "Sfax", fr: "Sfax", ar: "صفاقس" },
  { id: "kairouan", en: "Kairouan", fr: "Kairouan", ar: "القيروان" },
  { id: "kasserine", en: "Kasserine", fr: "Kasserine", ar: "القصرين" },
  { id: "sidi-bouzid", en: "Sidi Bouzid", fr: "Sidi Bouzid", ar: "سيدي بوزيد" },
  { id: "gabes", en: "Gabes", fr: "Gabès", ar: "قابس" },
  { id: "medenine", en: "Medenine", fr: "Médenine", ar: "مدنين" },
  { id: "tataouine", en: "Tataouine", fr: "Tataouine", ar: "تطاوين" },
  { id: "gafsa", en: "Gafsa", fr: "Gafsa", ar: "قفصة" },
  { id: "tozeur", en: "Tozeur", fr: "Tozeur", ar: "توزر" },
  { id: "kebili", en: "Kebili", fr: "Kébili", ar: "قبلي" },
];

export const GOVERNORATE_BY_ID: Record<string, Governorate> = Object.fromEntries(GOVERNORATES.map((g) => [g.id, g]));
