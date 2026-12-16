'use client';
// Built on motion-primitives' Cursor: one pink arrow, shown over any white block ([data-card]).
// A single page-level cursor is used because blocks sit inside a moving slider, where a
// per-block fixed cursor would be positioned against the moving row instead of the screen.
import { AnimatePresence, motion, useMotionValue } from 'motion/react';
import { useEffect, useState } from 'react';

export function CardCursor() {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    document.documentElement.classList.add('card-cursor');
    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const t = e.target as Element | null;
      setVisible(!!t?.closest?.('[data-card]'));
    };
    const leave = () => setVisible(false);
    window.addEventListener('pointermove', move);
    document.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
    };
  }, [x, y]);

  return (
    <motion.div className="pointer-events-none fixed left-0 top-0 z-50" style={{ x, y, translateX: '-3px', translateY: '-3px' }} aria-hidden>
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.3, opacity: 0 }}
            transition={{ ease: 'easeInOut', duration: 0.15 }}
          >
            <svg width={24} height={28} viewBox="0 0 26 31" fill="none">
              <path fill="#FF48B0" stroke="#fff" strokeWidth={2} strokeLinecap="square" fillRule="evenodd" clipRule="evenodd"
                d="M21.993 14.425 2.549 2.935l4.444 23.108 4.653-10.002z" />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
