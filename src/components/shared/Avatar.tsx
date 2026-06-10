import type { Plan } from "@/lib/profile-utils";

type Props = {
  url: string | null;
  name: string;
  size?: number;
  plan?: Plan;
  isOnline?: boolean;
  className?: string;
};

// Unified avatar with optional VIP gradient ring + online dot.
// VIP/PLUS users get a glowing gradient frame so status is instantly visible.
export function Avatar({ url, name, size = 48, plan = "FREE", isOnline, className = "" }: Props) {
  const isVip = plan === "VIP";
  const isPlus = plan === "PLUS";
  const ring = isVip || isPlus;

  // Ring adds 3px padding around the avatar
  const ringPad = ring ? 3 : 0;
  const outer = size + ringPad * 2;

  const ringGradient = isVip
    ? "linear-gradient(135deg, #f59e0b, #ef4444, #D946EF)"
    : "linear-gradient(135deg, #D946EF, #8B5CF6)";

  const initial = name?.[0]?.toUpperCase() ?? "?";

  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: outer, height: outer }}>
      {/* VIP/PLUS gradient ring */}
      {ring && (
        <div
          className={`absolute inset-0 rounded-full ${isVip ? "vm-vip-ring" : ""}`}
          style={{ background: ringGradient }}
        />
      )}

      {/* Avatar image / initial */}
      <div
        className="absolute rounded-full overflow-hidden flex items-center justify-center"
        style={{
          top: ringPad, left: ringPad,
          width: size, height: size,
          border: ring ? "2px solid #0A0A14" : "2px solid rgba(217,70,239,0.4)",
          background: "linear-gradient(135deg, rgba(217,70,239,0.35), rgba(139,92,246,0.35))",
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
          className="absolute bg-green-400 rounded-full border-2"
          style={{
            width: Math.max(10, size * 0.22),
            height: Math.max(10, size * 0.22),
            bottom: ringPad, right: ringPad,
            borderColor: "#0A0A14",
          }}
        />
      )}
    </div>
  );
}
