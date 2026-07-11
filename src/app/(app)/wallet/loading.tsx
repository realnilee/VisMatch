import { Skeleton } from "@/components/ui/Skeleton";

export default function WalletLoading() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-6 pb-20 sm:pb-6 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Skeleton className="w-9 h-9 rounded-full" />
        <Skeleton className="h-6 w-28 rounded-lg" />
      </div>

      {/* Balance card */}
      <div className="rounded-3xl p-6 space-y-4"
        style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.06)" }}>
        <Skeleton className="h-5 w-28 rounded-md" />
        <Skeleton className="h-10 w-36 rounded-xl" />
        <div className="flex gap-3">
          <Skeleton className="flex-1 h-10 rounded-xl" />
          <Skeleton className="flex-1 h-10 rounded-xl" />
        </div>
      </div>

      {/* Subscription card */}
      <div className="rounded-3xl p-5 space-y-3"
        style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.06)" }}>
        <Skeleton className="h-4 w-20 rounded-md" />
        <Skeleton className="h-6 w-40 rounded-lg" />
        <Skeleton className="h-4 w-52 rounded-md" />
      </div>

      {/* Transaction list */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-32 rounded-md mb-3" />
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3 rounded-2xl"
            style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.05)" }}>
            <Skeleton className="w-7 h-7 rounded-full shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-36 rounded-md" />
              <Skeleton className="h-2.5 w-20 rounded-md" />
            </div>
            <Skeleton className="h-4 w-14 rounded-md shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
