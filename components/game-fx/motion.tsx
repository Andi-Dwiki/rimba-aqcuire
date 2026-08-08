"use client";

import confetti from "canvas-confetti";
import {
  motion,
  useReducedMotion,
  type Transition,
  type Variants,
} from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Shared motion vocabulary for the game table.
 *
 * This module is presentation only — it holds no game state and never calls a
 * server action. Every helper takes the reduced-motion preference into account
 * so the OS setting disables the effect rather than merely shortening it.
 */

/** Snappy overshoot used for anything that "lands". */
export const SPRING: Transition = {
  type: "spring",
  stiffness: 520,
  damping: 26,
  mass: 0.7,
};

/** Softer spring for panels and popups. */
export const SPRING_SOFT: Transition = {
  type: "spring",
  stiffness: 300,
  damping: 28,
  mass: 0.9,
};

/** Popup entrance: scale up past the target then settle. */
export const POP_IN: Variants = {
  hidden: { opacity: 0, scale: 0.86, y: 14 },
  visible: { opacity: 1, scale: 1, y: 0, transition: SPRING_SOFT },
  exit: { opacity: 0, scale: 0.94, y: 8, transition: { duration: 0.14 } },
};

/** Staggered list entrance for HUD rows. */
export const STAGGER: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.045, delayChildren: 0.04 } },
};

export const STAGGER_ITEM: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: SPRING_SOFT },
};

/**
 * Interactive press feedback. Renders a motion wrapper that scales on hover
 * and compresses on tap; the click target and handler stay on whatever the
 * caller renders inside, so behaviour is untouched.
 *
 * The wrapper is a real box rather than `display: contents` — a contents box
 * generates no layout, so a transform on it would silently do nothing.
 */
export function Pressable({
  children,
  className,
  scale = 1.04,
  tapScale = 0.95,
  disabled = false,
}: {
  children: ReactNode;
  className?: string;
  scale?: number;
  tapScale?: number;
  disabled?: boolean;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className={cn("relative", className)}
      whileHover={reduced || disabled ? undefined : { scale }}
      whileTap={reduced || disabled ? undefined : { scale: tapScale }}
      transition={SPRING}
    >
      {children}
    </motion.div>
  );
}

/** Corporation-coloured confetti burst, fired from an element's centre. */
export function burstConfetti(
  origin: { x: number; y: number },
  colors: string[],
  reduced?: boolean | null,
) {
  if (reduced) return;
  const shared = {
    origin,
    colors,
    disableForReducedMotion: true,
    scalar: 0.9,
    zIndex: 200,
  } as const;

  void confetti({ ...shared, particleCount: 46, spread: 62, startVelocity: 34 });
  void confetti({
    ...shared,
    particleCount: 22,
    spread: 110,
    startVelocity: 22,
    decay: 0.92,
  });
}

/** Normalised viewport origin for an element, for confetti. */
export function originOf(el: Element | null) {
  if (!el) return { x: 0.5, y: 0.45 };
  const rect = el.getBoundingClientRect();
  return {
    x: (rect.left + rect.width / 2) / window.innerWidth,
    y: (rect.top + rect.height / 2) / window.innerHeight,
  };
}

/**
 * A value that floats up and fades, like the "+20" in the reference art.
 * Renders nothing once its lifetime is over.
 */
export function FloatingValue({
  label,
  tone = "default",
  className,
}: {
  label: string;
  tone?: "default" | "gain";
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.span
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.7 }}
      animate={
        reduced
          ? { opacity: 1 }
          : { opacity: [0, 1, 1, 0], y: [-2, -26, -34, -44], scale: [0.7, 1.12, 1, 0.96] }
      }
      transition={reduced ? { duration: 0 } : { duration: 1.5, times: [0, 0.18, 0.7, 1] }}
      className={cn(
        "pointer-events-none absolute left-1/2 top-0 z-30 -translate-x-1/2 whitespace-nowrap text-sm numeral-stroke",
        tone === "gain" ? "text-emerald-300" : "text-amber-200",
        className,
      )}
    >
      {label}
    </motion.span>
  );
}

/**
 * True once the component has mounted on the client. Entrance animations key
 * off this so the server-rendered markup and the first client render agree.
 */
export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

export { motion, useReducedMotion };
