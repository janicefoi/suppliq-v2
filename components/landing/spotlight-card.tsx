"use client";

import { useRef, useState, type ReactNode } from "react";

/**
 * A card that lights up under the cursor.
 *
 * The glow is drawn from the pointer's position inside the card rather than
 * from a fixed origin, so moving across a grid of these feels like one surface
 * reacting rather than several boxes toggling a hover state.
 */
export function SpotlightCard({
  children,
  className = "",
  glow = "59,130,246",
}: {
  children: ReactNode;
  className?: string;
  glow?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  return (
    <div
      ref={ref}
      onMouseMove={(e) => {
        const rect = ref.current?.getBoundingClientRect();
        if (!rect) return;
        setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      onMouseLeave={() => setPos(null)}
      className={`group relative isolate overflow-hidden transition-all duration-300 ${className}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 transition-opacity duration-300"
        style={{
          opacity: pos ? 1 : 0,
          background: pos
            ? `radial-gradient(400px circle at ${pos.x}px ${pos.y}px, rgba(${glow},0.09), transparent 62%)`
            : undefined,
        }}
      />
      {children}
    </div>
  );
}
