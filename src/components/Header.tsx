"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { GlobeIcon, UserIcon } from "@/components/icons";
import { Skeleton } from "@/components/Skeleton";
import ServiceTabs from "@/components/ServiceTabs";
import { LANGS } from "@/lib/i18n";
import { useI18n } from "@/components/LanguageProvider";

type User = { id: number; name: string; email: string; avatarUrl?: string | null };

export default function Header() {
  const { t, lang, setLang } = useI18n();
  const [userLoading, setUserLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const langRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setUserLoading(false));
  }, []);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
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
    { href: "/bookings", label: t("nav.myBookings") },
    { href: "/help", label: t("nav.help") },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/80 backdrop-blur-md">
      {/* <div className="border-b border-line bg-mist px-4 py-2 text-center text-[13px] font-semibold text-brand">
        {t("nav.offer", { pct: 50, code: "CAMBOBUS" })}
      </div> */}
      <div className="mx-auto flex h-20 max-w-6xl items-center gap-4 px-3 sm:px-4">
        <Link href="/" className="flex items-center" aria-label="cambobus">
          <Image
            src="/logo-crop.png"
            alt="cambobus"
            width={1124}
            height={509}
            priority
            className="h-8 w-auto sm:h-11"
          />
        </Link>

        <div className="hidden lg:block">
          <ServiceTabs />
        </div>

        <div className="ml-auto flex items-center gap-1 text-sm sm:gap-2">
          {/* Language switcher */}
          <div ref={langRef} className="relative">
            <button
              onClick={() => setLangOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-2.5 font-medium text-ink-soft transition-colors hover:bg-mist hover:text-ink sm:px-3"
              aria-label={t("nav.language")}
            >
              <GlobeIcon className="h-4 w-4 text-brand" />
              <span className="hidden sm:inline">{lang === "km" ? "ខ្មែរ" : lang === "zh" ? "中文" : "EN"}</span>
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

          {/* Profile / menu */}
          <div ref={menuRef} className="relative">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg px-2 py-2 font-medium transition-colors hover:bg-mist"
              aria-label={user ? user.name : t("nav.profile")}
            >
              {userLoading ? (
                <Skeleton className="h-10 w-10 rounded-full" />
              ) : user?.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-10 w-10 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mist text-brand">
                  <UserIcon className="h-5 w-5" />
                </span>
              )}
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-full mt-1 w-56 rounded-lg border border-line bg-white py-1 shadow-xl">
                {nav.map(({ href, label }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    className={`block px-3 py-2 text-sm transition-colors hover:bg-mist ${
                      pathname === href ? "font-semibold text-brand" : "text-ink"
                    }`}
                  >
                    {label}
                  </Link>
                ))}
                <div className="my-1 border-t border-line" />
                {user ? (
                  <>
                    <div className="border-b border-line px-3 py-2">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-ink-soft">{user.email}</p>
                    </div>
                    <Link href="/account" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-sm hover:bg-mist">
                      {t("nav.profile")}
                    </Link>
                    <button onClick={logout} className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50">
                      {t("auth.logout")}
                    </button>
                  </>
                ) : (
                  <>
                    <Link href="/login" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-sm hover:bg-mist">
                      {t("auth.login")}
                    </Link>
                    <Link href="/register" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-sm hover:bg-mist">
                      {t("auth.signup")}
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          {!userLoading && !user && (
            <>
              <Link href="/login" className="hidden text-ink-soft transition-colors hover:text-brand sm:inline">
                {t("auth.login")}
              </Link>
              <Link href="/register" className="rb-btn-outline text-xs !px-3 !py-1.5">
                {t("auth.signup")}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}