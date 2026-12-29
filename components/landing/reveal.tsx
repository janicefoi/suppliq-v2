"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Direction = "up" | "left" | "right" | "scale" | "blur";

const HIDDEN: Record<Direction, string> = {
  up:    "opacity-0 translate-y-8",
  left:  "opacity-0 -translate-x-8",
  right: "opacity-0 translate-x-8",
  scale: "opacity-0 scale-95",
  blur:  "opacity-0 blur-sm translate-y-4",
};

/**
 * Scroll reveal with a few entrance directions, so a long page does not use
 * the same single motion from top to bottom.
 *
 * Starts visible and only hides itself once the observer is attached, which
 * means the content is in the server HTML and stays readable if JavaScript
 * never arrives. Hiding first and revealing on load would leave a blank page
 * in that case.
 */
export function Reveal({
  children,
  direction = "up",
  delay = 0,
  duration = 700,
  className = "",
  once = true,
}: {
  children: ReactNode;
  direction?: Direction;
  delay?: number;
  duration?: number;
  className?: string;
  once?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "hidden" | "shown">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setState("shown");
      return;
    }

    setState("hidden");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("shown");
          if (once) io.disconnect();
        } else if (!once) {
          setState("hidden");
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [once]);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms`, transitionDuration: `${duration}ms` }}
      className={`transition-all ease-out motion-reduce:transition-none ${
        state === "hidden" ? HIDDEN[direction] : "opacity-100 translate-x-0 translate-y-0 scale-100 blur-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}
