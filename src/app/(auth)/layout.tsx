import Link from "next/link";
import { LogoIcon } from "@/components/landing/LogoIcon";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden"
      style={{ backgroundColor: "#0A0A14" }}
    >
      {/* Atmospheric glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute"
          style={{
            right: "-10%",
            top: "0",
            width: "60%",
            height: "70%",
            background:
              "radial-gradient(ellipse, rgba(217,70,239,0.15) 0%, rgba(139,92,246,0.1) 40%, transparent 65%)",
            filter: "blur(60px)",
          }}
        />
        <div
          className="absolute"
          style={{
            left: "-10%",
            bottom: "0",
            width: "50%",
            height: "60%",
            background: "radial-gradient(ellipse, rgba(139,92,246,0.1) 0%, transparent 55%)",
            filter: "blur(50px)",
          }}
        />
      </div>

      {/* Logo */}
      <Link href="/" className="flex items-center gap-2.5 mb-8 relative z-10">
        <LogoIcon size={36} />
        <span className="text-xl font-bold tracking-tight">
          <span className="text-white">Vis</span>
          <span className="vm-gradient-text">Match</span>
        </span>
      </Link>

      {/* Content card */}
      <div className="w-full max-w-[400px] relative z-10">{children}</div>
    </div>
  );
}
