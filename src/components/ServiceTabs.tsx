"use client";

import { BusIcon, HotelIcon, FlightIcon } from "@/components/icons";
import { useI18n } from "@/components/LanguageProvider";

const TABS = [
  { key: "bus", icon: BusIcon },
  { key: "hotel", icon: HotelIcon },
  { key: "flight", icon: FlightIcon },
] as const;

export default function ServiceTabs() {
  const { t } = useI18n();

  return (
    <div className="flex justify-center">
      <div className="flex items-center gap-1 rounded-full border border-white/40 bg-white/95 p-1.5
       sm:gap-2 sm:p-2">
        {TABS.map(({ key, icon: Icon }, i) => {
          const active = i === 0;
          return (
            <button
              key={key}
              type="button"
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors sm:px-6 sm:py-2.5 sm:text-base ${
                active
                  ? "bg-brand text-white shadow-md"
                  : "text-ink-soft hover:bg-mist hover:text-ink"
              }`}
            >
              <Icon className="h-6 w-6 sm:h-7 sm:w-7" />
              {t(`serviceTabs.${key}`)}
            </button>
          );
        })}
      </div>
    </div>
  );
}