import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import type { Product } from '@/lib/catalog';

/**
 * Product tile used on the home page and the Expert Advisors index.
 * Deliberately price-free: the only action is into the detail page.
 */
export default function ProductCard({ product, className }: { product: Product; className?: string }) {
  return (
    <Link
      to={`/products/${product.slug}`}
      className={cn(
        'focus-ring group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-panel transition-colors duration-150 hover:border-fg/40',
        className,
      )}
    >
      <span className="flex h-72 items-center justify-center bg-raise">
        <img
          src={product.cardImage}
          srcSet={`${product.smallImage} 240w, ${product.cardImage} 440w`}
          sizes="160px"
          alt={`${product.name} Expert Advisor`}
          width={product.cardSize.w}
          height={product.cardSize.h}
          loading="lazy"
          decoding="async"
          className="h-60 w-auto object-contain"
        />
      </span>
      <span className="flex flex-1 flex-col p-6">
        <span className="display text-[1.375rem]">{product.name}</span>
        {product.mql5Url && (
          <span className="mt-2.5 inline-flex w-fit items-center gap-1.5 rounded-full border border-line bg-raise px-2.5 py-1 text-[0.6875rem] font-medium text-soft">
            <span className="inline-flex items-center rounded-[3px] bg-white px-1 py-0.5 ring-1 ring-black/5">
              <img src="/brand/mql5.png" alt="" className="h-2.5 w-auto" aria-hidden="true" />
            </span>
            On MQL5 Market
          </span>
        )}
        <span className="mt-2 flex-1 leading-relaxed text-soft">{product.summary}</span>
        <span className="mt-5 font-medium text-action-text underline decoration-1 underline-offset-4 group-hover:decoration-2">
          {`See ${product.shortName}`}
        </span>
      </span>
    </Link>
  );
}
