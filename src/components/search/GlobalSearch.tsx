import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useId, useMemo, useState, type KeyboardEvent } from "react";

import {
  AssetIcon,
  CATEGORY_ICON,
  CATEGORY_TONE,
  ChangeBadge,
  PriceValue,
} from "@/components/market/bits";
import { getPopularAssets, searchAssets, searchCategories } from "@/lib/market/repository";
import type { Asset, CategoryInfo } from "@/lib/market/types";
import { cn } from "@/lib/utils";

type Item = { kind: "category"; category: CategoryInfo } | { kind: "asset"; asset: Asset };

function buildItems(query: string): Item[] {
  if (query.trim() === "")
    return getPopularAssets()
      .slice(0, 6)
      .map((asset) => ({ kind: "asset", asset }));
  return [
    ...searchCategories(query).map((category): Item => ({ kind: "category", category })),
    ...searchAssets(query).map((asset): Item => ({ kind: "asset", asset })),
  ];
}

/**
 * The main price-discovery entry point. "hero" floats its suggestions under the field;
 * "inline" (used inside the search dialog) keeps them always visible.
 */
export function GlobalSearch({
  variant = "hero",
  autoFocus = false,
  onDone,
}: {
  variant?: "hero" | "inline";
  autoFocus?: boolean;
  onDone?: () => void;
}) {
  const navigate = useNavigate();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const items = useMemo(() => buildItems(query), [query]);
  const open = variant === "inline" || focused;
  const empty = query.trim() === "";

  const go = (item: Item | undefined) => {
    if (!item) return;
    setQuery("");
    setFocused(false);
    onDone?.();
    if (item.kind === "category") void navigate({ to: item.category.to });
    else void navigate({ to: "/asset/$assetId", params: { assetId: item.asset.id } });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocused(true);
      setActive((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(items[active]);
    } else if (e.key === "Escape" && variant === "hero") {
      setFocused(false);
    }
  };

  return (
    <div className="relative w-full text-start">
      <div className="relative">
        <Search
          className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && items[active] ? `${listId}-${active}` : undefined}
          aria-label="جستجوی قیمت"
          autoFocus={autoFocus}
          autoComplete="off"
          enterKeyHint="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setFocused(true);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={onKeyDown}
          placeholder="نام دارایی را بنویسید؛ مثلاً دلار، سکه امامی، بیت‌کوین…"
          className={cn(
            "w-full rounded-xl border bg-card ps-12 pe-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/60",
            variant === "hero" ? "h-14 border-transparent shadow-sm sm:h-16 sm:text-lg" : "h-12",
          )}
        />
      </div>

      {open && (
        <div
          className={cn(
            "overflow-hidden rounded-xl border bg-popover text-popover-foreground",
            variant === "hero" ? "absolute inset-x-0 top-full z-30 mt-2 shadow-lg" : "mt-3",
          )}
        >
          <p className="border-b px-4 py-2 text-xs text-muted-foreground">
            {empty ? "جستجوهای پرطرفدار" : items.length > 0 ? "نتیجه‌ها" : "نتیجه‌ای پیدا نشد"}
          </p>
          <ul
            id={listId}
            role="listbox"
            aria-label="پیشنهادهای جستجو"
            className="max-h-[22rem] overflow-y-auto py-1"
          >
            {items.map((item, i) => {
              const Icon = item.kind === "category" ? CATEGORY_ICON[item.category.key] : null;
              return (
                <li
                  key={item.kind === "category" ? `c-${item.category.key}` : item.asset.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(item)}
                  className={cn(
                    "grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5",
                    i === active && "bg-muted",
                  )}
                >
                  {item.kind === "category" ? (
                    <>
                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          className={cn(
                            "inline-flex size-9 shrink-0 items-center justify-center rounded-lg",
                            CATEGORY_TONE[item.category.key],
                          )}
                        >
                          {Icon && <Icon className="size-5" aria-hidden="true" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">
                            قیمت {item.category.label}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {item.category.description}
                          </span>
                        </span>
                      </span>
                      <span className="text-xs text-muted-foreground">بازار</span>
                    </>
                  ) : (
                    <>
                      <span className="flex min-w-0 items-center gap-3">
                        <AssetIcon category={item.asset.category} />
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{item.asset.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {item.asset.symbol}
                          </span>
                        </span>
                      </span>
                      <span className="flex flex-col items-end">
                        <PriceValue asset={item.asset} className="text-sm" />
                        <ChangeBadge value={item.asset.change} className="text-xs" />
                      </span>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          {!empty && items.length === 0 && (
            <p className="px-4 pb-4 text-sm text-muted-foreground">
              املای دیگری را امتحان کنید یا از دسته‌های بازار شروع کنید.
            </p>
          )}
          <p className="border-t px-4 py-2 text-[11px] text-muted-foreground">
            ارقام پیشنهادها نمونه‌اند و قیمت واقعی نیستند.
          </p>
        </div>
      )}
    </div>
  );
}
