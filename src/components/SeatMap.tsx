"use client";

import { useI18n } from "@/components/LanguageProvider";

interface Props {
  totalSeats: number;
  booked: Set<number>;
  selected: number[];
  onToggle: (seat: number) => void;
}

export default function SeatMap({ totalSeats, booked, selected, onToggle }: Props) {
  const { t } = useI18n();
  const rows = Math.ceil(totalSeats / 4);

  return (
    <div className="rb-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-ink">{t("seats.selectUpTo", { max: 6 })}</span>
      </div>

      <div className="mt-4 flex justify-center overflow-x-auto">
        <div className="w-fit">
          <div className="mb-3 flex items-center justify-center gap-2">
            <span className="flex h-12 w-16 items-center justify-center rounded-b-lg bg-mist text-brand">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v4l3 2" />
              </svg>
            </span>
            <span className="text-xs font-medium text-ink-soft">{t("seats.driver")}</span>
          </div>
          <p className="mb-2 text-center text-[10px] font-bold uppercase tracking-widest text-ink-soft">
            {t("seats.frontOfBus")}
          </p>
          <div className="grid grid-cols-[repeat(2,44px)_20px_repeat(2,44px)] gap-y-2 rounded-xl border border-line bg-mist/50 p-4 sm:grid-cols-[repeat(2,48px)_22px_repeat(2,48px)]">
            <div className="text-center text-[10px] font-bold text-ink-soft">A</div>
            <div className="text-center text-[10px] font-bold text-ink-soft">B</div>
            <div />
            <div className="text-center text-[10px] font-bold text-ink-soft">C</div>
            <div className="text-center text-[10px] font-bold text-ink-soft">D</div>

            {Array.from({ length: rows }).map((_, r) => {
              const seatForCol = (col: number) => {
                const seat = r * 4 + col + 1;
                return seat <= totalSeats ? seat : null;
              };
              return [0, 1, 2, 3].map((col) => {
                if (col === 2) {
                  return <div key="aisle" />;
                }
                const seat = seatForCol(col);
                if (seat === null) return <div key={col} />;
                const isBooked = booked.has(seat);
                const isSelected = selected.includes(seat);
                return (
                  <div key={col} className="flex justify-center">
                    <button
                      type="button"
                      disabled={isBooked}
                      onClick={() => onToggle(seat)}
                      aria-label={`Seat ${seat}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold transition-all sm:h-10 sm:w-10 ${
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
              });
            })}
          </div>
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