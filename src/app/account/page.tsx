"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { UserIcon, TicketIcon, ArrowRightIcon } from "@/components/icons";
import { Skeleton } from "@/components/Skeleton";
import { useI18n } from "@/components/LanguageProvider";

type User = { id: number; name: string; email: string; avatarUrl?: string | null };

export default function AccountPage() {
  const { t } = useI18n();
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => setUser(null));
  }, []);

  if (user === undefined) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="rb-card flex flex-wrap items-center gap-5 p-7">
          <Skeleton className="h-16 w-16 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-3 w-60" />
          </div>
        </div>
        <div className="rb-card mt-4 flex items-center justify-between p-5">
          <div className="flex items-center gap-4">
            <Skeleton className="h-12 w-12 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-48" />
            </div>
          </div>
          <Skeleton className="h-5 w-5 rounded-full" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand text-white shadow-md">
          <UserIcon className="h-8 w-8" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-ink">{t("account.notSignedTitle")}</h1>
        <p className="mt-2 text-sm text-ink-soft">{t("account.notSignedDesc")}</p>
        <Link href="/login?next=/account" className="rb-btn-primary mt-6">{t("auth.login")}</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="rb-card flex flex-wrap items-center gap-5 p-7">
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.avatarUrl}
            alt={user.name}
            className="h-16 w-16 rounded-full object-cover shadow-md"
          />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand text-2xl font-bold text-white shadow-md">
            {user.name.charAt(0).toUpperCase()}
          </span>
        )}
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">{user.name}</h1>
          <p className="mt-0.5 text-sm text-ink-soft">{user.email}</p>
        </div>
      </div>

      <Link href="/bookings" className="rb-card mt-4 flex items-center justify-between p-5 transition-shadow hover:shadow-lift">
        <span className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <TicketIcon className="h-6 w-6" />
          </span>
          <span>
            <span className="block font-bold text-ink">{t("account.myBookings")}</span>
            <span className="mt-0.5 block text-sm text-ink-soft">{t("account.myBookingsDesc")}</span>
          </span>
        </span>
        <ArrowRightIcon className="h-5 w-5 text-brand" />
      </Link>
    </div>
  );
}