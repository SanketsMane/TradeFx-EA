/** Wordmark for the current theme. Only the visible file is downloaded. */
export default function Logo() {
  return (
    <>
      <img src="/logo-dark.webp" alt="TradeFx" width={492} height={128} loading="lazy" className="h-7 w-auto dark:hidden" />
      <img src="/logo-light.webp" alt="TradeFx" width={472} height={128} loading="lazy" className="hidden h-7 w-auto dark:block" />
    </>
  );
}
