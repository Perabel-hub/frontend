import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

export function Brand({ showIcon = true }: { showIcon?: boolean }) {
  return (
    <Link href="/" className="brand" aria-label="Perabel 메인 페이지">
      {showIcon && (
        <BrandMark />
      )}
      Perabel<span className="brand-dot">.</span>
    </Link>
  );
}
