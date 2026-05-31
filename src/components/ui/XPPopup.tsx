import { motion, AnimatePresence } from 'framer-motion';

interface XPPopupProps {
  xp: number;
  visible: boolean;
}

export function XPPopup({ xp, visible }: XPPopupProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 0, scale: 0.5 }}
          animate={{ opacity: 1, y: -60, scale: 1 }}
          exit={{ opacity: 0, y: -100, scale: 0.8 }}
          transition={{ duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }}
          className="absolute inset-x-0 flex justify-center pointer-events-none z-50"
        >
          <div className="bg-xp/20 border border-xp/30 rounded-full px-4 py-2 flex items-center gap-2">
            <span className="text-xp text-sm font-bold">+{xp} XP</span>
            <span className="text-lg">⚡</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
