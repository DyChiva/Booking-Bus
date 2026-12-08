"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/components/LanguageProvider";
import SocialAuth from "@/components/SocialAuth";

function RegisterForm() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/bookings";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError(t("authPage.register.passwordShort"));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(res.status === 409 ? t("authPage.register.emailExists") : d.error);
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("authPage.register.passwordShort"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-20">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink">{t("authPage.register.title")}</h1>
      <p className="mt-2 text-base text-ink-soft">{t("authPage.register.subtitle")}</p>

      <form onSubmit={submit} className="rb-card mt-8 space-y-5 p-8">
        <div>
          <label className="rb-label">{t("authPage.register.fullName")}</label>
          <input className="rb-input" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("authPage.register.fullName")} required />
        </div>
        <div>
          <label className="rb-label">{t("authPage.register.email")}</label>
          <input className="rb-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
        </div>
        <div>
          <label className="rb-label">{t("authPage.register.mobileOptional")}</label>
          <input className="rb-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+855 12 345 678" />
        </div>
        <div>
          <label className="rb-label">{t("authPage.register.password")}</label>
          <input className="rb-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("authPage.register.passwordHint")} required />
        </div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}
        <button type="submit" disabled={loading} className="rb-btn-primary w-full">
          {loading ? t("authPage.register.creating") : t("auth.signup")}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-ink-soft">
        {t("authPage.register.haveAccount")}{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-brand hover:underline">
          {t("auth.login")}
        </Link>
      </p>

      <SocialAuth next={next} />
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="px-4 py-20 text-center text-ink-soft">…</div>}>
      <RegisterForm />
    </Suspense>
  );
}