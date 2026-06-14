import { SiteHeader } from "@/components/shared/SiteHeader";
import { SiteFooter } from "@/components/shared/SiteFooter";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen relative" style={{ backgroundColor: "#0A0A14" }}>
      <SiteHeader />

      {/* Atmospheric glow */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div
          className="absolute"
          style={{
            right: "-10%", top: "0",
            width: "60%", height: "70%",
            background: "radial-gradient(ellipse, rgba(217,70,239,0.15) 0%, rgba(139,92,246,0.1) 40%, transparent 65%)",
            filter: "blur(60px)",
          }}
        />
        <div
          className="absolute"
          style={{
            left: "-10%", bottom: "0",
            width: "50%", height: "60%",
            background: "radial-gradient(ellipse, rgba(139,92,246,0.1) 0%, transparent 55%)",
            filter: "blur(50px)",
          }}
        />
      </div>

      {/* Centered content */}
      <main className="flex-1 flex items-center justify-center px-4 py-12 relative z-10">
        <div className="w-full max-w-[400px]">{children}</div>
      </main>

      <SiteFooter />
    </div>
  );
}
