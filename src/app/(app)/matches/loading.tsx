import { MatchCardSkeleton } from "@/components/ui/Skeleton";
import { Skeleton } from "@/components/ui/Skeleton";

export default function MatchesLoading() {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
      <div className="max-w-lg mx-auto pb-20 sm:pb-6">
        {/* Tab bar skeleton */}
        <div
          className="sticky top-0 z-10 px-4 pt-4 pb-2 flex gap-2"
          style={{ background: "#0A0A14" }}
        >
          <Skeleton className="flex-1 h-10 rounded-xl" />
          <Skeleton className="flex-1 h-10 rounded-xl" />
        </div>

        {/* List skeleton */}
        <div className="mt-2 divide-y divide-white/[0.04]">
          {Array.from({ length: 7 }).map((_, i) => (
            <MatchCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
