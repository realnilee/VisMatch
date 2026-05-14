import Link from "next/link";
import { LogoIcon } from "./LogoIcon";

const LINKS = [
  ["О нас", "/about"],
  ["Правила", "/terms"],
  ["Конфиденциальность", "/privacy"],
  ["Поддержка", "/support"],
  ["Премиум", "/premium"],
] as const;

export function Footer() {
  return (
    <footer
      className="py-10 px-5 sm:px-8 border-t border-white/[0.05]"
      style={{ backgroundColor: "#07070F" }}
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
          {/* Brand */}
          <div className="text-center sm:text-left">
            <div className="flex items-center gap-2.5 justify-center sm:justify-start mb-2.5">
              <LogoIcon size={26} />
              <span className="font-bold text-[15px]">
                <span className="text-white">Vis</span>
                <span className="vm-gradient-text">Match</span>
              </span>
            </div>
            <p className="text-[11px] text-gray-600 max-w-[220px] leading-relaxed">
              Только для совершеннолетних (18+). Регистрируясь, вы подтверждаете свой возраст.
            </p>
          </div>

          {/* Links */}
          <div className="flex flex-wrap justify-center sm:justify-end gap-x-6 gap-y-2">
            {LINKS.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className="text-[12px] text-gray-500 hover:text-gray-300 transition-colors"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-7 pt-6 border-t border-white/[0.04] text-center text-[11px] text-gray-700">
          © {new Date().getFullYear()} VisMatch. Все права защищены.&nbsp;&nbsp;18+
        </div>
      </div>
    </footer>
  );
}
