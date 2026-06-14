"use client";

type Point = { label: string; value: number };

export function AdminActivityChart({ data }: { data: Point[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="flex items-end gap-3 h-36">
      {data.map(({ label, value }) => {
        const pct = (value / max) * 100;
        return (
          <div key={label} className="flex-1 flex flex-col items-center gap-1.5">
            <span className="text-[10px] text-gray-500">{value}</span>
            <div className="w-full relative rounded-t-lg overflow-hidden" style={{ height: "96px", background: "rgba(255,255,255,0.04)" }}>
              <div
                className="absolute bottom-0 left-0 right-0 rounded-t-lg transition-all duration-500"
                style={{
                  height: `${pct}%`,
                  background: "linear-gradient(to top, #8B5CF6, #D946EF)",
                  minHeight: value > 0 ? "4px" : "0",
                }}
              />
            </div>
            <span className="text-[10px] text-gray-600 text-center">{label}</span>
          </div>
        );
      })}
    </div>
  );
}
