// The isolated browser fixture loads public assets from the test server.
export default function ImageFixture({ src, alt, className, width, height }: { src: string; alt: string; className?: string; width?: number; height?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} width={width} height={height} />;
}
/** What pictures that are fetched ahead ask for. */
export const getImageProps = ({ src, alt, width, height }: { src: string | { src: string }; alt: string; width?: number; height?: number }) =>
  ({ props: { src: typeof src === "string" ? src : src.src, srcSet: "", alt, width, height } });
