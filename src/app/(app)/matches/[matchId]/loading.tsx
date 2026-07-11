import { ChatMessageSkeleton } from "@/components/ui/Skeleton";
import { Skeleton } from "@/components/ui/Skeleton";

export default function ChatLoading() {
  return (
    <div className="flex flex-col overflow-hidden h-full min-h-0" style={{ background: "#0A0A14" }}>
      {/* Header skeleton */}
      <div
        className="flex items-center gap-3 px-4 shrink-0 border-b"
        style={{
          height: "56px",
          background: "rgba(10,10,20,0.92)",
          borderColor: "rgba(255,255,255,0.06)",
        }}
      >
        <Skeleton className="w-8 h-8 rounded-full shrink-0" />
        <Skeleton className="w-9 h-9 rounded-full shrink-0" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-28 rounded-md" />
          <Skeleton className="h-2.5 w-16 rounded-md" />
        </div>
        <Skeleton className="w-8 h-8 rounded-full" />
        <Skeleton className="w-8 h-8 rounded-full" />
      </div>

      {/* Messages skeleton */}
      <div className="flex-1 overflow-hidden px-4 py-4 space-y-1">
        <ChatMessageSkeleton isOwn={false} />
        <ChatMessageSkeleton isOwn={false} />
        <ChatMessageSkeleton isOwn />
        <ChatMessageSkeleton isOwn={false} />
        <ChatMessageSkeleton isOwn />
        <ChatMessageSkeleton isOwn />
        <ChatMessageSkeleton isOwn={false} />
        <ChatMessageSkeleton isOwn />
      </div>

      {/* Input skeleton */}
      <div
        className="shrink-0 px-4 pt-3 pb-3"
        style={{
          background: "rgba(10,10,20,0.92)",
          borderTop: "1px solid rgba(255,255,255,0.06)",
          paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))",
        }}
      >
        <div className="flex items-center gap-2">
          <Skeleton className="w-9 h-9 rounded-xl shrink-0" />
          <Skeleton className="flex-1 h-10 rounded-2xl" />
          <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
        </div>
      </div>
    </div>
  );
}
