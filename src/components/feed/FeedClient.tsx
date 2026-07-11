"use client";

import { useState, useCallback } from "react";
import { SwipeStack } from "./SwipeStack";
import { FeedFilters, FilterState } from "./FeedFilters";
import { FeedCard } from "./SwipeCard";
import { Flame } from "lucide-react";

type Props = { initialCards: FeedCard[]; isGuest?: boolean; hasSkips?: boolean; plan?: string };

export function FeedClient({ initialCards, isGuest = false, hasSkips = false, plan = "FREE" }: Props) {
  const [filterParams, setFilterParams] = useState<Record<string, string>>({});
  const [activeCount, setActiveCount] = useState(0);
  const [filterKey, setFilterKey] = useState(0);

  const handleResetFilters = useCallback(() => {
    setFilterParams({});
    setActiveCount(0);
    setFilterKey((k) => k + 1);
  }, []);

  const handleFilterChange = useCallback((filters: FilterState) => {
    const params: Record<string, string> = {};
    if (filters.genders.length) params.genders = filters.genders.join(",");
    if (filters.bodyTypes.length) params.bodyTypes = filters.bodyTypes.join(",");
    if (filters.hairColors.length) params.hairColors = filters.hairColors.join(",");
    if (filters.eyeColors.length) params.eyeColors = filters.eyeColors.join(",");
    if (filters.ageMin !== 18) params.ageMin = String(filters.ageMin);
    if (filters.ageMax !== 60) params.ageMax = String(filters.ageMax);
    if (filters.heightMin !== 140) params.heightMin = String(filters.heightMin);
    if (filters.heightMax !== 220) params.heightMax = String(filters.heightMax);
    if (filters.hasTattoos !== null) params.hasTattoos = String(filters.hasTattoos);
    if (filters.hasPiercings !== null) params.hasPiercings = String(filters.hasPiercings);

    const count = [
      filters.genders.length,
      filters.bodyTypes.length,
      filters.hairColors.length,
      filters.eyeColors.length,
      filters.hasTattoos !== null ? 1 : 0,
      filters.hasPiercings !== null ? 1 : 0,
      filters.ageMin > 18 || filters.ageMax < 60 ? 1 : 0,
      filters.heightMin > 140 || filters.heightMax < 220 ? 1 : 0,
    ].reduce((a, b) => a + b, 0);

    setActiveCount(count);
    setFilterParams(params);
  }, []);

  return (
    /*
     * Mobile: h-full + overflow-hidden = lenta ne skrolitsya kak stranica.
     * Karochki nahodatsya vnutri ogranichenogo kontejnera.
     * Desktop: obichniy scroll s max-w-md centrovkoj.
     *
     * pb-16 (bottom nav height) only on mobile so cards aren't hidden under the nav.
     */
    <div className="h-full overflow-hidden flex flex-col sm:block sm:h-auto sm:overflow-visible">
      {/* ── Inner container — centered, padding accounts for mobile nav ── */}
      <div className="flex-1 min-h-0 flex flex-col sm:block max-w-md mx-auto w-full px-4 pt-4 sm:py-6 pb-0 sm:pb-6"
        style={{ paddingBottom: "calc(4rem + env(safe-area-inset-bottom, 0px))" }}
      >
        {/* Header row */}
        <div className="flex items-center justify-between mb-4 sm:mb-6 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.25), rgba(139,92,246,0.25))", border: "1px solid rgba(217,70,239,0.3)" }}>
              <Flame size={16} className="text-fuchsia-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white leading-none">Лента</h1>
              <p className="text-gray-600 text-[11px] mt-0.5">свайп → лайк · ← пропуск · ↑ супер</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeCount > 0 && (
              <span className="text-[11px] text-fuchsia-400 font-semibold">
                {activeCount} фильтр{activeCount === 1 ? "" : activeCount < 5 ? "а" : "ов"}
              </span>
            )}
            <FeedFilters key={filterKey} onChange={handleFilterChange} />
          </div>
        </div>

        {/* SwipeStack — takes remaining vertical space on mobile.
            Must be flex flex-col so SwipeStack's flex-1 root resolves correctly. */}
        <div className="flex-1 min-h-0 flex flex-col sm:block">
          <SwipeStack initialCards={initialCards} filters={filterParams} isGuest={isGuest} hasSkips={hasSkips} plan={plan} onResetFilters={handleResetFilters} />
        </div>
      </div>
    </div>
  );
}
