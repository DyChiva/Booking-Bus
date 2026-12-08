import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { LanguageProvider } from "@/components/LanguageProvider";
import { getServerLang } from "@/lib/i18nServer";

// Self-hosted so builds are deterministic and don't depend on Google Fonts'
// CDN at build time (next/font/google intermittently produced extensionless
// URLs that broke Turbopack).
const notoKhmer = localFont({
  src: "../../public/fonts/NotoSansKhmer-Variable.ttf",
  variable: "--font-khmer-sans",
  weight: "100 900",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  return {
    title:
      lang === "km"
        ? "cambobus | កក់សំបុត្រឡានក្រុងតាមអនឡាញ"
        : lang === "zh"
          ? "cambobus | 在线预订巴士车票"
          : "cambobus | Book Bus Tickets Online",
    description:
      lang === "km"
        ? "កក់សំបុត្រឡានក្រុងតាមអនឡាញក្នុងកម្ពុជា។ ប្រៀបធៀបក្រុមហ៊ុន ជ្រើសកៅអី និងបង់ប្រាក់ដោយសុវត្ថិភាព។"
        : lang === "zh"
          ? "在柬埔寨在线预订巴士车票。比较运营商、选择座位并安全付款 —— 即时获取电子车票。"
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
      className={`${notoKhmer.variable} h-full antialiased`}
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