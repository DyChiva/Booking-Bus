"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { getMessages, LANG_COOKIE, translate, type Lang } from "@/lib/i18n";

interface I18nContextValue {
  lang: Lang;
  t: (key: string, params?: Record<string, string | number>) => string;
  setLang: (lang: Lang) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function LanguageProvider({
  lang: initial,
  children,
}: {
  lang: Lang;
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(initial);

  const messages = useMemo(() => getMessages(lang), [lang]);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      t: (key, params) => translate(messages, key, params),
      setLang: (next: Lang) => {
        document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        setLangState(next);
      },
    }),
    [lang, messages]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within LanguageProvider");
  return ctx;
}