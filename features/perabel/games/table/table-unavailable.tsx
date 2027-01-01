"use client";
import { MonitorX } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";

/** Stands where the table would be on a device that cannot draw in 3D. The chat and the menu still work. */
export function TableUnavailable() {
  const t = useTranslation();
  return <div className="table-unavailable" role="alert">
    <MonitorX size={34} aria-hidden="true" />
    <strong>{t("이 기기에서는 3D 화면을 띄울 수 없어요.")}</strong>
    <p>{t("브라우저 설정에서 그래픽 가속을 켜거나, 다른 브라우저나 기기로 접속해 주세요.")}</p>
    <button type="button" className="primary-button" onClick={() => location.reload()}>{t("다시 불러오기")}</button>
  </div>;
}
