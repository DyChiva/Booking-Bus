"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { useI18n } from "@/components/LanguageProvider";

interface DatePickerProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  min?: string;
  endValue?: string;
}

const localeFor = (lang: string) => (lang === "km" ? "km-KH" : lang === "zh" ? "zh-CN" : "en-US");
const pad = (n: number) => String(n).padStart(2, "0");
const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const noopDate = "0000-00-00";

const WEEKDAYS_SHORT: Record<string, string[]> = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  km: ["អាទិត្យ", "ចន្ទ", "អង្គារ", "ពុធ", "ព្រហស្បតិ៍", "សុក្រ", "សៅរ៍"],
  zh: ["周日", "周一", "周二", "周三", "周四", "周五", "周六"],
};
const MONTHS_SHORT: Record<string, string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  km: ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"],
  zh: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
};

function formatDisplay(d: Date, lang: string): string {
  const week = WEEKDAYS_SHORT[lang] ?? WEEKDAYS_SHORT.en;
  const month = MONTHS_SHORT[lang] ?? MONTHS_SHORT.en;
  const w = week[d.getDay()];
  const m = month[d.getMonth()];
  const day = d.getDate();
  return lang === "km" ? `${w} ${day} ${m}` : `${w}, ${m} ${day}`;
}

export default function DatePicker({ value, onChange, placeholder = "", min, endValue }: DatePickerProps) {
  const { lang } = useI18n();
  const locale = localeFor(lang);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const sel = value || noopDate;
  const selDate = sel !== noopDate ? new Date(parseInt(sel.slice(0, 4)), parseInt(sel.slice(5, 7)) - 1, parseInt(sel.slice(8, 10))) : null;

  const [view, setView] = useState(() => selDate ?? new Date());
  const viewDate = selDate && open ? selDate : view;

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const todayISO = toISO(new Date());
  const firstOfMonth = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
  const startDay = firstOfMonth.getDay();
  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: startDay }, (_, i) => i);

  function monthLabel(y: number, m: number) {
    const label = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(new Date(y, m, 1));
    return label.charAt(0).toUpperCase() + label.slice(1);
  }

  const monthName = monthLabel(viewDate.getFullYear(), viewDate.getMonth());
  const weekdayNames = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(locale, { weekday: "narrow" }).format(new Date(2024, 0, 1 + i))
  );

  function prevMonth() {
    setView(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  }
  function nextMonth() {
    setView(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  }

  function canPrev() {
    return !min || viewDate.getFullYear() > parseInt(min.slice(0, 4)) || (viewDate.getFullYear() === parseInt(min.slice(0, 4)) && viewDate.getMonth() > parseInt(min.slice(5, 7)) - 1);
  }

  function select(day: number) {
    const picked = toISO(new Date(viewDate.getFullYear(), viewDate.getMonth(), day));
    if (min && picked < min) return;
    onChange(picked);
    setOpen(false);
  }

  function isDisabled(day: number) {
    if (!min) return false;
    const iso = toISO(new Date(viewDate.getFullYear(), viewDate.getMonth(), day));
    return iso < min;
  }

  function isToday(day: number) {
    return toISO(new Date(viewDate.getFullYear(), viewDate.getMonth(), day)) === todayISO;
  }

  function isSelected(day: number) {
    return sel !== noopDate && toISO(new Date(viewDate.getFullYear(), viewDate.getMonth(), day)) === value;
  }

  function inRange(day: number) {
    if (!endValue || !value || endValue <= value) return false;
    const iso = toISO(new Date(viewDate.getFullYear(), viewDate.getMonth(), day));
    return iso > value && iso < endValue;
  }

  function isRangeEnd(day: number) {
    const iso = toISO(new Date(viewDate.getFullYear(), viewDate.getMonth(), day));
    return Boolean(endValue && iso === endValue);
  }

  const display = selDate ? formatDisplay(selDate, lang) : "";

  const calendarBody = (
    <div className="p-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={prevMonth}
          disabled={!canPrev()}
          aria-label="Previous month"
          className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition-colors enabled:hover:bg-mist enabled:hover:text-ink disabled:opacity-30"
        >
          <ChevronLeftIcon className="h-4 w-4" />
        </button>
        <p className="text-sm font-bold text-ink">{monthName}</p>
        <button
          type="button"
          onClick={nextMonth}
          aria-label="Next month"
          className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-mist hover:text-ink"
        >
          <ChevronRightIcon className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center">
        {weekdayNames.map((d, i) => (
          <span key={i} className="pb-1 text-[11px] font-semibold uppercase text-ink-soft">
            {d}
          </span>
        ))}
        {blanks.map((b) => (
          <span key={`b${b}`} />
        ))}
        {days.map((day) => (
          <button
            key={day}
            type="button"
            onClick={() => select(day)}
            disabled={isDisabled(day)}
            className={`flex h-9 items-center justify-center rounded-full text-sm transition-colors ${
              isSelected(day)
                ? "bg-brand font-bold text-white shadow-sm"
                : isRangeEnd(day)
                  ? "bg-brand font-bold text-white shadow-sm"
                  : inRange(day)
                    ? "bg-brand-soft font-semibold text-brand"
                    : isToday(day)
                      ? "font-bold text-brand"
                      : "text-ink hover:bg-mist disabled:cursor-not-allowed disabled:text-ink-soft/40 disabled:hover:bg-transparent"
            }`}
          >
            {day}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div ref={wrapRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center gap-2 text-left outline-none ${
          display ? "py-2 text-sm font-semibold text-ink" : "py-2 text-sm text-ink-soft/70"
        }`}
      >
        <CalendarIcon className="h-4 w-4 shrink-0 text-ink-soft" />
        {display || placeholder}
      </button>

      {open && (
        <>
          {isMobile && (
            <div className="fixed inset-0 z-40 bg-ink/40" onClick={() => setOpen(false)} />
          )}
          {isMobile ? (
            <div className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-line bg-white shadow-2xl">
              <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-line" />
              {calendarBody}
            </div>
          ) : (
            <div className="absolute left-0 top-full z-30 mt-1.5 w-[18rem] rounded-xl border border-line bg-white shadow-lift">
              {calendarBody}
            </div>
          )}
        </>
      )}
    </div>
  );
}