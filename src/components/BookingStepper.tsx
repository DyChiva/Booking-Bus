"use client";

import type { ReactNode } from "react";
import { BusIcon, CheckIcon, SeatIcon, UserIcon } from "@/components/icons";
import { useI18n } from "@/components/LanguageProvider";

export type BookingStep = "search" | "seats" | "details" | "confirmed";

const STEPS: { key: BookingStep; labelKey: string }[] = [
  { key: "search", labelKey: "steps.search" },
  { key: "seats", labelKey: "steps.seats" },
  { key: "details", labelKey: "steps.details" },
  { key: "confirmed", labelKey: "steps.confirmed" },
];

const STEP_ICONS: Record<BookingStep, (props: { className?: string }) => ReactNode> = {
  search: (p) => <BusIcon {...p} />,
  seats: (p) => <SeatIcon {...p} />,
  details: (p) => <UserIcon {...p} />,
  confirmed: (p) => <CheckIcon {...p} />,
};

export default function BookingStepper({ step }: { step: BookingStep }) {
  const { t } = useI18n();
  const currentIdx = STEPS.findIndex((s) => s.key === step);
  const active = STEPS[currentIdx];

  return (
    <div className="mx-auto w-full max-w-3xl">
      <ol className="hidden items-center sm:flex">
        {STEPS.map((s, i) => {
          const done = i < currentIdx;
          const activeStep = i === currentIdx;
          const Icon = STEP_ICONS[s.key];
          return (
            <li key={s.key} className={`flex items-center ${i < STEPS.length - 1 ? "flex-1" : ""}`}>
              {i > 0 && (
                <span
                  className={`mx-2 h-0.5 flex-1 rounded-full transition-colors ${
                    done ? "bg-emerald-400" : "bg-line"
                  }`}
                />
              )}
              <div className="flex flex-col items-center">
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full border-2 transition-all ${
                    done
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : activeStep
                        ? "border-brand bg-brand text-white shadow-md"
                        : "border-line bg-white text-ink-soft"
                  }`}
                >
                  {done ? <CheckIcon className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                </span>
                <span
                  className={`mt-2 whitespace-nowrap text-sm font-semibold ${
                    activeStep ? "text-ink" : done ? "text-emerald-700" : "text-ink-soft"
                  }`}
                >
                  {t(s.labelKey)}
                </span>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="flex items-center justify-center gap-3 sm:hidden">
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-brand bg-brand text-white`}
        >
          {STEP_ICONS[active.key]({ className: "h-4 w-4" })}
        </span>
        <span className="text-sm font-bold text-ink">{t(active.labelKey)}</span>
        <span className="text-xs text-ink-soft">
          {currentIdx + 1} / {STEPS.length}
        </span>
      </div>
    </div>
  );
}