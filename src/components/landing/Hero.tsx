import { HeroChips, HeroText } from "./HeroClient";

export function Hero() {
  return (
    <section
      className="relative min-h-screen flex flex-col overflow-hidden"
      style={{ backgroundColor: "#0A0A14" }}
    >
      {/* ── Layer 0: atmospheric glows ── */}
      <div className="absolute inset-0 pointer-events-none select-none">
        <div className="absolute" style={{ right: "-4%", top: "0%", width: "72%", height: "90%", background: "radial-gradient(ellipse, rgba(217,70,239,0.18) 0%, rgba(139,92,246,0.12) 38%, transparent 65%)", filter: "blur(55px)" }} />
        <div className="absolute" style={{ right: "6%", bottom: "-8%", width: "52%", height: "55%", background: "radial-gradient(ellipse, rgba(139,92,246,0.14) 0%, rgba(244,114,182,0.07) 40%, transparent 60%)", filter: "blur(65px)" }} />
        <div className="absolute" style={{ left: "15%", top: "-5%", width: "32%", height: "40%", background: "radial-gradient(ellipse, rgba(139,92,246,0.07) 0%, transparent 60%)", filter: "blur(45px)" }} />
      </div>

      {/* ── Layer 1: hero image — absolute background, 150 % of old column size ── */}
      {/*
          Old image: right column = 1.1/(1+1.1) ≈ 52 % of 88vw ≈ 46vw wide.
          150 % → ~69vw. We give it 72vw width and position it flush to the right
          edge so it "bleeds" off-screen naturally.
      */}
      <div
        className="absolute inset-y-0 right-0 pointer-events-none select-none hidden sm:block"
        style={{ width: "72vw", zIndex: 1 }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero-couple.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-top"
          style={{
            maskImage: [
              "linear-gradient(to bottom, transparent 0%, black 8%, black 88%, transparent 100%)",
              "linear-gradient(to right, transparent 0%, black 18%, black 90%, transparent 100%)",
            ].join(", "),
            WebkitMaskImage: [
              "linear-gradient(to bottom, transparent 0%, black 8%, black 88%, transparent 100%)",
              "linear-gradient(to right, transparent 0%, black 18%, black 90%, transparent 100%)",
            ].join(", "),
            maskComposite: "intersect",
            WebkitMaskComposite: "destination-in",
          }}
        />
        {/* Glow behind the image */}
        <div
          className="absolute inset-0"
          style={{
            background: "radial-gradient(ellipse at 55% 45%, rgba(217,70,239,0.18) 0%, rgba(139,92,246,0.10) 40%, transparent 68%)",
            filter: "blur(40px)",
          }}
        />
      </div>

      {/* ── Layer 2: left-to-right fade — makes text area readable ── */}
      <div
        className="absolute inset-0 pointer-events-none hidden sm:block"
        style={{
          zIndex: 2,
          background: "linear-gradient(to right, #0A0A14 28%, rgba(10,10,20,0.82) 46%, rgba(10,10,20,0.35) 65%, transparent 100%)",
        }}
      />

      {/* ── Layer 3: bottom fade ── */}
      <div
        className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none"
        style={{ zIndex: 3, background: "linear-gradient(to bottom, transparent, #0A0A14)" }}
      />

      {/* ── Layer 4: text content — independent of image ── */}
      <div className="relative flex-1 flex items-start sm:items-center" style={{ zIndex: 4 }}>
        <div className="w-[min(88vw,2100px)] mx-auto px-4 sm:px-6 pt-8 pb-10 sm:py-8">
          {/* On mobile: full width. On desktop: left half only — image sits behind on the right */}
          <div className="sm:max-w-[52%]">
            <HeroChips />
            <HeroText />
          </div>
        </div>
      </div>
    </section>
  );
}
