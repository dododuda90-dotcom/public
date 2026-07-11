import { motion, useReducedMotion } from 'framer-motion';

/**
 * Subtle fade-and-rise applied on every route change. Placed in the layout
 * with `key={location}` so React remounts it per navigation, replaying the
 * entrance for a native, screen-to-screen feel. Honours reduced-motion.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
