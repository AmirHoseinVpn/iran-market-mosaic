import { createFileRoute } from "@tanstack/react-router";

import { MarketPage } from "@/components/market/MarketPage";
import { mergeTableSearch, parseTableSearch } from "@/lib/market/search-params";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/cars")({
  validateSearch: parseTableSearch,
  head: () => ({
    meta: pageMeta(
      "قیمت خودرو",
      "قیمت خودروهای داخلی، مونتاژی و وارداتی، صفر و کارکرده، در بگوچند.",
    ),
  }),
  component: Page,
});

function Page() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <MarketPage
      category="car"
      search={search}
      onSearchChange={(patch) =>
        void navigate({
          to: ".",
          search: (prev) => mergeTableSearch(prev, patch),
          replace: true,
          resetScroll: false,
        })
      }
    />
  );
}
