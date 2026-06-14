import type { Plan } from "@/lib/profile-utils";

type Props = {
  url: string | null;
  name: string;
  size?: number;
  plan?: Plan;
  isOnline?: boolean;
  className?: string;
};

const RING_PAD = 3; // px gap between ring and avatar image

export function Avatar({ url, name, size = 48, plan = "FREE", isOnline, className = "" }: Props) {
  const isVip = plan === "VIP";
  const isPlus = plan === "PLUS";
  const ring = isVip || isPlus;

  const outer = `${size + RING_PAD * 2}px`;
  const initial = name?.[0]?.toUpperCase() ?? "?";

  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: outer, height: outer }}>

      {/* Animated gradient ring */}
      {ring && (
        <div
          className={`absolute inset-0 rounded-full${isVip ? " vm-vip-ring" : " vm-plus-ring"}`}
          style={
            isVip
              ? { background: "linear-gradient(135deg, #f59e0b, #ef4444, #D946EF)" }
              : { background: "linear-gradient(135deg, #D946EF, #8B5CF6)" }
          }
        />
      )}

      {/* Avatar image/initials — inset by RING_PAD to show the ring */}
      <div
        className="absolute rounded-full overflow-hidden flex items-center justify-center"
        style={{
          top: RING_PAD,
          left: RING_PAD,
          width: size,
          height: size,
          background: "linear-gradient(135deg, rgba(217,70,239,0.35), rgba(139,92,246,0.35))",
          border: "2px solid #0A0A14",
        }}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={name} className="w-full h-full object-cover" />
        ) : (
          <span className="font-bold" style={{ color: "#f0abfc", fontSize: size * 0.4 }}>
            {initial}
          </span>
        )}
      </div>

      {/* Online dot */}
      {isOnline && (
        <span
          className="absolute bg-green-400 rounded-full"
          style={{
            width: Math.max(9, size * 0.18),
            height: Math.max(9, size * 0.18),
            bottom: RING_PAD,
            right: RING_PAD,
            border: "2px solid #0A0A14",
          }}
        />
      )}
    </div>
  );
}
