import { type HTMLAttributes, type ReactNode } from 'react';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-xl border border-gray-200/70 bg-white shadow-card',
        className,
      )}
      {...props}
    />
  );
}

/**
 * A card with a standard header band (title, optional subtitle/icon/actions) and
 * a padded body. The one pattern every dashboard panel uses, so headers line up
 * and nobody re-rolls a slightly different one per page.
 */
export function SectionCard({
  title,
  subtitle,
  icon,
  actions,
  children,
  className,
  bodyClassName,
  bare,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Override the default `p-5` body padding (e.g. for a flush table). */
  bodyClassName?: string;
  /** Render the body with no padding wrapper (caller controls layout). */
  bare?: boolean;
}) {
  return (
    <Card className={cn('flex flex-col', className)}>
      {(title || actions) && (
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                {icon && <span className="text-dash-600">{icon}</span>}
                {title}
              </h2>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </div>
      )}
      {bare ? children : <div className={cn('flex-1 p-5', bodyClassName)}>{children}</div>}
    </Card>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-5 w-5 animate-spin text-gray-400', className)} />;
}

export function LoadingBlock({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-16 text-gray-400">
      <Spinner />
      <span className="text-sm">{label}</span>
    </div>
  );
}

type Tone = 'gray' | 'green' | 'red' | 'amber' | 'blue';

const dot: Record<Tone, string> = {
  gray: 'bg-gray-400',
  green: 'bg-emerald-500',
  red: 'bg-red-500',
  amber: 'bg-amber-500',
  blue: 'bg-blue-500',
};

const fill: Record<Tone, string> = {
  gray: 'bg-gray-100 text-gray-600',
  green: 'bg-emerald-50 text-emerald-700',
  red: 'bg-red-50 text-red-600',
  amber: 'bg-amber-50 text-amber-700',
  blue: 'bg-blue-50 text-blue-700',
};

const outline: Record<Tone, string> = {
  gray: 'border-gray-200 bg-gray-50 text-gray-500',
  green: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  red: 'border-red-200 bg-red-50 text-red-600',
  amber: 'border-amber-200 bg-amber-50 text-amber-600',
  blue: 'border-blue-200 bg-blue-50 text-blue-700',
};

export function Badge({ children, tone = 'gray' }: { children: ReactNode; tone?: Tone }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        fill[tone],
      )}
    >
      {children}
    </span>
  );
}

const statusTone: Record<string, Tone> = {
  CONNECTED: 'green',
  COPYING: 'green',
  ACTIVE: 'green',
  SUCCESS: 'green',
  PROVISIONING: 'blue',
  PAUSED: 'amber',
  DISCONNECTED: 'amber',
  CLOSED: 'gray',
  DISABLED: 'gray',
  FILTERED: 'gray',
  ERROR: 'red',
  FAILED: 'red',
};

/** Outlined status pill (matches the reference "Disconnected" style). */
export function StatusBadge({ status }: { status: string }) {
  const tone = statusTone[status] ?? 'gray';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium',
        outline[tone],
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', dot[tone])} />
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}

/**
 * A KPI tile: a quiet label, a figure that is the hero, and one line of context.
 * No decorative icon — the number carries the card. Figures use tabular digits
 * so a row of tiles lines up and nothing jumps when values change.
 */
export function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="text-[13px] font-medium text-gray-500">{label}</div>
      <div className="mt-2.5 text-[26px] font-semibold leading-none tracking-tight text-gray-900 tabular-nums">
        {value}
      </div>
      {sub && <div className="mt-2 text-xs text-gray-400">{sub}</div>}
    </Card>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const local = name.split('@')[0] || name;
  const parts = local.split(/[.\s_-]+/).filter(Boolean);
  const initials = (
    parts.length >= 2 ? parts[0][0] + parts[1][0] : local.slice(0, 2)
  ).toUpperCase() || '?';
  return (
    <span
      className={cn(
        'grid shrink-0 place-content-center rounded-full bg-dash-100 font-semibold text-dash-700',
        className,
      )}
    >
      {initials}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      {icon && <div className="text-gray-300">{icon}</div>}
      <div>
        <h3 className="text-sm font-medium text-gray-900">{title}</h3>
        {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <AlertCircle className="h-8 w-8 text-red-400" />
      <p className="max-w-sm text-sm text-gray-600">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </Button>
      )}
    </div>
  );
}
