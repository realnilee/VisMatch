import { FeedCardSkeleton } from "@/components/ui/Skeleton";
import { Skeleton } from "@/components/ui/Skeleton";
import { Flame } from "lucide-react";

export default function FeedLoading() {
  return (
    <div className="h-full overflow-hidden flex flex-col sm:block sm:h-auto sm:overflow-visible">
      <div
        className="flex-1 min-h-0 flex flex-col sm:block max-w-md mx-auto w-full px-4 pt-4 sm:py-6 pb-0 sm:pb-6"
        style={{ paddingBottom: "calc(4rem + env(safe-area-inset-bottom, 0px))" }}
      >
        {/* Header row skeleton */}
        <div className="flex items-center justify-between mb-4 sm:mb-6 shrink-0">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{
                background: "linear-gradient(135deg, rgba(217,70,239,0.25), rgba(139,92,246,0.25))",
                border: "1px solid rgba(217,70,239,0.3)",
              }}
            >
              <Flame size={16} className="text-fuchsia-400" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-5 w-16 rounded-md" />
              <Skeleton className="h-3 w-36 rounded-md" />
            </div>
          </div>
          <Skeleton className="w-9 h-9 rounded-xl" />
        </div>

        {/* Card skeleton */}
        <div className="flex-1 min-h-0 sm:block">
          <div className="relative w-full h-full sm:h-[540px]">
            <FeedCardSkeleton />
          </div>
        </div>
      </div>
    </div>
  );
}
