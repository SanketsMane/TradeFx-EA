import { KILLZONES, killzoneStart, newYorkWallClock, useNow } from '@/lib/killzone';
import { cn } from '@/lib/utils';
import { Intro } from './primitives';

const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const two = (n: number) => String(n).padStart(2, '0');

/** The trading day with its three ICT windows, and where it is now. */
export default function KillzoneSection() {
  const now = useNow();
  const dayMs = 86_400_000;
  const nowPct = now ? ((newYorkWallClock(now) % dayMs) / dayMs) * 100 : 0;

  return (
    <>
      <Intro title="It trades by the clock">
        <p>
          The bot’s ICT setups only count inside three one-hour windows a day. You do not have to be
          awake for any of them.
        </p>
      </Intro>

      {/* The trading day in New York time. */}
      <div className="mt-12">
        <div className="relative h-16 rounded-xl bg-raise">
          {[6, 12, 18].map((h) => (
            <span key={h} aria-hidden="true" className="absolute inset-y-0 w-px bg-line" style={{ left: `${(h / 24) * 100}%` }} />
          ))}
          {KILLZONES.map((k) => (
            <span
              key={k.name}
              aria-hidden="true"
              className="absolute inset-y-0 bg-action"
              style={{ left: `${(k.hour / 24) * 100}%`, width: `${100 / 24}%` }}
            />
          ))}
          <span
            aria-hidden="true"
            className="absolute -inset-y-2 w-0.5 -translate-x-1/2 bg-fg"
            style={now ? { left: `${nowPct}%`, opacity: 1 } : { left: '0%', opacity: 0 }}
            suppressHydrationWarning
          >
            <span className="absolute bottom-full left-1/2 -translate-x-1/2 pb-1 text-[0.8125rem] font-medium">Now</span>
          </span>
        </div>
        <div aria-hidden="true" className="relative mt-3 h-5 text-[0.8125rem] tabular-nums text-faint">
          {[0, 6, 12, 18, 24].map((h) => (
            <span
              key={h}
              className={cn('absolute', h === 24 ? '-translate-x-full' : h > 0 && '-translate-x-1/2')}
              style={{ left: `${(h / 24) * 100}%` }}
            >
              {`${two(h)}:00`}
            </span>
          ))}
        </div>
        <dl className="mt-8 grid gap-6 sm:grid-cols-3">
          {KILLZONES.map((k) => (
            <div key={k.name} className="border-t border-line pt-4">
              <dt className="font-semibold">{k.name}</dt>
              <dd className="mt-1 text-soft">{`${two(k.hour)}:00 to ${two(k.hour + 1)}:00 in New York`}</dd>
              <dd className="text-soft" suppressHydrationWarning>
                {now ? `${time.format(killzoneStart(now, k.hour))} your time` : 'Monday to Friday'}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
