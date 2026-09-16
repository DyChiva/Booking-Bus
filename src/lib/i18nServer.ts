import { cookies } from "next/headers";
import { getMessages, LANG_COOKIE, parseLang, translate, type Lang, type Messages } from "./i18n";

export type ServerI18n = {
  lang: Lang;
  messages: Messages;
  t: (key: string, params?: Record<string, string | number>) => string;
};

export async function getServerLang(): Promise<Lang> {
  const store = await cookies();
  return parseLang(store.get(LANG_COOKIE)?.value);
}

export async function getServerT(): Promise<ServerI18n> {
  const lang = await getServerLang();
  const messages = getMessages(lang);
  return {
    lang,
    messages,
    t: (key, params) => translate(messages, key, params),
  };
}