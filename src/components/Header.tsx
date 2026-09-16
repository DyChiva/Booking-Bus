"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDownIcon, BusIcon, GlobeIcon, MenuIcon, XIcon } from "@/components/icons";
import { LANGS } from "@/lib/i18n";
import { useI18n } from "@/components/LanguageProvider";

type User = { id: number; name: string; email: string };

export default function Header() {
  const { t, lang, setLang } = useI18n();
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => {});
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMenuOpen(false);
    router.push("/");
    router.refresh();
  }

  function changeLang(next: (typeof LANGS)[number]["code"]) {
    setLang(next);
    setLangOpen(false);
    router.refresh();
  }

  const nav = [
    { href: "/", label: t("nav.busTickets") },
    { href: "/account", label: t("nav.myBookings") },
    { href: "#faq", label: t("nav.help") },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/80 backdrop-blur-md">
      <div className="border-b border-line bg-mist px-4 py-2 text-center text-[13px] font-semibold text-brand">
        {t("nav.offer", { pct: 50, code: "GREENBUS" })}
      </div>
      <div className="mx-auto flex h-20 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-brand">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
            <BusIcon className="h-6 w-6" />
          </span>
          <span>
            GreenBus
          </span>
        </Link>

        <nav className="ml-6 hidden items-center gap-1.5 text-[15px] font-medium md:flex">
          {nav.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`rounded-lg px-4 py-2.5 font-medium transition-colors ${
                pathname === href ? "bg-mist text-brand" : "text-ink-soft hover:bg-mist hover:text-ink"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 text-sm">
          {/* Language switcher */}
          <div className="relative">
            <button
              onClick={() => setLangOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2.5 font-medium text-ink-soft transition-colors hover:border-brand/40 hover:text-ink"
              aria-label={t("nav.language")}
            >
              <GlobeIcon className="h-4 w-4 text-brand" />
              <span className="hidden sm:inline">{lang === "km" ? "ខ្មែរ" : "EN"}</span>
              <ChevronDownIcon />
            </button>
            {langOpen && (
              <div className="absolute right-0 top-full mt-1 w-40 rounded-lg border border-line bg-white py-1 shadow-xl">
                {LANGS.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => changeLang(l.code)}
                    className={`flex w-full items-center justify-between px-3 py-2 text-sm transition-colors hover:bg-mist ${
                      l.code === lang ? "font-semibold text-brand" : "text-ink"
                    }`}
                  >
                    {l.native}
                    {l.code === lang && <span className="text-xs">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-lg px-2 py-2 font-medium transition-colors hover:bg-mist"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline">{user.name.split(" ")[0]}</span>
                <ChevronDownIcon />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full mt-1 w-52 rounded-lg border border-line bg-white py-1 shadow-xl">
                  <div className="border-b border-line px-3 py-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">{t("auth.signedIn")}</p>
                    <p className="truncate text-sm font-semibold">{user.email}</p>
                  </div>
                  <Link href="/account" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-sm hover:bg-mist">
                    {t("nav.myBookings")}
                  </Link>
                  <button onClick={logout} className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50">
                    {t("auth.logout")}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="hidden text-ink-soft transition-colors hover:text-brand sm:inline">
                {t("auth.login")}
              </Link>
              <Link href="/register" className="rb-btn-outline text-xs !px-3 !py-1.5">
                {t("auth.signup")}
              </Link>
            </>
          )}

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-12 w-12 items-center justify-center rounded-lg border border-line text-ink md:hidden"
            aria-label="Menu"
          >
            {mobileOpen ? <XIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <div className="border-t border-line bg-white px-4 py-4 md:hidden">
          {nav.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`block rounded-lg px-4 py-3 text-base font-medium ${
                pathname === href ? "bg-mist text-brand" : "text-ink hover:bg-mist"
              }`}
            >
              {label}
            </Link>
          ))}
          {user && (
            <Link href="/account" onClick={() => setMobileOpen(false)} className="block rounded-lg px-4 py-3 text-base text-ink hover:bg-mist">
              {t("auth.welcome")}, {user.name.split(" ")[0]}
            </Link>
          )}
        </div>
      )}
    </header>
  );
}