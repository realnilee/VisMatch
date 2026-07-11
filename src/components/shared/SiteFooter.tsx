import Link from "next/link";

const LINKS = [
  ["О нас",                      "/about"     ],
  ["Поддержка",                  "/support"   ],
  ["Правила сообщества",         "/community" ],
  ["Премиум",                    "/premium"   ],
] as const;

const LEGAL_LINKS = [
  ["Соглашение",                 "/terms"   ],
  ["Конфиденциальность",         "/privacy" ],
  ["Оферта",                     "/offer"   ],
  ["Возврат",                    "/refund"  ],
  ["Реквизиты",                  "/legal"   ],
] as const;

export function SiteFooter() {
  return (
    <footer
      className="border-t border-white/[0.04] py-5 px-5 sm:px-8"
      style={{ backgroundColor: "#07070F" }}
    >
      <div className="max-w-7xl mx-auto space-y-3">
        {/* Main links row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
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

        {/* Legal links row */}
        <div className="flex items-center gap-4 flex-wrap justify-center sm:justify-end"
          style={{ borderTop: "1px solid rgba(255,255,255,0.03)", paddingTop: "10px" }}>
          {LEGAL_LINKS.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="text-[10px] text-gray-700 hover:text-gray-500 transition-colors"
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
