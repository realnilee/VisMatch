import { SiteHeader } from "@/components/shared/SiteHeader";
import { SiteFooter } from "@/components/shared/SiteFooter";
import { DbKeepAlive } from "@/components/shared/DbKeepAlive";

/** Layout for pages accessible by both guests and authenticated users (feed, roulette) */
export default function SharedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col relative" style={{ backgroundColor: "#0A0A14", height: "100dvh", overflow: "hidden" }}>
      {/* Ambient glow */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div style={{
          position: "absolute", top: "30%", left: "50%",
          transform: "translate(-50%, -50%)",
          width: "600px", height: "500px",
          background: "radial-gradient(ellipse, rgba(217,70,239,0.08) 0%, rgba(139,92,246,0.05) 45%, transparent 70%)",
          filter: "blur(40px)",
        }} />
        <div style={{
          position: "absolute", bottom: "10%", right: "-5%",
          width: "300px", height: "300px",
          background: "radial-gradient(ellipse, rgba(139,92,246,0.07) 0%, transparent 65%)",
          filter: "blur(50px)",
        }} />
      </div>

      <SiteHeader />
      <DbKeepAlive />

      <main className="flex-1 min-h-0 relative flex flex-col overflow-hidden">{children}</main>

      <div className="relative z-10 sm:block hidden">
        <SiteFooter />
      </div>
    </div>
  );
}
