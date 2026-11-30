import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { formatNumber } from "@/lib/format";
import { getHistory } from "@/lib/market/repository";
import type { SortDir, SortKey } from "@/lib/market/search-params";
import type { Asset } from "@/lib/market/types";
import { cn } from "@/lib/utils";

import { AssetIcon, ChangeBadge, PriceValue, Sparkline, UpdatedAt } from "./bits";

export function sortAssets(list: Asset[], sort: SortKey | undefined, dir: SortDir): Asset[] {
  if (!sort) return list;
  const sign = dir === "asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    if (sort === "name") return a.name.localeCompare(b.name, "fa") * sign;
    const av = sort === "price" ? a.price : a.change;
    const bv = sort === "price" ? b.price : b.change;
    // Assets without a value always sink to the bottom.
    if (av === null && bv === null) return 0;
    if (av === null) return 1;
    if (bv === null) return -1;
    return (av - bv) * sign;
  });
}

function SortHeader({
  label,
  sortKey,
  sort,
  dir,
  onSort,
  className,
}: {
  label: string;
  sortKey: SortKey;
  sort: SortKey | undefined;
  dir: SortDir;
  onSort: (key: SortKey) => void;
  className?: string;
}) {
  const active = sort === sortKey;
  const Icon = !active ? ArrowUpDown : dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th
      scope="col"
      aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
      className={cn("px-4 py-3 text-start font-medium", className)}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1 rounded-sm hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
          active && "text-foreground",
        )}
      >
        {label}
        <Icon className="size-3.5" aria-hidden="true" />
      </button>
    </th>
  );
}

export function PriceTable({
  assets,
  sort,
  dir,
  onSort,
  showRank = false,
}: {
  assets: Asset[];
  sort: SortKey | undefined;
  dir: SortDir;
  onSort: (key: SortKey) => void;
  showRank?: boolean;
}) {
  if (assets.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-card p-10 text-center">
        <p className="font-medium">موردی پیدا نشد</p>
        <p className="mt-1 text-sm text-muted-foreground">عبارت جستجو یا فیلتر را تغییر دهید.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      {/* Desktop: table */}
      <table className="hidden w-full text-sm md:table">
        <caption className="sr-only">جدول قیمت‌ها — داده‌های نمایشی</caption>
        <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
          <tr>
            {showRank && (
              <th scope="col" className="w-12 px-4 py-3 text-start font-medium">
                رتبه
              </th>
            )}
            <SortHeader label="نام" sortKey="name" sort={sort} dir={dir} onSort={onSort} />
            <SortHeader label="قیمت" sortKey="price" sort={sort} dir={dir} onSort={onSort} />
            <SortHeader
              label="تغییر ۲۴ ساعته"
              sortKey="change"
              sort={sort}
              dir={dir}
              onSort={onSort}
            />
            <th scope="col" className="px-4 py-3 text-start font-medium">
              روند هفتگی
            </th>
            <th scope="col" className="px-4 py-3 text-start font-medium">
              به‌روزرسانی
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {assets.map((asset) => (
            <tr key={asset.id} className="transition-colors hover:bg-muted/40">
              {showRank && (
                <td className="px-4 py-3 text-muted-foreground">
                  {asset.rank !== undefined ? formatNumber(asset.rank) : "—"}
                </td>
              )}
              <td className="px-4 py-3">
                <Link
                  to="/asset/$assetId"
                  params={{ assetId: asset.id }}
                  className="group flex items-center gap-3 rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <AssetIcon category={asset.category} />
                  <span className="min-w-0">
                    <span className="block font-semibold group-hover:text-teal-strong">
                      {asset.name}
                    </span>
                    <span className="block text-xs text-muted-foreground">{asset.symbol}</span>
                  </span>
                </Link>
              </td>
              <td className="px-4 py-3">
                <PriceValue asset={asset} className="text-base" />
              </td>
              <td className="px-4 py-3">
                <ChangeBadge value={asset.change} />
              </td>
              <td className="px-4 py-3" dir="ltr">
                <Sparkline
                  values={getHistory(asset, "1w").map((p) => p.price)}
                  className="ms-auto"
                />
              </td>
              <td className="px-4 py-3">
                <UpdatedAt asset={asset} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Mobile: stacked rows */}
      <ul className="divide-y md:hidden">
        {assets.map((asset) => (
          <li key={asset.id}>
            <Link
              to="/asset/$assetId"
              params={{ assetId: asset.id }}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3 active:bg-muted/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span className="flex min-w-0 items-center gap-3">
                <AssetIcon category={asset.category} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">
                    {showRank && asset.rank !== undefined && (
                      <span className="me-1.5 text-xs font-normal text-muted-foreground">
                        {formatNumber(asset.rank)}
                      </span>
                    )}
                    {asset.name}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {asset.symbol}
                  </span>
                </span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <PriceValue asset={asset} />
                <span className="flex items-center gap-2">
                  <UpdatedAt asset={asset} />
                  <ChangeBadge value={asset.change} className="text-xs" />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
