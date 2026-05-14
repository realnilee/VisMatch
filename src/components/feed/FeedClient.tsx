"use client";

import { useState, useCallback } from "react";
import { SwipeStack } from "./SwipeStack";
import { FeedFilters, FilterState } from "./FeedFilters";
import { FeedCard } from "./SwipeCard";

type Props = {
  initialCards: FeedCard[];
};

export function FeedClient({ initialCards }: Props) {
  const [filterParams, setFilterParams] = useState<Record<string, string>>({});

  const handleFilterChange = useCallback((filters: FilterState) => {
    const params: Record<string, string> = {};
    if (filters.genders.length) params.genders = filters.genders.join(",");
    if (filters.bodyTypes.length) params.bodyTypes = filters.bodyTypes.join(",");
    if (filters.hairColors.length) params.hairColors = filters.hairColors.join(",");
    if (filters.eyeColors.length) params.eyeColors = filters.eyeColors.join(",");
    if (filters.ageMin !== 18) params.ageMin = String(filters.ageMin);
    if (filters.ageMax !== 60) params.ageMax = String(filters.ageMax);
    if (filters.hasTattoos !== null) params.hasTattoos = String(filters.hasTattoos);
    if (filters.hasPiercings !== null) params.hasPiercings = String(filters.hasPiercings);
    setFilterParams(params);
  }, []);

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-white">Лента</h1>
          <p className="text-gray-500 text-xs mt-0.5">Свайп вправо — лайк, влево — пропуск</p>
        </div>
        <FeedFilters onChange={handleFilterChange} />
      </div>

      <SwipeStack initialCards={initialCards} filters={filterParams} />
    </div>
  );
}
