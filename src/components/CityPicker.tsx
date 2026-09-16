"use client";

import { useEffect, useRef, useState } from "react";
import { SearchIcon } from "@/components/icons";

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
  autoFocus?: boolean;
  emptyText?: string;
}

export default function CityPicker({ cities, value, onChange, placeholder = "Search city", autoFocus, emptyText = "No cities found" }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filtered = cities.filter((c) => c.name.toLowerCase().includes(query.toLowerCase()));

  function selectCity(name: string) {
    onChange(name);
    setQuery(name);
    setOpen(false);
  }

  const inputValue = open ? query : value;

  return (
    <div ref={wrapRef} className="relative">
      <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 transition-all focus-within:border-brand focus-within:shadow-[0_0_0_4px_var(--color-brand-soft)]">
        <SearchIcon className="w-5 h-5 shrink-0 text-brand" />
        <input
          value={inputValue}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            setQuery("");
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (filtered.length > 0) selectCity(filtered[0].name);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          className="w-full py-3 text-sm outline-none placeholder:text-ink-soft/70"
          aria-label={placeholder}
        />
      </div>
      {open && (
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
                <span>{c.name}</span>
                {c.state && <span className="text-xs text-ink-soft">{c.state}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}