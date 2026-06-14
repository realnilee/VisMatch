import { HeroChips, HeroText } from "./HeroClient";

export function Hero() {
  return (
    <section
      className="relative min-h-screen flex flex-col overflow-hidden"
      style={{ backgroundColor: "#0A0A14" }}
    >
      {/* Atmospheric background */}
      <div className="absolute inset-0 pointer-events-none select-none">
        <div className="absolute" style={{ right: "-8%", top: "5%", width: "68%", height: "85%", background: "radial-gradient(ellipse, rgba(217,70,239,0.20) 0%, rgba(139,92,246,0.14) 38%, transparent 65%)", filter: "blur(55px)" }} />
        <div className="absolute" style={{ right: "8%", bottom: "-8%", width: "48%", height: "55%", background: "radial-gradient(ellipse, rgba(139,92,246,0.15) 0%, rgba(244,114,182,0.08) 40%, transparent 60%)", filter: "blur(65px)" }} />
        <div className="absolute" style={{ left: "15%", top: "-5%", width: "32%", height: "40%", background: "radial-gradient(ellipse, rgba(139,92,246,0.08) 0%, transparent 60%)", filter: "blur(45px)" }} />
        <div className="absolute inset-0 opacity-[0.022]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)", backgroundSize: "72px 72px" }} />
        <div className="absolute bottom-0 left-0 right-0 h-40" style={{ background: "linear-gradient(to bottom, transparent, #0A0A14)" }} />
      </div>

      {/* Feature chips */}
      <div className="relative z-10 pt-10 pb-4">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <HeroChips />
        </div>
      </div>

      {/* Main content — two columns */}
      <div className="relative z-10 flex-1 flex items-center">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 w-full">
          <div className="grid grid-cols-2 gap-8 items-center">

            {/* Left: text */}
            <HeroText />

            {/* Right: couple photo */}
            <div className="relative flex justify-center">
              <div className="absolute inset-0 -z-10" style={{ background: "radial-gradient(ellipse at 50% 60%, rgba(217,70,239,0.35) 0%, rgba(139,92,246,0.15) 45%, transparent 70%)", filter: "blur(40px)", transform: "scale(1.3)" }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/hero-couple.jpg"
                alt=""
                className="w-full h-auto select-none pointer-events-none rounded-2xl"
                style={{
                  maskImage: "linear-gradient(to left, black 60%, transparent 100%)",
                  WebkitMaskImage: "linear-gradient(to left, black 60%, transparent 100%)",
                }}
              />
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
