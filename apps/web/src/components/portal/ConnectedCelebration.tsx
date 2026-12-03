import { motion, useReducedMotion } from 'framer-motion';

/** A short, self-contained success animation shown the moment an EA connects. */
const COLORS = ['#1A34C2', '#16a34a', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6'];
const PARTICLES = 18;

export default function ConnectedCelebration({
  accountLogin,
  onDone,
}: {
  accountLogin: string;
  onDone?: () => void;
}) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-b-2xl bg-white/95 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="relative">
        {/* Confetti burst */}
        {!reduce &&
          Array.from({ length: PARTICLES }).map((_, i) => {
            const angle = (i / PARTICLES) * Math.PI * 2;
            const dist = 70 + Math.random() * 60;
            return (
              <motion.span
                key={i}
                className="absolute left-1/2 top-1/2 h-2 w-2 rounded-[2px]"
                style={{ backgroundColor: COLORS[i % COLORS.length] }}
                initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                animate={{
                  x: Math.cos(angle) * dist,
                  y: Math.sin(angle) * dist,
                  scale: [0, 1, 0.8],
                  rotate: Math.random() * 360,
                  opacity: [1, 1, 0],
                }}
                transition={{ duration: 1.1, ease: 'easeOut', delay: 0.15 }}
              />
            );
          })}

        {/* Expanding ring */}
        {!reduce && (
          <motion.span
            className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-emerald-400"
            initial={{ scale: 0.4, opacity: 0.8 }}
            animate={{ scale: 1.8, opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        )}

        {/* Check badge */}
        <motion.div
          className="relative grid h-20 w-20 place-content-center rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/30"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={reduce ? { duration: 0.2 } : { type: 'spring', stiffness: 260, damping: 16 }}
        >
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" aria-hidden>
            <motion.path
              d="M5 13l4 4L19 7"
              stroke="white"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.4, delay: reduce ? 0 : 0.25, ease: 'easeOut' }}
            />
          </svg>
        </motion.div>
      </div>

      <motion.div
        className="mt-5 text-center"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: reduce ? 0.1 : 0.35, duration: 0.3 }}
      >
        <p className="text-lg font-bold text-gray-900">Account connected</p>
        <p className="mt-1 text-sm text-gray-600">
          Your Expert Advisor is live on account{' '}
          <span className="font-semibold text-gray-900">{accountLogin}</span>.
        </p>
        {onDone && (
          <button
            type="button"
            onClick={onDone}
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
          >
            View dashboard
          </button>
        )}
      </motion.div>
    </motion.div>
  );
}
