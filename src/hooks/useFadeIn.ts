import { MotionProps } from "framer-motion";

/**
 * Hook that returns motion props for a subtle fade‑in + upward slide animation.
 * Respects the user's "prefers‑reduced‑motion" setting.
 *
 * @param delay Optional delay in seconds before the animation starts.
 * @param duration Optional duration of the animation (default 0.4s).
 */
export function useFadeIn(delay: number = 0, duration: number = 0.4): MotionProps {
  const shouldReduce = typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (shouldReduce) {
    // No animation for reduced‑motion users.
    return {};
  }

  return {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration, ease: "easeOut" },
  };
}
