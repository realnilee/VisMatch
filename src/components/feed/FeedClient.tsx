"use client";

import { useState, useCallback } from "react";
import { SwipeStack } from "./SwipeStack";
import { FeedFilters, FilterState } from "./FeedFilters";
import { FeedCard } from "./SwipeCard";
import { Flame } from "lucide-react";

type Props = { initialCards: FeedCard[] };

export function FeedClient({ initialCards }: Props) {
  const [filterParams, setFilterParams] = useState<Record<string, string>>({});
  const [activeCount, setActiveCount] = useState(0);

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
    <div className="max-w-md mx-auto px-4 py-6 pb-24 sm:pb-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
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
          <FeedFilters onChange={handleFilterChange} />
        </div>
      </div>

      <SwipeStack initialCards={initialCards} filters={filterParams} />
    </div>
  );
}
