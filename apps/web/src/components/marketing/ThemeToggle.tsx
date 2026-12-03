import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';

function toggle() {
  const root = document.documentElement;
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  try {
    localStorage.setItem('tradefx-theme', next);
  } catch {
    // Storage blocked: the choice lasts until the page is closed.
  }
}

/**
 * Both icons are always in the markup and CSS shows one, so the prerendered
 * page is the same for every visitor.
 */
export default function ThemeToggle({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between light and dark mode"
      title="Light or dark mode"
      className={cn(
        'focus-ring grid h-11 w-11 shrink-0 place-content-center rounded-[10px] text-soft transition-colors hover:bg-raise hover:text-fg',
        className,
      )}
    >
      <Moon className="h-[1.125rem] w-[1.125rem] dark:hidden" strokeWidth={1.5} aria-hidden="true" />
      <Sun className="hidden h-[1.125rem] w-[1.125rem] dark:block" strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}
