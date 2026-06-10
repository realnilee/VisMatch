import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LogoLink } from "@/components/shared/LogoLink";
import { AppNavLinks } from "@/components/app/AppNav";
import { AppFooter } from "@/components/shared/AppFooter";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="flex flex-col relative" style={{ backgroundColor: "#0A0A14", height: "100dvh" }}>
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

      {/* Header — same h-16 as public Navbar, same max-w-7xl, same px */}
      <header className="vm-glass sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between h-16">
          {/* LogoLink: server component, resolves href based on session */}
          <LogoLink size={28} textSize="text-[17px]" />

          {/* Client nav links with active state */}
          <AppNavLinks />

          <Link
            href="/premium"
            className="vm-gradient-btn text-white text-[13px] font-semibold px-5 py-2 rounded-full shrink-0"
          >
            Премиум
          </Link>
        </div>
      </header>

      {/* Main — flex-1 so children can use h-full for full-height layouts (chat).
          overflow:hidden prevents document scroll when child controls its own scroll. */}
      <main className="flex-1 min-h-0 relative z-10 flex flex-col overflow-hidden">{children}</main>

      {/* Compact footer — matches public footer brand language */}
      <div className="relative z-10 sm:block hidden">
        <AppFooter />
      </div>
    </div>
  );
}
