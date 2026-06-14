import Link from "next/link";

const LINKS = [
  ["О нас",              "/about"],
  ["Правила",            "/terms"],
  ["Конфиденциальность", "/privacy"],
  ["Поддержка",          "/support"],
  ["Премиум",            "/premium"],
] as const;

/** Single footer used on every page */
export function SiteFooter() {
  return (
    <footer
      className="border-t border-white/[0.04] py-4 px-5 sm:px-8"
      style={{ backgroundColor: "#07070F" }}
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
        <p className="text-[11px] text-gray-700">
          © {new Date().getFullYear()} VisMatch · 18+
        </p>
        <div className="flex items-center gap-5 flex-wrap justify-center">
          {LINKS.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="text-[11px] text-gray-600 hover:text-gray-400 transition-colors"
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
