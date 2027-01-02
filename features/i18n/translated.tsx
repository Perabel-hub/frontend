"use client";
import { useTranslation } from "@/features/i18n/language-provider";

/** One text in the visitor's language, for the parts of a page that the server renders. */
export function Translated({ text }: { text: string }) {
  return useTranslation()(text);
}
