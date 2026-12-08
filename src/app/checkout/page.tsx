import { Suspense } from "react";
import type { Metadata } from "next";
import CheckoutForm from "@/components/CheckoutForm";
import { getServerLang } from "@/lib/i18nServer";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  return {
    title:
      lang === "km"
        ? "បញ្ជាក់ការកក់ | cambobus"
        : lang === "zh"
          ? "确认您的预订 | cambobus"
          : "Checkout | cambobus",
  };
}

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <Suspense fallback={<div className="px-4 py-20 text-center text-ink-soft">…</div>}>
        <CheckoutForm />
      </Suspense>
    </div>
  );
}