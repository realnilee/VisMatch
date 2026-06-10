import { Crown, Flame } from "lucide-react";
import type { Plan } from "@/lib/profile-utils";

type Props = { plan: Plan; size?: "sm" | "md" };

// Visible status badge. FREE/LITE render nothing inline (no badge).
// PLUS = subtle gradient chip, VIP = animated glowing chip.
export function PlanBadge({ plan, size = "sm" }: Props) {
  if (plan === "FREE" || plan === "LITE") return null;

  const px = size === "sm" ? "px-1.5 py-0.5" : "px-2.5 py-1";
  const text = size === "sm" ? "text-[9px]" : "text-[11px]";
  const icon = size === "sm" ? 9 : 12;

  if (plan === "VIP") {
    return (
      <span
        className={`vm-vip-badge inline-flex items-center gap-1 rounded-full font-bold text-white ${px} ${text}`}
        style={{ background: "linear-gradient(135deg,#f59e0b,#ef4444)" }}
      >
        <Flame size={icon} fill="currentColor" />
        VIP
      </span>
    );
  }

  // PLUS
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-bold text-white ${px} ${text}`}
      style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
    >
      <Crown size={icon} />
      Plus
    </span>
  );
}
