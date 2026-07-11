"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { MapPin, Loader2 } from "lucide-react";

interface NominatimResult {
  place_id: number;
  display_name: string;
  address: {
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state?: string;
    country?: string;
    country_code?: string;
  };
}

interface Props {
  value: string;
  onChange: (city: string) => void;
  countryCode?: string;
  placeholder?: string;
  label?: string;
}

function cityName(result: NominatimResult): string {
  const a = result.address;
  return a.city ?? a.town ?? a.village ?? a.county ?? "";
}

const INPUT_STYLE = {
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.08)",
};

export function CityAutocomplete({ value, onChange, countryCode, placeholder = "Москва", label = "Город" }: Props) {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [committed, setCommitted] = useState(!!value); // true when a city was selected from list
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Keep query in sync if parent resets value
  useEffect(() => {
    setQuery(value);
    setCommitted(!!value);
  }, [value]);

  const search = useCallback(
    async (q: string) => {
      if (q.length < 2) {
        setResults([]);
        setOpen(false);
        return;
      }
      setLoading(true);
      try {
        const countryParam = countryCode && countryCode !== "OTHER" ? `&countrycodes=${countryCode.toLowerCase()}` : "";
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&featuretype=city&format=json&addressdetails=1&limit=7${countryParam}`;
        const res = await fetch(url, { headers: { "Accept-Language": "ru" } });
        const data: NominatimResult[] = await res.json();
        // Filter to only results that have a recognisable city/town name
        const filtered = data.filter((r) => cityName(r));
        setResults(filtered);
        setOpen(filtered.length > 0);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [countryCode]
  );

  function handleInput(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    setQuery(q);
    setCommitted(false);
    onChange(""); // clear committed value until user picks from list

    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => search(q), 350);
  }

  function select(result: NominatimResult) {
    const name = cityName(result);
    setQuery(name);
    onChange(name);
    setCommitted(true);
    setResults([]);
    setOpen(false);
  }

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const borderColor = committed
    ? "rgba(217,70,239,0.45)"
    : query && !committed
    ? "rgba(239,68,68,0.4)"
    : "rgba(255,255,255,0.08)";

  return (
    <div ref={containerRef} className="relative">
      <label className="block text-xs text-gray-400 mb-1.5">{label}</label>
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={handleInput}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full rounded-xl px-4 py-3 pr-10 text-sm text-white placeholder:text-gray-600 outline-none transition-colors"
          style={{ ...INPUT_STYLE, border: `1px solid ${borderColor}` }}
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">
          {loading ? <Loader2 size={14} className="animate-spin" /> : <MapPin size={14} />}
        </div>
      </div>

      {query && !committed && !loading && (
        <p className="text-[11px] text-red-400/80 mt-1 pl-1">Выбери город из списка</p>
      )}

      {open && results.length > 0 && (
        <ul
          className="absolute z-50 left-0 right-0 mt-1 rounded-xl overflow-hidden shadow-xl"
          style={{ background: "#141420", border: "1px solid rgba(255,255,255,0.08)", maxHeight: 240, overflowY: "auto" }}
        >
          {results.map((r) => {
            const name = cityName(r);
            const sub = [r.address.state, r.address.country].filter(Boolean).join(", ");
            return (
              <li key={r.place_id}>
                <button
                  type="button"
                  className="w-full text-left px-4 py-2.5 flex items-start gap-2.5 hover:bg-white/[0.05] transition-colors"
                  onMouseDown={(e) => { e.preventDefault(); select(r); }}
                >
                  <MapPin size={13} className="text-fuchsia-400 shrink-0 mt-0.5" />
                  <span>
                    <span className="text-sm text-white">{name}</span>
                    {sub && <span className="text-xs text-gray-500 ml-1.5">{sub}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
