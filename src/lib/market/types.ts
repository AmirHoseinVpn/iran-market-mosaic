export type CategoryKey = "crypto" | "currency" | "gold" | "car";
export type Unit = "تومان" | "دلار";
/** ok: fresh price · stale: last price is old · unavailable: no price to show */
export type AssetStatus = "ok" | "stale" | "unavailable";

export interface AssetFact {
  label: string;
  value: string;
}

export interface Asset {
  id: string;
  name: string;
  /** Ticker or short descriptor shown next to the name. */
  symbol: string;
  category: CategoryKey;
  group: string;
  unit: Unit;
  price: number | null;
  /** 24h change in percent. */
  change: number | null;
  updatedAt: string;
  status: AssetStatus;
  rank?: number;
  facts: AssetFact[];
  keywords: string[];
}

export interface CategoryInfo {
  key: CategoryKey;
  label: string;
  description: string;
  to: "/crypto" | "/currencies" | "/gold" | "/cars";
  groups: { key: string; label: string }[];
  keywords: string[];
}

export interface PricePoint {
  t: number;
  price: number;
}

export type RangeKey = "1d" | "1w" | "1m" | "3m" | "1y";
