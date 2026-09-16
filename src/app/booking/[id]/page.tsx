import type { Metadata } from "next";
import BookingView from "@/components/BookingView";
import { getServerLang } from "@/lib/i18nServer";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  return {
    title:
      lang === "km"
        ? "បញ្ជាក់ការកក់ | GreenBus"
        : "Booking Confirmation | GreenBus",
  };
}

export default async function BookingPage(props: PageProps<"/booking/[id]">) {
  const { id } = await props.params;
  return <BookingView id={id} />;
}