import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_Khmer } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { LanguageProvider } from "@/components/LanguageProvider";
import { getServerLang } from "@/lib/i18nServer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const notoKhmer = Noto_Sans_Khmer({
  variable: "--font-khmer-sans",
  subsets: ["khmer"],
  weight: ["400", "500", "600", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  return {
    title:
      lang === "km"
        ? "GreenBus | កក់សំបុត្រឡានក្រុងតាមអនឡាញ"
        : "GreenBus | Book Bus Tickets Online",
    description:
      lang === "km"
        ? "កក់សំបុត្រឡានក្រុងតាមអនឡាញក្នុងកម្ពុជា។ ប្រៀបធៀបក្រុមហ៊ុន ជ្រើសកៅអី និងបង់ប្រាក់ដោយសុវត្ថិភាព។"
        : "Book bus tickets online across Cambodia. Compare operators, pick seats and pay securely — instant M-ticket by email.",
  };
}

export default async function RootLayout({
  children,
}: LayoutProps<"/">) {
  const lang = await getServerLang();

  return (
    <html
      lang={lang}
      className={`${geistSans.variable} ${geistMono.variable} ${notoKhmer.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-canvas text-ink">
        <LanguageProvider lang={lang}>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </LanguageProvider>
      </body>
    </html>
  );
}