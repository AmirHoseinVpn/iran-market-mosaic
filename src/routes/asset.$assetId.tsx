import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  AlertTriangle,
  ChevronLeft,
  Clock,
  GitCompareArrows,
  History,
  Info,
  RefreshCw,
} from "lucide-react";

import {
  AssetIcon,
  ChangeBadge,
  Container,
  DemoBadge,
  PriceValue,
  Segmented,
  UpdatedAt,
} from "@/components/market/bits";
import { SeriesChart } from "@/components/market/SeriesChart";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCompact, formatDateTime, formatNumber } from "@/lib/format";
import {
  getAsset,
  getCategory,
  getHistory,
  getRelatedAssets,
  RANGES,
  seriesChange,
} from "@/lib/market/repository";
import { parseRange } from "@/lib/market/search-params";
import type { Asset, RangeKey } from "@/lib/market/types";
import { pageMeta } from "@/lib/seo";

const VIEWS = [
  { value: "live", label: "عادی" },
  { value: "loading", label: "در حال بارگذاری" },
  { value: "stale", label: "دادهٔ قدیمی" },
  { value: "unavailable", label: "ناموجود" },
  { value: "error", label: "خطا" },
] as const;
type ViewState = (typeof VIEWS)[number]["value"];

interface DetailSearch {
  range?: RangeKey;
  view?: ViewState;
}

function parseSearch(search: Record<string, unknown>): DetailSearch {
  const out: DetailSearch = {};
  const range = parseRange(search["range"]);
  if (range) out.range = range;
  const view = VIEWS.find((v) => v.value === search["view"])?.value;
  if (view) out.view = view;
  return out;
}

export const Route = createFileRoute("/asset/$assetId")({
  validateSearch: parseSearch,
  beforeLoad: ({ params }) => {
    if (!getAsset(params.assetId)) throw notFound();
  },
  head: ({ params }) => {
    const asset = getAsset(params.assetId);
    return {
      meta: asset
        ? pageMeta(`قیمت ${asset.name}`, `قیمت، نمودار و تاریخچهٔ ${asset.name} در بگوچند.`)
        : [
            ...pageMeta("دارایی پیدا نشد", "این دارایی در بگوچند وجود ندارد."),
            { name: "robots", content: "noindex" },
          ],
    };
  },
  notFoundComponent: AssetNotFound,
  component: AssetPage,
});

function AssetNotFound() {
  return (
    <Container className="py-20 text-center">
      <h1 className="text-2xl font-bold">این دارایی پیدا نشد</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        نشانی را بررسی کنید یا از جستجو استفاده کنید.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">بازگشت به صفحهٔ اصلی</Link>
      </Button>
    </Container>
  );
}

function Card({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function LoadingState() {
  return (
    <div aria-busy="true" aria-label="در حال بارگذاری قیمت" className="space-y-4">
      <div className="rounded-xl border bg-card p-5">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="mt-4 h-10 w-56" />
        <Skeleton className="mt-3 h-4 w-40" />
      </div>
      <div className="rounded-xl border bg-card p-5">
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-negative/40 bg-negative/8 p-6 text-center"
    >
      <AlertTriangle className="mx-auto size-8 text-negative" aria-hidden="true" />
      <h2 className="mt-3 text-lg font-semibold">دریافت قیمت ناموفق بود</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        ارتباط با منبع قیمت برقرار نشد. چند لحظهٔ دیگر دوباره تلاش کنید.
      </p>
      <Button onClick={onRetry} className="mt-4 gap-2">
        <RefreshCw className="size-4" aria-hidden="true" />
        تلاش دوباره
      </Button>
    </div>
  );
}

function AssetPage() {
  const { assetId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const base = getAsset(assetId);
  if (!base) return <AssetNotFound />;

  const range = search.range ?? "1m";
  const view: ViewState = search.view ?? (base.status === "ok" ? "live" : base.status);
  const update = (patch: { range?: RangeKey; view?: ViewState }) =>
    void navigate({
      to: ".",
      search: (prev) => parseSearch({ ...prev, ...patch }),
      replace: true,
      resetScroll: false,
    });

  // The preview switch below can force a state so every design state is reviewable.
  const asset: Asset =
    view === "unavailable"
      ? { ...base, status: "unavailable", price: null, change: null }
      : view === "stale"
        ? { ...base, status: base.price === null ? "unavailable" : "stale" }
        : view === "live" && base.price !== null
          ? { ...base, status: "ok" }
          : base;

  const category = getCategory(asset.category);
  const history = getHistory(asset, range);
  const rangeChange = seriesChange(history);
  const prices = history.map((p) => p.price);
  const rangeLabel = RANGES.find((r) => r.key === range)?.label ?? "";
  const facts = [
    { label: "بازار", value: category.label },
    { label: "واحد قیمت", value: asset.unit },
    ...(prices.length > 0
      ? [
          {
            label: `بیشترین (${rangeLabel})`,
            value: `${formatNumber(Math.max(...prices))} ${asset.unit}`,
          },
          {
            label: `کمترین (${rangeLabel})`,
            value: `${formatNumber(Math.min(...prices))} ${asset.unit}`,
          },
        ]
      : []),
    ...asset.facts,
  ];

  return (
    <Container className="py-6">
      <nav
        aria-label="مسیر"
        className="mb-4 flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
      >
        <Link to="/" className="hover:text-foreground">
          خانه
        </Link>
        <ChevronLeft className="size-4" aria-hidden="true" />
        <Link to={category.to} className="hover:text-foreground">
          {category.label}
        </Link>
        <ChevronLeft className="size-4" aria-hidden="true" />
        <span className="text-foreground">{asset.name}</span>
      </nav>

      {view === "loading" ? (
        <LoadingState />
      ) : view === "error" ? (
        <ErrorState onRetry={() => update({ view: "live" })} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <section className="rounded-xl border bg-card p-4 sm:p-6">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <AssetIcon category={asset.category} className="size-12" />
                  <div className="min-w-0">
                    <h1 className="truncate text-xl font-bold sm:text-2xl">{asset.name}</h1>
                    <p className="truncate text-sm text-muted-foreground">{asset.symbol}</p>
                  </div>
                </div>
                <DemoBadge />
              </div>

              {asset.price === null ? (
                <div className="mt-6 rounded-lg bg-muted p-4">
                  <p className="font-semibold">قیمت در دسترس نیست</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    فعلاً قیمتی برای این دارایی ثبت نشده است. بعداً دوباره سر بزنید.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mt-6 flex flex-wrap items-end gap-x-4 gap-y-2">
                    <PriceValue
                      asset={asset}
                      className="text-3xl font-extrabold sm:text-4xl"
                      unitClassName="text-base"
                    />
                    <span className="flex items-center gap-2 pb-1">
                      <ChangeBadge value={asset.change} pill />
                      <span className="text-xs text-muted-foreground">۲۴ ساعت گذشته</span>
                    </span>
                  </div>
                  <p
                    className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
                    suppressHydrationWarning
                  >
                    <Clock className="size-3.5" aria-hidden="true" />
                    آخرین به‌روزرسانی (نمایشی): {formatDateTime(asset.updatedAt)}
                  </p>
                </>
              )}

              {asset.status === "stale" && (
                <div
                  role="status"
                  className="mt-4 flex gap-2 rounded-lg border border-gold/50 bg-gold/15 p-3 text-sm"
                >
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-warning"
                    aria-hidden="true"
                  />
                  <p>
                    <strong className="font-semibold">این قیمت قدیمی است.</strong> مدتی است قیمت
                    تازه‌ای دریافت نشده و رقم بالا آخرین قیمت ثبت‌شده است.
                  </p>
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-2">
                <Button asChild variant="outline" className="gap-2">
                  <Link to="/compare" search={{ a: asset.id }}>
                    <GitCompareArrows className="size-4" aria-hidden="true" />
                    مقایسه
                  </Link>
                </Button>
                <Button asChild variant="outline" className="gap-2">
                  <Link to="/history" search={{ asset: asset.id }}>
                    <History className="size-4" aria-hidden="true" />
                    تاریخچهٔ قیمت
                  </Link>
                </Button>
              </div>
            </section>

            <Card
              title="نمودار قیمت"
              action={
                <Segmented
                  label="بازهٔ زمانی"
                  value={range}
                  onChange={(r) => update({ range: r })}
                  options={RANGES.map((r) => ({ value: r.key, label: r.label }))}
                />
              }
            >
              {history.length === 0 ? (
                <div className="flex h-48 items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground">
                  نموداری برای نمایش وجود ندارد.
                </div>
              ) : (
                <>
                  <div className="mb-3 flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">تغییر در {rangeLabel}:</span>
                    <ChangeBadge value={rangeChange} />
                    <DemoBadge className="ms-auto" label="نمودار نمایشی" />
                  </div>
                  <SeriesChart
                    data={history.map((p) => ({ t: p.t, price: p.price }))}
                    series={[{ key: "price", label: asset.name, color: "var(--chart-1)" }]}
                    range={range}
                    filled
                    formatValue={(v) => `${formatNumber(v)} ${asset.unit}`}
                    formatAxis={formatCompact}
                  />
                </>
              )}
            </Card>

            <Card title="اطلاعات کلیدی">
              <dl className="grid gap-x-6 sm:grid-cols-2">
                {facts.map((f) => (
                  <div
                    key={f.label}
                    className="flex items-center justify-between gap-3 border-b py-2.5 text-sm last:border-b-0"
                  >
                    <dt className="text-muted-foreground">{f.label}</dt>
                    <dd className="font-medium">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          </div>

          <div className="space-y-4">
            <Card title="دارایی‌های مرتبط">
              <ul className="-my-2 divide-y">
                {getRelatedAssets(asset).map((r) => (
                  <li key={r.id}>
                    <Link
                      to="/asset/$assetId"
                      params={{ assetId: r.id }}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-sm py-2.5 hover:text-teal-strong focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{r.name}</span>
                        <UpdatedAt asset={r} />
                      </span>
                      <span className="flex flex-col items-end">
                        <PriceValue asset={r} className="text-sm text-foreground" />
                        <ChangeBadge value={r.change} className="text-xs" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>

            <Card title="منبع داده">
              <div className="flex gap-2 text-sm leading-7 text-muted-foreground">
                <Info className="mt-1 size-4 shrink-0" aria-hidden="true" />
                <p>
                  این نسخه به منبع قیمتی وصل نیست و ارقام نمونه‌اند. در نسخهٔ بعد نام منبع، زمان
                  دریافت و پیوند آن در همین بخش می‌آید.
                </p>
              </div>
            </Card>
          </div>
        </div>
      )}

      <section className="mt-8 rounded-xl border border-dashed p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold">پیش‌نمایش حالت‌های صفحه</h2>
          <DemoBadge label="فقط در نسخهٔ نمایشی" />
        </div>
        <Segmented
          label="حالت صفحه"
          value={view}
          onChange={(v) => update({ view: v })}
          options={VIEWS}
        />
      </section>
    </Container>
  );
}
