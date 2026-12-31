// The isolated browser fixture loads public assets from the test server.
export default function ImageFixture({ src, alt, className, width, height }: { src: string; alt: string; className?: string; width?: number; height?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} width={width} height={height} />;
}
