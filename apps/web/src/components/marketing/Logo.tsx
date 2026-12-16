/**
 * Wordmark for the current theme. Only the visible file is downloaded.
 *
 * `eager` is for the header, where the logo is above the fold — lazy-loading an
 * above-fold image delays it and can hurt LCP. The footer keeps the lazy default.
 */
export default function Logo({ eager = false }: { eager?: boolean }) {
  const loading = eager ? 'eager' : 'lazy';
  const extra = eager ? { fetchpriority: 'high' as const } : {};
  return (
    <>
      <img
        src="/logo-dark.webp"
        alt="TradeFx"
        width={492}
        height={128}
        loading={loading}
        {...extra}
        className="h-7 w-auto dark:hidden"
      />
      <img
        src="/logo-light.webp"
        alt="TradeFx"
        width={472}
        height={128}
        loading={loading}
        {...extra}
        className="hidden h-7 w-auto dark:block"
      />
    </>
  );
}
