"use client";

import type { CSSProperties } from "react";

function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(" ");
}

export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <div
      className={cn("relative overflow-hidden rounded-lg", className)}
      style={{ background: "rgba(255,255,255,0.05)", ...style }}
    >
      <div
        className="absolute inset-0 -translate-x-full animate-[shimmer_1.6s_infinite]"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.06) 50%, transparent 100%)",
        }}
      />
    </div>
  );
}

export function FeedCardSkeleton() {
  return (
    <div
      className="absolute inset-0 rounded-3xl overflow-hidden"
      style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.06)" }}
    >
      <Skeleton className="absolute inset-0 rounded-none" />
      {/* Bottom info skeleton */}
      <div className="absolute bottom-0 left-0 right-0 p-5 space-y-3">
        <Skeleton className="h-7 w-48 rounded-xl" />
        <Skeleton className="h-4 w-32 rounded-lg" />
        <div className="flex gap-2">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <div className="flex gap-3 justify-center pt-1">
          <Skeleton className="w-14 h-14 rounded-full" />
          <Skeleton className="w-12 h-12 rounded-full self-center" />
          <Skeleton className="w-14 h-14 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function MatchCardSkeleton() {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Skeleton className="w-12 h-12 rounded-full shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-32 rounded-md" />
        <Skeleton className="h-3 w-48 rounded-md" />
      </div>
      <Skeleton className="h-3 w-10 rounded-md shrink-0" />
    </div>
  );
}

export function ChatMessageSkeleton({ isOwn = false }: { isOwn?: boolean }) {
  return (
    <div className={`flex items-end gap-2 ${isOwn ? "justify-end" : "justify-start"} mt-3`}>
      {!isOwn && <Skeleton className="w-6 h-6 rounded-full shrink-0" />}
      <Skeleton
        className={`h-9 ${isOwn ? "w-40" : "w-52"}`}
        style={{ borderRadius: isOwn ? "16px 4px 16px 16px" : "4px 16px 16px 16px" }}
      />
    </div>
  );
}

export function ProfileSectionSkeleton() {
  return (
    <div
      className="rounded-2xl p-5 space-y-3"
      style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.06)" }}
    >
      <Skeleton className="h-4 w-24 rounded-md" />
      <Skeleton className="h-3 w-full rounded-md" />
      <Skeleton className="h-3 w-4/5 rounded-md" />
    </div>
  );
}

export function NotificationSkeleton() {
  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <Skeleton className="w-8 h-8 rounded-full shrink-0" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-3 w-36 rounded-md" />
        <Skeleton className="h-3 w-52 rounded-md" />
        <Skeleton className="h-2.5 w-16 rounded-md" />
      </div>
    </div>
  );
}

export function PublicProfileSkeleton() {
  return (
    <div className="max-w-2xl mx-auto px-4 space-y-4 py-6">
      <Skeleton className="w-full h-72 rounded-3xl" />
      <div className="space-y-2 px-1">
        <Skeleton className="h-7 w-48 rounded-xl" />
        <Skeleton className="h-4 w-32 rounded-lg" />
      </div>
      <ProfileSectionSkeleton />
      <ProfileSectionSkeleton />
    </div>
  );
}

export function PremiumCardSkeleton() {
  return (
    <div
      className="rounded-3xl p-6 space-y-4"
      style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.06)" }}
    >
      <div className="flex items-center gap-3">
        <Skeleton className="w-9 h-9 rounded-xl" />
        <Skeleton className="h-5 w-20 rounded-md" />
      </div>
      <Skeleton className="h-9 w-24 rounded-xl" />
      <div className="space-y-2.5">
        {[60, 70, 75, 65].map((w, i) => (
          <div key={i} className="flex items-center gap-2">
            <Skeleton className="w-3.5 h-3.5 rounded-full shrink-0" />
            <Skeleton className="h-3 rounded-md" style={{ width: `${w}%` }} />
          </div>
        ))}
      </div>
      <Skeleton className="h-10 w-full rounded-xl" />
    </div>
  );
}

export function AdminRowSkeleton() {
  return (
    <div className="flex items-center gap-4 px-5 py-3">
      <Skeleton className="w-8 h-8 rounded-xl shrink-0" />
      <Skeleton className="flex-1 h-4 rounded-md" />
      <Skeleton className="w-16 h-4 rounded-md shrink-0" />
      <Skeleton className="w-12 h-4 rounded-md shrink-0" />
    </div>
  );
}
