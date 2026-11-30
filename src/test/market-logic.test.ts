import { describe, expect, it } from "vitest";

import { sortAssets } from "@/components/market/PriceTable";
import { calcGoldPrice, calcProfitLoss, convertToToman } from "@/lib/calculators";
import { parseLocalizedNumber } from "@/lib/format";
import { getAllAssets, getHistory, searchAssets, searchCategories } from "@/lib/market/repository";

describe("search", () => {
  it.each([
    ["دلار آمریکا", "usd"],
    ["یورو", "eur"],
    ["طلای ۱۸ عیار", "gold-18"],
    ["سکه امامی", "coin-emami"],
    ["بیت‌کوین", "btc"],
    ["بیت کوین", "btc"],
    ["تتر", "usdt"],
  ])("finds %s first", (query, id) => {
    expect(searchAssets(query)[0]?.id).toBe(id);
  });

  it("maps «قیمت خودرو» to the cars market", () => {
    expect(searchCategories("قیمت خودرو").map((c) => c.key)).toEqual(["car"]);
  });
});

describe("numbers typed in Persian", () => {
  it("parses Persian digits, separators and decimals", () => {
    expect(parseLocalizedNumber("۱٬۲۵۰٫۵")).toBe(1250.5);
    expect(parseLocalizedNumber("abc")).toBeNull();
  });
});

describe("calculators", () => {
  it("adds wage, profit and tax on wage+profit to raw gold", () => {
    const r = calcGoldPrice({
      weightGrams: 2,
      pricePerGram: 1000,
      wagePercent: 10,
      profitPercent: 10,
      taxPercent: 10,
    });
    expect(r).toEqual({ base: 2000, wage: 200, profit: 220, tax: 42, total: 2462 });
  });

  it("reports loss as a negative percent", () => {
    expect(calcProfitLoss(100, 80, 5)).toEqual({ cost: 500, value: 400, diff: -100, percent: -20 });
  });

  it("converts dollar-priced assets through the dollar rate", () => {
    expect(convertToToman(2, 50, "دلار", 1000)).toBe(100_000);
    expect(convertToToman(2, 50, "تومان", 1000)).toBe(100);
  });
});

describe("price table", () => {
  it("keeps assets without a price at the bottom in both directions", () => {
    const all = getAllAssets();
    expect(sortAssets(all, "price", "asc").at(-1)?.price).toBeNull();
    expect(sortAssets(all, "price", "desc").at(-1)?.price).toBeNull();
  });

  it("ends every history series at the current price", () => {
    for (const a of getAllAssets()) {
      const h = getHistory(a, "1m");
      if (a.price === null) expect(h).toEqual([]);
      else expect(h.at(-1)?.price).toBeCloseTo(a.price, 6);
    }
  });
});
