import type { Asset, AssetFact, AssetStatus, CategoryInfo, CategoryKey, Unit } from "./types";

/**
 * DEMO DATA ONLY. Every price below is a round placeholder, not a market quote.
 * Phase 2 replaces this module with server-side reads; nothing else imports it
 * except ./repository.ts.
 */

export const CATEGORIES: Record<CategoryKey, CategoryInfo> = {
  crypto: {
    key: "crypto",
    label: "ارز دیجیتال",
    description: "۵۰ ارز دیجیتال برتر بر اساس رتبهٔ بازار",
    to: "/crypto",
    groups: [],
    keywords: ["رمزارز", "کریپتو", "ارزدیجیتال"],
  },
  currency: {
    key: "currency",
    label: "ارز",
    description: "نرخ بازار آزاد ایران و نرخ‌های رسمی جهانی",
    to: "/currencies",
    groups: [
      { key: "free", label: "بازار آزاد" },
      { key: "official", label: "نرخ رسمی" },
    ],
    keywords: ["ارز", "دلار", "صرافی"],
  },
  gold: {
    key: "gold",
    label: "طلا و سکه",
    description: "طلا، سکه و فلزات گران‌بهای جهانی",
    to: "/gold",
    groups: [
      { key: "gold", label: "طلا" },
      { key: "coin", label: "سکه" },
      { key: "metal", label: "فلزات جهانی" },
    ],
    keywords: ["طلا", "سکه", "فلز"],
  },
  car: {
    key: "car",
    label: "خودرو",
    description: "خودروهای داخلی، مونتاژی و وارداتی؛ صفر و کارکرده",
    to: "/cars",
    groups: [
      { key: "domestic", label: "داخلی" },
      { key: "assembled", label: "مونتاژی" },
      { key: "imported", label: "وارداتی" },
    ],
    keywords: ["خودرو", "ماشین", "اتومبیل"],
  },
};

export const CATEGORY_ORDER: CategoryKey[] = ["crypto", "currency", "gold", "car"];

/** Fixed timestamp so demo "last updated" values never pretend to be live. */
const DEMO_BASE = Date.UTC(2026, 10, 29, 9, 0, 0);

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

interface Extra {
  status?: AssetStatus;
  rank?: number;
  facts?: AssetFact[];
  keywords?: string[];
  flat?: boolean;
}

const VOLATILITY: Record<CategoryKey, number> = {
  crypto: 1,
  currency: 0.35,
  gold: 0.45,
  car: 0.25,
};

function asset(
  id: string,
  name: string,
  symbol: string,
  category: CategoryKey,
  group: string,
  unit: Unit,
  price: number,
  extra: Extra = {},
): Asset {
  const h = hash(id);
  const status = extra.status ?? "ok";
  const change = extra.flat
    ? 0
    : Math.round((((h % 601) - 280) / 100) * VOLATILITY[category] * 100) / 100;
  const minutesAgo = status === "stale" ? 60 * 26 : h % 12;
  const base: Asset = {
    id,
    name,
    symbol,
    category,
    group,
    unit,
    price: status === "unavailable" ? null : price,
    change: status === "unavailable" ? null : change,
    updatedAt: new Date(DEMO_BASE - minutesAgo * 60_000).toISOString(),
    status,
    facts: extra.facts ?? [],
    keywords: extra.keywords ?? [],
  };
  if (extra.rank !== undefined) base.rank = extra.rank;
  return base;
}

const crypto = (
  rank: number,
  id: string,
  name: string,
  symbol: string,
  price: number,
  extra: Extra = {},
) =>
  asset(id, name, symbol, "crypto", "all", "دلار", price, {
    rank,
    facts: [
      {
        label: "رتبهٔ بازار",
        value: `رتبهٔ نمایشی ${new Intl.NumberFormat("fa-IR").format(rank)}`,
      },
      { label: "نماد", value: symbol },
    ],
    ...extra,
  });

const car = (
  id: string,
  name: string,
  group: string,
  maker: string,
  condition: "صفر" | "کارکرده",
  year: string,
  price: number,
) =>
  asset(id, name, `${condition} · مدل ${year}`, "car", group, "تومان", price, {
    facts: [
      { label: "سازنده", value: maker },
      { label: "وضعیت", value: condition },
      { label: "مدل", value: year },
    ],
    keywords: [maker, condition, "خودرو", "ماشین"],
  });

export const DEMO_ASSETS: Asset[] = [
  // ارز دیجیتال
  crypto(1, "btc", "بیت‌کوین", "BTC", 100_000, { keywords: ["bitcoin"] }),
  crypto(2, "eth", "اتریوم", "ETH", 4_000, { keywords: ["ethereum", "اتر"] }),
  crypto(3, "usdt", "تتر", "USDT", 1, { flat: true, keywords: ["tether"] }),
  crypto(4, "bnb", "بایننس‌کوین", "BNB", 800),
  crypto(5, "sol", "سولانا", "SOL", 200, { keywords: ["solana"] }),
  crypto(6, "xrp", "ریپل", "XRP", 2, { keywords: ["ripple"] }),
  crypto(7, "usdc", "یواس‌دی کوین", "USDC", 1, { flat: true }),
  crypto(8, "doge", "دوج‌کوین", "DOGE", 0.2, { keywords: ["dogecoin"] }),
  crypto(9, "ada", "کاردانو", "ADA", 0.5, { keywords: ["cardano"] }),
  crypto(10, "trx", "ترون", "TRX", 0.3, { keywords: ["tron"] }),
  crypto(11, "ton", "تون‌کوین", "TON", 3, { keywords: ["toncoin"] }),
  crypto(12, "avax", "آوالانچ", "AVAX", 25),
  crypto(13, "link", "چین‌لینک", "LINK", 15),
  crypto(14, "dot", "پولکادات", "DOT", 4),
  crypto(15, "ltc", "لایت‌کوین", "LTC", 100, { keywords: ["litecoin"] }),
  crypto(16, "xlm", "استلار", "XLM", 0.4, { status: "stale" }),

  // ارز — بازار آزاد
  asset("usd", "دلار آمریکا", "USD", "currency", "free", "تومان", 100_000, {
    keywords: ["دلار", "dollar"],
  }),
  asset("eur", "یورو", "EUR", "currency", "free", "تومان", 110_000, { keywords: ["euro"] }),
  asset("gbp", "پوند انگلیس", "GBP", "currency", "free", "تومان", 130_000, { keywords: ["پوند"] }),
  asset("aed", "درهم امارات", "AED", "currency", "free", "تومان", 27_000, { keywords: ["درهم"] }),
  asset("try", "لیر ترکیه", "TRY", "currency", "free", "تومان", 3_000, {
    keywords: ["لیر"],
    status: "stale",
  }),
  asset("cad", "دلار کانادا", "CAD", "currency", "free", "تومان", 72_000),
  asset("aud", "دلار استرالیا", "AUD", "currency", "free", "تومان", 65_000),
  asset("cny", "یوان چین", "CNY", "currency", "free", "تومان", 14_000, { keywords: ["یوان"] }),
  // ارز — نرخ رسمی
  asset("usd-official", "دلار آمریکا (رسمی)", "USD", "currency", "official", "تومان", 60_000),
  asset("eur-official", "یورو (رسمی)", "EUR", "currency", "official", "تومان", 66_000),
  asset("gbp-official", "پوند انگلیس (رسمی)", "GBP", "currency", "official", "تومان", 78_000),
  asset("chf-official", "فرانک سوئیس (رسمی)", "CHF", "currency", "official", "تومان", 70_000),
  asset("jpy-official", "۱۰۰ ین ژاپن (رسمی)", "JPY", "currency", "official", "تومان", 40_000),
  asset("inr-official", "روپیهٔ هند (رسمی)", "INR", "currency", "official", "تومان", 700),

  // طلا و سکه
  asset("gold-18", "طلای ۱۸ عیار", "هر گرم", "gold", "gold", "تومان", 10_000_000, {
    keywords: ["گرم طلا", "طلا"],
  }),
  asset("gold-24", "طلای ۲۴ عیار", "هر گرم", "gold", "gold", "تومان", 13_300_000, {
    keywords: ["طلا"],
  }),
  asset("mesghal", "مثقال طلا", "هر مثقال", "gold", "gold", "تومان", 43_000_000, {
    keywords: ["آبشده"],
  }),
  asset("gold-used", "طلای دست دوم", "هر گرم", "gold", "gold", "تومان", 9_800_000),
  asset("coin-emami", "سکه امامی", "طرح جدید", "gold", "coin", "تومان", 100_000_000, {
    keywords: ["سکه تمام", "سکه"],
  }),
  asset("coin-bahar", "سکه بهار آزادی", "طرح قدیم", "gold", "coin", "تومان", 95_000_000, {
    keywords: ["سکه"],
  }),
  asset("coin-half", "نیم‌سکه", "نیم", "gold", "coin", "تومان", 55_000_000),
  asset("coin-quarter", "ربع‌سکه", "ربع", "gold", "coin", "تومان", 30_000_000),
  asset("coin-gram", "سکه گرمی", "یک گرم", "gold", "coin", "تومان", 15_000_000),
  asset("ounce-gold", "انس طلا", "XAU", "gold", "metal", "دلار", 4_000, { keywords: ["اونس"] }),
  asset("ounce-silver", "انس نقره", "XAG", "gold", "metal", "دلار", 50, {
    keywords: ["نقره", "اونس"],
  }),
  asset("platinum", "پلاتین", "XPT", "gold", "metal", "دلار", 1_500),
  asset("palladium", "پالادیوم", "XPD", "gold", "metal", "دلار", 1_200, { status: "unavailable" }),

  // خودرو
  car("peugeot-207", "پژو ۲۰۷ دستی", "domestic", "ایران‌خودرو", "صفر", "۱۴۰۵", 1_000_000_000),
  car("soren-plus", "سمند سورن پلاس", "domestic", "ایران‌خودرو", "صفر", "۱۴۰۵", 800_000_000),
  car("tara", "تارا دستی", "domestic", "ایران‌خودرو", "صفر", "۱۴۰۵", 1_100_000_000),
  car("dena-plus", "دنا پلاس توربو", "domestic", "ایران‌خودرو", "صفر", "۱۴۰۵", 1_300_000_000),
  car("quick", "کوییک GXR", "domestic", "سایپا", "صفر", "۱۴۰۵", 600_000_000),
  car("shahin", "شاهین G", "domestic", "سایپا", "صفر", "۱۴۰۵", 900_000_000),
  car(
    "peugeot-206-used",
    "پژو ۲۰۶ تیپ ۲",
    "domestic",
    "ایران‌خودرو",
    "کارکرده",
    "۱۴۰۰",
    650_000_000,
  ),
  car("pride-131-used", "پراید ۱۳۱", "domestic", "سایپا", "کارکرده", "۱۳۹۸", 350_000_000),
  car("jac-s5", "جک S5", "assembled", "کرمان‌موتور", "صفر", "۱۴۰۵", 2_000_000_000),
  car("mvm-x22", "ام‌وی‌ام X22 پرو", "assembled", "مدیران‌خودرو", "صفر", "۱۴۰۵", 1_400_000_000),
  car("tiggo-7", "چری تیگو ۷ پرو", "assembled", "مدیران‌خودرو", "صفر", "۱۴۰۵", 2_500_000_000),
  car("fidelity", "فیدلیتی پرایم", "assembled", "بهمن‌موتور", "صفر", "۱۴۰۵", 3_000_000_000),
  car("haima-s7-used", "هایما S7", "assembled", "ایران‌خودرو", "کارکرده", "۱۴۰۱", 1_700_000_000),
  car("corolla", "تویوتا کرولا", "imported", "تویوتا", "صفر", "۲۰۲۶", 4_000_000_000),
  car("elantra", "هیوندای النترا", "imported", "هیوندای", "صفر", "۲۰۲۶", 3_500_000_000),
  car("sportage-used", "کیا اسپورتیج", "imported", "کیا", "کارکرده", "۲۰۱۷", 5_000_000_000),
];

export const POPULAR_IDS = [
  "usd",
  "eur",
  "gold-18",
  "coin-emami",
  "btc",
  "usdt",
  "mesghal",
  "peugeot-207",
];
