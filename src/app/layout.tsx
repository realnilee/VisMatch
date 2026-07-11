import type { Metadata } from "next";
import { Inter, Montserrat } from "next/font/google";
import Script from "next/script";
import { auth } from "@/auth";
import { PostHogProvider } from "@/components/shared/PostHogProvider";
import { AuthSessionProvider } from "@/components/shared/AuthSessionProvider";
import { CookieBanner } from "@/components/shared/CookieBanner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin", "cyrillic"],
  variable: "--font-montserrat",
  weight: ["500", "600", "700", "800", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "VisMatch — Больше чем знакомства",
  description:
    "VisMatch — сайт знакомств нового поколения. Ищи людей по внешности, свайпай в ленте и общайся в чат-рулетке. 18+",
  keywords: ["знакомства", "чат рулетка", "сайт знакомств", "18+"],
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  // On Android Chrome: keyboard shrinks the visual viewport so the input stays visible.
  // On iOS Safari this is ignored but iOS handles it well with safe-area-inset-bottom.
  interactiveWidget: "resizes-content",
};

const YM_ID = process.env.NEXT_PUBLIC_YM_ID;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const userId = session?.user?.id ?? null;

  return (
    <html lang="ru" className={`${inter.variable} ${montserrat.variable}`}>
      <body className="antialiased">
        {YM_ID && (
          <Script id="ym-init" strategy="afterInteractive">{`
            (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
            m[i].l=1*new Date();
            for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}
            k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
            (window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");
            ym(${YM_ID}, "init", { clickmap:true, trackLinks:true, accurateTrackBounce:true });
            window.__YM_ID__ = ${YM_ID};
          `}</Script>
        )}
        <PostHogProvider userId={userId} />
        <AuthSessionProvider>
          {children}
          <CookieBanner />
        </AuthSessionProvider>
      </body>
    </html>
  );
}
