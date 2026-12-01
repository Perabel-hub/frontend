import Link from "next/link";
import type { ComponentProps } from "react";
import { BrandMark } from "@/components/brand/brand-mark";
import "@/components/brand/brand.css";

type BrandProps = Omit<ComponentProps<typeof Link>, "children" | "href"> & {
  href?: ComponentProps<typeof Link>["href"];
  showIcon?: boolean;
};

export function Brand({
  href = "/",
  showIcon = true,
  className,
  "aria-label": ariaLabel = "Perabel 메인 페이지",
  ...props
}: BrandProps) {
  return (
    <Link
      {...props}
      href={href}
      className={className ? `brand ${className}` : "brand"}
      aria-label={ariaLabel}
    >
      {showIcon && <BrandMark />}
      <span className="brand-wordmark">
        Perabel<span className="brand-dot">.</span>
      </span>
    </Link>
  );
}
