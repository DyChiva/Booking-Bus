"use client";

import { useI18n } from "@/components/LanguageProvider";

interface Props {
  totalSeats: number;
  booked: Set<number>;
  selected: number[];
  onToggle: (seat: number) => void;
  busType?: string;
}

type Layout = "coach" | "vip" | "van";

// Seat index within a row for each letter (A/B left of aisle, C/D right of aisle).
const ROW_INDEX: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };
const AISLE = 2;

export default function SeatMap({ totalSeats, booked, selected, onToggle, busType }: Props) {
  const { t } = useI18n();

  const layout: Layout =
    busType === "Minivan" ? "van" : busType === "VIP 24-Seater" ? "vip" : "coach";
  const isSleeper = busType === "Night Sleeper";

  // Vans carry a fixed driver + front passenger up front; bookable seats sit behind.
  const bookableTotal = layout === "van" ? Math.max(0, totalSeats - 2) : totalSeats;
  const seatsPerRow = layout === "vip" ? 3 : 4;
  const rows = Math.ceil(bookableTotal / seatsPerRow);

  const labels = layout === "vip" ? ["A", "B", "", "C"] : ["A", "B", "", "C", "D"];

  function seatNumber(r: number, label: string): number | null {
    if (!label) return null;
    const n = r * seatsPerRow + ROW_INDEX[label] + 1;
    return n <= bookableTotal ? n : null;
  }

  // Sleeper bunks are long reclining berths; everything else is a standard seat cell.
  const seatCls = isSleeper
    ? "flex h-20 w-10 items-center justify-center rounded-xl text-xs font-bold transition-all"
    : "flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold transition-all sm:h-10 sm:w-10";

  const gridCls = isSleeper
    ? "grid grid-cols-[repeat(2,40px)_20px_repeat(2,40px)] gap-y-2 rounded-xl border border-line bg-mist/50 p-4 sm:grid-cols-[repeat(2,40px)_24px_repeat(2,40px)]"
    : layout === "van"
      ? "grid grid-cols-[repeat(2,44px)_14px_repeat(2,44px)] gap-x-2 gap-y-2 rounded-xl border border-line bg-mist/50 p-4 sm:grid-cols-[repeat(2,48px)_16px_repeat(2,48px)]"
      : "grid grid-cols-[repeat(2,44px)_20px_repeat(2,44px)] gap-y-2 rounded-xl border border-line bg-mist/50 p-4 sm:grid-cols-[repeat(2,48px)_22px_repeat(2,48px)]";

  return (
    <div className="rb-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-ink">{t("seats.selectUpTo", { max: 6 })}</span>
        {layout === "van" && (
          <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-ink-soft">
            {busType}
          </span>
        )}
      </div>

      <div className="mt-4 flex justify-center overflow-x-auto">
        <div className="w-fit">
          <div className="relative">
            <div className={`grid ${gridCls}`}>
              <div className="col-span-5 flex items-center justify-start gap-2 rounded-xl bg-mist px-3 py-2 text-brand">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v4l3 2" />
                </svg>
                <span className="text-xs font-semibold">{t("seats.driver")}</span>
              </div>

              {labels.map((label, col) => (
                <div key={col} className="text-center text-[10px] font-bold text-ink-soft">
                  {label}
                </div>
              ))}

              {Array.from({ length: rows }).map((_, r) =>
                labels.map((label, col) => {
                  if (col === AISLE) return <div key={`a-${r}`} />;
                  const seat = seatNumber(r, label);
                  if (seat === null) return <div key={`e-${r}-${col}`} />;
                  const isBooked = booked.has(seat);
                  const isSelected = selected.includes(seat);
                  return (
                    <div key={`s-${seat}`} className="flex justify-center">
                      <button
                        type="button"
                        disabled={isBooked}
                        onClick={() => onToggle(seat)}
                        aria-label={`Seat ${seat}`}
                        className={`${seatCls} ${
                          isSelected
                            ? "bg-brand text-white shadow-md"
                            : isBooked
                              ? "cursor-not-allowed bg-line text-ink-soft/50"
                              : "border border-brand/40 bg-white text-brand hover:-translate-y-px hover:bg-mist"
                        }`}
                      >
                        {seat}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Sliding side door hint for vans */}
            {layout === "van" && (
              <div className="pointer-events-none absolute -right-1 top-1/2 -translate-y-1/2 sm:-right-1">
                <div className="h-10 w-1.5 rounded-full bg-line dark:bg-line" />
              </div>
            )}
          </div>

          {layout === "van" && (
            <p className="mt-2 text-center text-[10px] font-medium uppercase tracking-widest text-ink-soft">
              {t("seats.slidingDoor")}
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-line pt-4 text-xs text-ink-soft">
        <span className="flex items-center gap-1.5">
          <i className="h-3.5 w-3.5 rounded border border-brand/40 bg-white" /> {t("seats.available")}
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-3.5 w-3.5 rounded bg-brand" /> {t("seats.selected")}
        </span>
        <span className="flex items-center gap-1.5">
          <i className="h-3.5 w-3.5 rounded bg-line" /> {t("seats.booked")}
        </span>
      </div>
    </div>
  );
}