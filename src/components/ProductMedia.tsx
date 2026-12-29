import { imageSrc, type ShopProduct } from '@/lib/api';
import { displayName, productTint } from '@/lib/format';

/** The product photo, or a drawn bottle in a soft tint when the catalog has no photo yet. */
export function ProductMedia({
  product,
  index = 0,
  priority = false,
  decorative = false,
}: {
  product: Pick<ShopProduct, 'name' | 'sku' | 'images' | 'brand'>;
  index?: number;
  priority?: boolean;
  /** The product's name is written next to the photo. */
  decorative?: boolean;
}) {
  const src = product.images[index];
  if (src) {
    return (
      // Product photos come from the API through this site's proxy; plain <img> keeps it simple.
      // eslint-disable-next-line @next/next/no-img-element
      <img className="photo" src={imageSrc(src)} alt={decorative ? '' : displayName(product.name)} loading={priority ? 'eager' : 'lazy'} />
    );
  }
  return (
    <div className="placeholder" style={{ background: productTint(product.sku) }} role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : displayName(product.name)} aria-hidden={decorative || undefined}>
      <span className="cap" />
      <span className="bottle">
        <b>{(product.brand || "TIA'M").toUpperCase()}</b>
        <small>{shortLabel(product.name)}</small>
      </span>
    </div>
  );
}

function shortLabel(name: string): string {
  const base = displayName(name).replace(/\s*\(.*\)\s*$/, '');
  return base.length > 28 ? `${base.slice(0, 26)}…` : base;
}
