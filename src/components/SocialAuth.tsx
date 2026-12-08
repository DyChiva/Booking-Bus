"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FacebookIcon, GoogleIcon, TelegramIcon } from "@/components/icons";
import { Skeleton } from "@/components/Skeleton";
import { useI18n } from "@/components/LanguageProvider";

type ProviderStatus = { configured: boolean; demo: boolean; botUsername?: string };

interface TelegramUser {
  id: string | number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date?: string;
  hash?: string;
}

declare global {
  interface Window {
    onTelegramAuth?: (user: TelegramUser) => void;
  }
}

/**
 * Google + Telegram sign-in buttons, shared by the login and register pages.
 * Real provider flow when credentials are configured; a simulated
 * "demo" fallback during development otherwise.
 */
export default function SocialAuth({ next }: { next: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [status, setStatus] = useState<{
    google?: ProviderStatus;
    facebook?: ProviderStatus;
    telegram?: ProviderStatus;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const tgHost = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/providers")
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setStatus(d);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!status?.telegram?.configured || !tgHost.current) return;

    const w = window as Window & typeof globalThis;
    w.onTelegramAuth = async (user: TelegramUser) => {
      try {
        const res = await fetch("/api/auth/telegram", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(user),
        });
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || t("authPage.providers.error"));
        window.history.replaceState(null, "", window.location.pathname);
        router.push(next);
        router.refresh();
      } catch {
        setError(t("authPage.providers.error"));
      }
    };

    const host = tgHost.current;
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://telegram.org/js/telegram-widget.js?22";
    script.setAttribute("data-telegram-login", status.telegram.botUsername ?? "");
    script.setAttribute("data-size", "large");
    script.setAttribute("data-onauth", "onTelegramAuth");
    host.appendChild(script);

    return () => {
      w.onTelegramAuth = undefined;
      if (host) host.innerHTML = "";
    };
  }, [status, next, router, t]);

  async function demoSignIn(provider: "google" | "facebook" | "telegram") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/demo-social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || t("authPage.providers.error"));
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("authPage.providers.error"));
      setBusy(false);
    }
  }

  const g = status?.google;
  const fb = status?.facebook;
  const tg = status?.telegram;
  if (!status) {
    return (
      <div className="mt-7">
        <div className="flex items-center gap-3">
          <Skeleton className="h-px flex-1" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-px flex-1" />
        </div>
        <div className="mt-4 space-y-3">
          <Skeleton className="h-12 rounded-lg" />
          <Skeleton className="h-12 rounded-lg" />
        </div>
      </div>
    );
  }
  if (
    !g?.configured && !g?.demo &&
    !fb?.configured && !fb?.demo &&
    !tg?.configured && !tg?.demo
  ) {
    return null;
  }

  const demoTag = (demo: boolean) =>
    demo ? (
      <span className="rounded bg-gold-soft px-1.5 py-0.5 text-[10px] font-bold text-[#8a6106]">
        {t("authPage.providers.demo")}
      </span>
    ) : null;

  return (
    <div className="mt-7">
      <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-ink-soft">
        <span className="h-px flex-1 bg-line" />
        <span>{t("authPage.providers.or")}</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <div className="mt-4 space-y-3">
        {g && (g.configured || g.demo) &&
          (g.configured ? (
            <a
              href={`/api/auth/google?next=${encodeURIComponent(next)}`}
              className="rb-btn-outline flex w-full items-center justify-center gap-3 font-medium"
            >
              <GoogleIcon className="h-5 w-5" />
              {t("authPage.providers.google")}
            </a>
          ) : (
            <button
              onClick={() => demoSignIn("google")}
              disabled={busy}
              className="rb-btn-outline flex w-full items-center justify-center gap-3 font-medium"
            >
              <GoogleIcon className="h-5 w-5" />
              {t("authPage.providers.google")}
              {demoTag(g.demo)}
            </button>
          ))}

        {fb && (fb.configured || fb.demo) &&
          (fb.configured ? (
            <a
              href={`/api/auth/facebook?next=${encodeURIComponent(next)}`}
              className="rb-btn-outline flex w-full items-center justify-center gap-3 font-medium"
            >
              <FacebookIcon className="h-5 w-5" />
              {t("authPage.providers.facebook")}
            </a>
          ) : (
            <button
              onClick={() => demoSignIn("facebook")}
              disabled={busy}
              className="rb-btn-outline flex w-full items-center justify-center gap-3 font-medium"
            >
              <FacebookIcon className="h-5 w-5" />
              {t("authPage.providers.facebook")}
              {demoTag(fb.demo)}
            </button>
          ))}

        {tg && (tg.configured || tg.demo) &&
          (tg.configured ? (
            <div ref={tgHost} className="flex justify-center" />
          ) : (
            <button
              onClick={() => demoSignIn("telegram")}
              disabled={busy}
              className="rb-btn-outline flex w-full items-center justify-center gap-3 font-medium"
            >
              <TelegramIcon className="h-5 w-5" />
              {t("authPage.providers.telegram")}
              {demoTag(tg.demo)}
            </button>
          ))}
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}