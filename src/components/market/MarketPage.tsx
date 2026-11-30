import { Search, X } from "lucide-react";
import { useState } from "react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatNumber, normalizeFa } from "@/lib/format";
import { getAssetsByCategory, getCategory } from "@/lib/market/repository";
import type { SortDir, SortKey, TableSearch, TableSearchPatch } from "@/lib/market/search-params";
import type { CategoryKey } from "@/lib/market/types";

import { Container, PageHeader, Segmented } from "./bits";
import { PriceTable, sortAssets } from "./PriceTable";

const SORT_OPTIONS: { value: string; label: string; sort?: SortKey; dir?: SortDir }[] = [
  { value: "default", label: "ترتیب پیش‌فرض" },
  { value: "price-desc", label: "گران‌ترین", sort: "price", dir: "desc" },
  { value: "price-asc", label: "ارزان‌ترین", sort: "price", dir: "asc" },
  { value: "change-desc", label: "بیشترین رشد", sort: "change", dir: "desc" },
  { value: "change-asc", label: "بیشترین افت", sort: "change", dir: "asc" },
  { value: "name-asc", label: "نام (الف تا ی)", sort: "name", dir: "asc" },
];

export function MarketPage({
  category,
  search,
  onSearchChange,
  note,
}: {
  category: CategoryKey;
  search: TableSearch;
  onSearchChange: (patch: TableSearchPatch) => void;
  note?: string;
}) {
  const info = getCategory(category);
  const [text, setText] = useState(search.q ?? "");
  const dir: SortDir = search.dir ?? "desc";
  const group = info.groups.some((g) => g.key === search.g) ? (search.g ?? "all") : "all";

  const q = normalizeFa(search.q ?? "");
  const filtered = getAssetsByCategory(category).filter((a) => {
    if (group !== "all" && a.group !== group) return false;
    if (!q) return true;
    return (
      normalizeFa(a.name).includes(q) ||
      normalizeFa(a.symbol).includes(q) ||
      a.keywords.some((k) => normalizeFa(k).includes(q))
    );
  });
  const rows = sortAssets(filtered, search.sort, dir);

  const updateText = (value: string) => {
    setText(value);
    onSearchChange({ q: value.trim() === "" ? undefined : value });
  };

  const onSort = (key: SortKey) => {
    if (search.sort !== key) onSearchChange({ sort: key, dir: key === "name" ? "asc" : "desc" });
    else if (dir === (key === "name" ? "asc" : "desc"))
      onSearchChange({ dir: key === "name" ? "desc" : "asc" });
    else onSearchChange({ sort: undefined, dir: undefined });
  };

  const sortValue = search.sort
    ? (SORT_OPTIONS.find((o) => o.sort === search.sort && o.dir === dir)?.value ?? "default")
    : "default";

  return (
    <>
      <PageHeader title={`قیمت ${info.label}`} description={info.description} />
      <Container className="py-6">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex w-full items-center gap-2 md:max-w-sm">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={text}
                onChange={(e) => updateText(e.target.value)}
                placeholder={`جستجو در ${info.label}…`}
                aria-label={`جستجو در ${info.label}`}
                className="h-11 bg-card ps-9 pe-9"
              />
              {text && (
                <button
                  type="button"
                  onClick={() => updateText("")}
                  aria-label="پاک کردن جستجو"
                  className="absolute end-2 top-1/2 inline-flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
            <div className="shrink-0 md:hidden">
              <Select
                value={sortValue}
                onValueChange={(v) => {
                  const o = SORT_OPTIONS.find((x) => x.value === v);
                  onSearchChange({ sort: o?.sort, dir: o?.dir });
                }}
              >
                <SelectTrigger className="h-11 w-36 bg-card" aria-label="مرتب‌سازی">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {info.groups.length > 0 && (
            <Segmented
              label="دسته‌بندی"
              value={group}
              onChange={(g) => onSearchChange({ g: g === "all" ? undefined : g })}
              options={[
                { value: "all", label: "همه" },
                ...info.groups.map((g) => ({ value: g.key, label: g.label })),
              ]}
            />
          )}
        </div>

        <PriceTable
          assets={rows}
          sort={search.sort}
          dir={dir}
          onSort={onSort}
          showRank={category === "crypto"}
        />

        <p className="mt-3 text-xs leading-6 text-muted-foreground">
          {formatNumber(rows.length)} مورد · همهٔ ارقام این جدول نمونه‌اند و قیمت واقعی بازار
          نیستند.
          {note ? ` ${note}` : ""}
        </p>
      </Container>
    </>
  );
}
