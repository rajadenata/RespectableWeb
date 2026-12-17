import type { MediaView } from "@/lib/public-api";

export function PublicImage({
  media,
  variant = "card",
  alt,
  className,
  sizes,
}: {
  media: MediaView | null | undefined;
  variant?: "thumb" | "card" | "hero";
  alt: string;
  className?: string;
  sizes?: string;
}) {
  if (!media) return null;
  const webp = media.variants?.[variant]?.url ?? media.url;
  const avif = media.variants?.[`${variant}Avif`]?.url;
  return (
    <picture>
      {avif ? <source type="image/avif" srcSet={avif} sizes={sizes} /> : null}
      <source type="image/webp" srcSet={webp} sizes={sizes} />
      <img
        src={webp}
        alt={media.altText ?? alt}
        className={className}
        loading="lazy"
        decoding="async"
        width={media.variants?.[variant]?.width ?? media.width ?? undefined}
        height={media.variants?.[variant]?.height ?? media.height ?? undefined}
      />
    </picture>
  );
}
