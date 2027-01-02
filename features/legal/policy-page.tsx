"use client";
import Link from "next/link";
import { Brand } from "@/components/brand/brand";
import { useLanguage, useTranslation } from "@/features/i18n/language-provider";
import { policies } from "@/features/legal/policies";
import "@/features/legal/site-footer.css";

export function PolicyPage({kind}:{kind:"privacy"|"terms"}) {
  const {locale}=useLanguage();
  const t=useTranslation();
  const page=policies[kind][locale];
  return <main className="legal-page">
    <Brand aria-label={t("Perabel 메인 페이지")} />
    <h1>{page.title}</h1>
    <p className="legal-note">{page.note}</p>
    {page.sections.map(([heading,text])=><section key={heading}><h2>{heading}</h2><p>{text}</p></section>)}
    <nav><Link href="/">{t("방 찾기로")}</Link>{" · "}<Link href={kind==="privacy"?"/terms":"/privacy"}>{t(kind==="privacy"?"이용약관":"개인정보처리방침")}</Link></nav>
  </main>;
}
