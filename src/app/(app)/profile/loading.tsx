import { Skeleton, ProfileSectionSkeleton } from "@/components/ui/Skeleton";

export default function ProfileLoading() {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
      <div className="max-w-2xl mx-auto pb-20 sm:pb-10">
        {/* Cover photo skeleton */}
        <div className="relative">
          <Skeleton className="w-full h-52 sm:h-72 rounded-none sm:rounded-b-3xl" />
          {/* Avatar skeleton */}
          <div
            className="absolute -bottom-12 left-6"
            style={{ filter: "drop-shadow(0 4px 16px rgba(0,0,0,0.6))" }}
          >
            <Skeleton className="w-24 h-24 rounded-2xl" />
          </div>
        </div>

        {/* Name / info skeleton */}
        <div className="px-6 pt-16 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <Skeleton className="h-7 w-44 rounded-xl" />
              <Skeleton className="h-4 w-28 rounded-lg" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="w-10 h-10 rounded-xl" />
              <Skeleton className="w-10 h-10 rounded-xl" />
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="px-4 mb-4">
          <div
            className="rounded-2xl p-4 grid grid-cols-3 gap-4"
            style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-1.5">
                <Skeleton className="h-6 w-10 rounded-md" />
                <Skeleton className="h-3 w-14 rounded-md" />
              </div>
            ))}
          </div>
        </div>

        {/* Sections skeleton */}
        <div className="px-4 space-y-4">
          <ProfileSectionSkeleton />
          <ProfileSectionSkeleton />
          <ProfileSectionSkeleton />
        </div>
      </div>
    </div>
  );
}
