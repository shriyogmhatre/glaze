"use client";

import { useEffect, useRef, type HTMLAttributes, type ReactNode } from "react";
import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import * as m from "motion/react-m";

const loadFeatures = () =>
  import("./motion-features").then((module) => module.default);
const ease = [0.22, 1, 0.36, 1] as const;

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

/** Progressive enhancement: server-rendered content is always visible. */
export function Reveal({
  as: Tag = "div",
  delay = 0,
  children,
  ...props
}: HTMLAttributes<HTMLElement> & {
  as?: "div" | "section" | "article";
  delay?: number;
}) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || !window.IntersectionObserver || !element.animate) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches) return;
    let animation: Animation | undefined;
    const finish = () => animation?.cancel();
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        if (preference.matches || element.contains(document.activeElement))
          return;
        // Keep interactive targets stationary: cancelling a translated reveal
        // on focus can otherwise move a button between pointer-down and -up.
        const interactive = element.querySelector(
          "a, button, input, select, textarea, [tabindex]",
        );
        animation = element.animate(
          [
            {
              opacity: 0,
              transform: interactive ? "none" : "translateY(20px)",
            },
            { opacity: 1, transform: "none" },
          ],
          {
            duration: 650,
            delay: Math.min(Math.max(delay, 0), 240),
            easing: "cubic-bezier(.22,1,.36,1)",
            fill: "backwards",
          },
        );
      },
      { threshold: 0.08 },
    );
    observer.observe(element);
    element.addEventListener("focusin", finish);
    preference.addEventListener("change", finish);
    return () => {
      observer.disconnect();
      finish();
      element.removeEventListener("focusin", finish);
      preference.removeEventListener("change", finish);
    };
  }, [delay]);
  return (
    <Tag
      {...props}
      ref={(element) => {
        ref.current = element;
      }}
      data-reveal=""
    >
      {children}
    </Tag>
  );
}

export function Crossfade({
  value,
  children,
  className = "",
  announce = false,
}: {
  value: string | number;
  children: ReactNode;
  className?: string;
  announce?: boolean;
}) {
  return (
    <div
      className={`grid ${className}`}
      aria-live={announce ? "polite" : undefined}
      aria-atomic={announce ? true : undefined}
    >
      <AnimatePresence initial={false}>
        <CrossfadeItem key={value}>{children}</CrossfadeItem>
      </AnimatePresence>
    </div>
  );
}

function CrossfadeItem({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const present = useIsPresent();
  return (
    <m.div
      aria-hidden={!present}
      className="col-start-1 row-start-1"
      initial={{ opacity: 0, y: reduce ? 0 : 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reduce ? 0 : -8 }}
      transition={{ duration: reduce ? 0 : 0.45, ease }}
    >
      {children}
    </m.div>
  );
}

export function HeroBackdrop({
  value,
  background,
}: {
  value: number;
  background: string;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <AnimatePresence initial={false}>
        <m.div
          key={value}
          className="absolute inset-0"
          style={{ background }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 1 }}
        />
      </AnimatePresence>
    </div>
  );
}

export function AccordionPanel({
  open,
  id,
  children,
}: {
  open: boolean;
  id: string;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <m.div
      id={id}
      aria-hidden={!open}
      inert={!open}
      initial={false}
      animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
      transition={{ duration: reduce ? 0 : 0.32, ease }}
      className="overflow-hidden"
    >
      {children}
    </m.div>
  );
}
