import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const BUBBLE_COLORS = [
  'rgba(248, 221, 229, 0.85)',
  'rgba(255, 255, 255, 0.88)',
  'rgba(217, 108, 145, 0.25)',
  'rgba(255, 249, 242, 0.7)',
];

const MAX_ACTIVE_BUBBLES = 18;

export default function ClickBubbles() {
  const [bubbles, setBubbles] = useState([]);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion) return undefined;

    const isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;

    const handlePointerDown = (event) => {
      const x = event.clientX;
      const y = event.clientY;
      if (typeof x !== 'number' || typeof y !== 'number') return;

      const count = isCoarsePointer ? 3 : 5;
      const now = Date.now();
      const spawned = Array.from({ length: count }).map((_, i) => {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.7;
        const radius = 14 + Math.random() * 24;
        return {
          id: `${now}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          x: x + Math.cos(angle) * (6 + Math.random() * 8),
          y: y + Math.sin(angle) * (6 + Math.random() * 8),
          driftX: Math.cos(angle) * radius,
          driftY: -22 - Math.random() * 26,
          size: 7 + Math.random() * 10,
          color: BUBBLE_COLORS[i % BUBBLE_COLORS.length],
        };
      });

      setBubbles((prev) => [...prev.slice(-(MAX_ACTIVE_BUBBLES - count)), ...spawned]);

      setTimeout(() => {
        const ids = new Set(spawned.map((b) => b.id));
        setBubbles((prev) => prev.filter((b) => !ids.has(b.id)));
      }, 800);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, [prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
    >
      <AnimatePresence>
        {bubbles.map((bubble) => (
          <motion.span
            key={bubble.id}
            initial={{
              opacity: 0.9,
              scale: 0.35,
              x: bubble.x - bubble.size / 2,
              y: bubble.y - bubble.size / 2,
            }}
            animate={{
              opacity: 0,
              scale: 1.15,
              x: bubble.x + bubble.driftX - bubble.size / 2,
              y: bubble.y + bubble.driftY - bubble.size / 2,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            style={{
              width: bubble.size,
              height: bubble.size,
              backgroundColor: bubble.color,
            }}
            className="absolute rounded-full border border-[#D96C91]/35 shadow-sm backdrop-blur-[1px]"
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
