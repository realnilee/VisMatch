import { Hero } from "@/components/landing/Hero";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { PremiumCta } from "@/components/landing/PremiumCta";

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeaturesSection />
      <HowItWorks />
      <PremiumCta />
    </>
  );
}
