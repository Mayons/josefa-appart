import type { ImageAsset } from '../domain/types';

interface Props {
  image: ImageAsset;
  /** CSS `sizes` hint: how wide the image renders, so the browser picks the right source. */
  sizes: string;
  className?: string;
  priority?: boolean;
  /** Decorative images get an empty alt (their meaning is in the surrounding text). */
  decorative?: boolean;
}

/** Responsive image with intrinsic dimensions (no layout shift) and lazy loading below the fold. */
export function Picture({ image, sizes, className, priority = false, decorative = false }: Props) {
  const largest = image.sources[image.sources.length - 1];
  return (
    <img
      className={className}
      src={largest.url}
      srcSet={image.sources.map((s) => `${s.url} ${s.width}w`).join(', ')}
      sizes={sizes}
      width={image.width}
      height={image.height}
      alt={decorative ? '' : image.alt}
      style={image.focal ? { objectPosition: `${image.focal.x}% ${image.focal.y}%` } : undefined}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : 'auto'}
    />
  );
}
