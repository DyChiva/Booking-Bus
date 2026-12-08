import { Suspense } from "react";
import type { Metadata } from "next";
import SearchResults from "@/components/SearchResults";
import { getServerLang } from "@/lib/i18nServer";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  return {
    title:
      lang === "km"
        ? "ស្វែងរកសំបុត្រឡានក្រុង | cambobus"
        : lang === "zh"
          ? "搜索巴士车票 | cambobus"
          : "Search Bus Tickets | cambobus",
  };
}

export default function SearchPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-28 text-center text-ink-soft">…</div>}>
        <SearchResults />
      </Suspense>
    </div>
  );
}