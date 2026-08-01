import { motion, AnimatePresence } from 'framer-motion';

const PARTICLES = Array.from({ length: 14 }, (_, i) => i);

// Lightweight confetti-style celebration — no external library, just a
// radial burst of emoji particles plus a level badge pop.
export function LevelUpBurst({ level }: { level: number | null }) {
  return (
    <AnimatePresence>
      {level !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center pointer-events-none"
        >
          <div className="absolute inset-0 bg-black/40" />
          {PARTICLES.map(i => {
            const angle = (i / PARTICLES.length) * Math.PI * 2;
            const distance = 120 + (i % 3) * 30;
            return (
              <motion.span
                key={i}
                className="absolute text-2xl"
                initial={{ x: 0, y: 0, opacity: 1, scale: 0.6 }}
                animate={{
                  x: Math.cos(angle) * distance,
                  y: Math.sin(angle) * distance,
                  opacity: 0,
                  scale: 1.1,
                  rotate: 180,
                }}
                transition={{ duration: 1.1, ease: 'easeOut' }}
              >
                {['⚡', '🎉', '🪙', '✨'][i % 4]}
              </motion.span>
            );
          })}
          <motion.div
            initial={{ scale: 0.4, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            className="relative glass-elevated rounded-3xl px-8 py-6 text-center border border-accent/30"
          >
            <p className="text-xs text-text-muted uppercase tracking-wider mb-1">Level Up!</p>
            <p className="text-4xl font-black text-gradient">Lv.{level}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
