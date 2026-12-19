'use client';
import { MotionConfig } from 'motion/react';

/** App-wide Motion settings: honour the OS "reduce motion" setting and use the brand easing everywhere. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </MotionConfig>
  );
}
