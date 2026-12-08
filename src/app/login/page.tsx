"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";
import SocialAuth from "@/components/SocialAuth";

function LoginForm() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/bookings";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    params.get("error") === "google" || params.get("error") === "facebook"
      ? t("authPage.providers.error")
      : null
  );
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(res.status === 401 ? t("authPage.login.invalid") : d.error);
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("authPage.login.invalid"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-20">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink">{t("authPage.login.title")}</h1>
      <p className="mt-2 text-base text-ink-soft">{t("authPage.login.subtitle")}</p>

      <form onSubmit={submit} className="rb-card mt-8 space-y-5 p-8">
        <div>
          <label className="rb-label">{t("authPage.login.email")}</label>
          <input className="rb-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
        </div>
        <div>
          <label className="rb-label">{t("authPage.login.password")}</label>
          <input className="rb-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
        </div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}
        <button type="submit" disabled={loading} className="rb-btn-primary w-full">
          {loading ? t("authPage.login.loggingIn") : t("auth.login")}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-ink-soft">
        {t("authPage.login.newHere")}{" "}
        <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-semibold text-brand hover:underline">
          {t("authPage.login.createAccount")}
        </Link>
      </p>

      <SocialAuth next={next} />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="px-4 py-20 text-center text-ink-soft">…</div>}>
      <LoginForm />
    </Suspense>
  );
}