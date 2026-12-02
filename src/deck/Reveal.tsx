import { motion, useReducedMotion } from "motion/react";
import { createContext, type ReactNode, useContext } from "react";
import { revealTransition } from "./motion";

/** Current build step of the slide being rendered. Thumbnails use Infinity (everything shown). */
export const StepContext = createContext<number>(Infinity);

/**
 * Fades its children in once the slide reaches step `at`.
 * Hidden content still takes up its space, so nothing on the slide shifts around.
 * With reduced motion the slide fades in place instead of drifting up.
 */
export function Reveal({ at = 1, children, className }: { at?: number; children: ReactNode; className?: string }) {
  const step = useContext(StepContext);
  const reduced = useReducedMotion();
  const shown = step >= at;
  return (
    <motion.div
      className={className}
      initial={false}
      animate={shown ? { opacity: 1, y: 0 } : { opacity: 0, y: reduced ? 0 : 10 }}
      transition={revealTransition}
      aria-hidden={!shown}
    >
      {children}
    </motion.div>
  );
}
