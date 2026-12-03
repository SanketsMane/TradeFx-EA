import { Send } from 'lucide-react';
import { TELEGRAM_URL } from '@/lib/contact';

/**
 * Floating Telegram button, present on every public page and in the portal.
 * Telegram is where most enquiries actually arrive, so it stays reachable
 * without hunting for the contact page.
 */
export default function FloatingTelegram() {
  return (
    <a
      href={TELEGRAM_URL}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with TradeFx on Telegram"
      className="group fixed bottom-5 right-5 z-40 flex h-12 items-center rounded-full bg-fg px-3.5 text-page shadow-[0_4px_16px_rgba(0,0,0,0.2)] transition-[padding] duration-200 hover:pr-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
    >
      <Send className="h-5 w-5 shrink-0 -translate-x-px translate-y-px" strokeWidth={1.5} />
      {/* Label unrolls on hover; hidden from pointer-less devices where it cannot. */}
      <span className="max-w-0 whitespace-nowrap text-sm font-semibold opacity-0 transition-all duration-200 group-hover:ml-2 group-hover:max-w-[9rem] group-hover:opacity-100">
        Chat with us
      </span>
    </a>
  );
}
