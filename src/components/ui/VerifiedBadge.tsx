import { BadgeCheck } from "lucide-react";

interface Props {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZES = {
  sm: { icon: 12, text: "text-[10px]", gap: "gap-0.5", px: "px-1.5 py-0.5" },
  md: { icon: 14, text: "text-xs", gap: "gap-1", px: "px-2 py-1" },
  lg: { icon: 16, text: "text-sm", gap: "gap-1.5", px: "px-2.5 py-1" },
};

export function VerifiedBadge({ size = "md", className = "" }: Props) {
  const s = SIZES[size];
  return (
    <span
      className={`inline-flex items-center ${s.gap} ${s.px} rounded-full font-semibold ${s.text} ${className}`}
      style={{
        background: "linear-gradient(135deg, rgba(34,197,94,0.18), rgba(16,185,129,0.12))",
        border: "1px solid rgba(34,197,94,0.35)",
        color: "#4ade80",
      }}
    >
      <BadgeCheck size={s.icon} className="shrink-0" />
      Verified
    </span>
  );
}
