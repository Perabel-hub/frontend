import Image from "next/image";

export function BrandMark() {
  return (
    <span className="perabel-brand-mark" aria-hidden="true">
      <Image
        src="/textures/perabel-logo.png"
        alt=""
        width={1254}
        height={1254}
        sizes="64px"
        loading="eager"
      />
    </span>
  );
}
