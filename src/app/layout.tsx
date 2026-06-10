import type { Metadata } from "next";
import { Inter, Montserrat } from "next/font/google";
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${inter.variable} ${montserrat.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
