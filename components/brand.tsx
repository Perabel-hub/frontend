import Link from "next/link";
import { Layers2 } from "lucide-react";

export function Brand({ showIcon = true }: { showIcon?: boolean }) {
  return (
    <Link href="/" className="brand" aria-label="Perabel 메인 페이지">
      {showIcon && (
        <span className="brand-mark">
          <Layers2 size={21} strokeWidth={2.1} aria-hidden="true" />
        </span>
      )}
      Perabel<span className="brand-dot">.</span>
    </Link>
  );
}
