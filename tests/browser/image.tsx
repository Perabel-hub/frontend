// The isolated browser fixture loads public assets from disk.
export default function ImageFixture({ src, alt }: { src: string; alt: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`../../public${src}`} alt={alt} />;
}
