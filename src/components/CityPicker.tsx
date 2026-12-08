"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/LanguageProvider";
import { translateCity } from "@/lib/cityNames";

export interface CityOption {
  id: number;
  name: string;
  state?: string | null;
}

interface Props {
  cities: CityOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  bare?: boolean;
  wide?: boolean;
  align?: "left" | "right";
  autoFocus?: boolean;
  emptyText?: string;
}

export default function CityPicker({ cities, value, onChange, placeholder = "Search city", bare = false, wide = false, align = "left", autoFocus, emptyText = "No cities found" }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [panel, setPanel] = useState<{ left: number; top: number; width: number } | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const { lang } = useI18n();

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  function measurePanel() {
    const el = wrapRef.current;
    const rect = el?.getBoundingClientRect();
    if (!el || !rect) return;
    const vw = window.innerWidth;
    let left = rect.left;
    let width = Math.max(rect.width, 320);
    if (align === "right") {
      left = rect.right - width;
    } else {
      const parent = el.parentElement;
      const padLeft = parent ? parseInt(getComputedStyle(parent).paddingLeft) || 0 : 0;
      left = rect.left - padLeft;
    }
    if (left < 8) left = 8;
    if (left + width > vw - 8) {
      width = Math.max(rect.width, vw - 8 - left);
    }
    setPanel({ left, top: rect.bottom + 6, width });
  }

  function openPanel() {
    if (wide) measurePanel();
    setOpen(true);
  }

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    if (!wide || !open) return;
    function reposition() {
      measurePanel();
    }
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [wide, open]);

  const haystack = (c: CityOption) => {
    const names =
      lang === "km"
        ? [c.name, translateCity(c.name, "km"), c.state ?? ""]
        : lang === "zh"
          ? [c.name, translateCity(c.name, "zh"), c.state ?? "", c.state ? translateCity(c.state, "zh") : ""]
          : [c.name, c.state ?? ""];
    return names.join(" ").toLowerCase();
  };

  const filtered = cities.filter((c) => haystack(c).includes(query.toLowerCase()));

  function selectCity(name: string) {
    onChange(name);
    setQuery(name);
    setOpen(false);
  }

  const inputValue = open ? query : value;

  return (
    <div ref={wrapRef} className="relative">
      <div
        className={`flex items-center gap-2 ${
          bare
            ? "transition-all"
            : "rounded-xl bg-mist px-3 transition-all focus-within:shadow-[0_0_0_4px_var(--color-brand-soft)]"
        }`}
      >
        <input
          value={inputValue}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQuery(e.target.value);
            openPanel();
          }}
          onFocus={() => {
            setQuery("");
            openPanel();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (filtered.length > 0) selectCity(filtered[0].name);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          className={`w-full outline-none placeholder:text-ink-soft/70 ${
            bare ? "py-2 text-sm font-semibold text-ink" : "py-3 text-sm"
          }`}
          aria-label={placeholder}
        />
      </div>
      {open && (
        <>
          {isMobile && (
            <div className="fixed inset-0 z-40 bg-ink/40" onClick={() => setOpen(false)} />
          )}
          {isMobile ? (
            <div className="fixed inset-x-0 bottom-0 z-50 flex max-h-[75vh] flex-col rounded-t-2xl border-t border-line bg-white shadow-2xl">
              <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line" />
              <div className="px-5 py-3 text-sm font-bold text-ink-soft">{placeholder}</div>
              <ul className="flex-1 overflow-auto px-2 pb-4">
                {filtered.length === 0 && (
                  <li className="px-3 py-4 text-sm text-ink-soft">{emptyText}</li>
                )}
                {filtered.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        selectCity(c.name);
                      }}
                      className={`flex w-full items-center justify-between px-4 py-3.5 text-left text-base transition-colors hover:bg-mist ${
                        c.name === value ? "font-semibold text-brand" : "text-ink"
                      }`}
                    >
                      <span>{translateCity(c.name, lang)}</span>
                      {c.state && <span className="text-sm text-ink-soft">{translateCity(c.state, lang)}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : wide ? (
            <ul
              style={panel ? { left: panel.left, top: panel.top, width: panel.width } : undefined}
              className="fixed z-40 max-h-80 overflow-auto rounded-2xl border border-line bg-white py-2 shadow-xl"
            >
              {filtered.length === 0 && (
                <li className="px-4 py-3 text-sm text-ink-soft">{emptyText}</li>
              )}
              {filtered.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectCity(c.name);
                    }}
                    className={`flex w-full items-center justify-between px-4 py-3.5 text-left text-base transition-colors hover:bg-mist ${
                      c.name === value ? "font-semibold text-brand" : "text-ink"
                    }`}
                  >
                    <span>{translateCity(c.name, lang)}</span>
                    {c.state && <span className="text-sm text-ink-soft">{translateCity(c.state, lang)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="absolute left-0 right-0 top-full z-20 mt-1.5 max-h-60 overflow-auto rounded-xl border border-line bg-white py-1 shadow-xl">
              {filtered.length === 0 && (
                <li className="px-3 py-2 text-sm text-ink-soft">{emptyText}</li>
              )}
              {filtered.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectCity(c.name);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors hover:bg-mist ${
                      c.name === value ? "font-semibold text-brand" : "text-ink"
                    }`}
                  >
                    <span>{translateCity(c.name, lang)}</span>
                    {c.state && <span className="text-xs text-ink-soft">{translateCity(c.state, lang)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}