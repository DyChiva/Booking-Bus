import { Suspense } from "react";
import type { Metadata } from "next";
import SeatPicker from "@/components/SeatPicker";
import { getServerLang } from "@/lib/i18nServer";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  return {
    title:
      lang === "km"
        ? "ជ្រើសរើសកៅអី | cambobus"
        : lang === "zh"
          ? "选择座位 | cambobus"
          : "Select Seats | cambobus",
  };
}

export default async function BookPage(props: PageProps<"/book/[tripId]">) {
  const { tripId } = await props.params;
  return (
    <div className="min-h-screen bg-canvas">
      <Suspense fallback={<div className="px-4 py-20 text-center text-ink-soft">…</div>}>
        <SeatPicker tripId={Number(tripId)} />
      </Suspense>
    </div>
  );
}