"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import * as m from "motion/react-m";

const STATS = [
  { value: "4,800+", label: "Experiences", accent: "#FF6B35" },
  { value: "120+", label: "Destinations", accent: "#845EF7" },
  { value: "4.9★", label: "Avg Rating", accent: "#00C9A7" },
  { value: "98K+", label: "Travellers", accent: "#3B9EFF" },
] as const;

const GLOWS = [
  {
    className: "-top-32 -right-32 w-125 h-125 from-orange-3/20",
    animate: { scale: [1, 1.12, 1], opacity: [0.7, 1, 0.7] },
    duration: 10,
    delay: 0,
  },
  {
    className: "-bottom-20 -left-20 w-96 h-96 from-purple-500/10",
    animate: { scale: [1, 1.1, 1] },
    duration: 12,
    delay: 2,
  },
  {
    className:
      "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 from-green-1/10",
    animate: { scale: [1, 1.2, 1] },
    duration: 8,
    delay: 1,
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

export function ExperienceHero() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <section className="pt-30 pb-16 relative overflow-hidden">
          {GLOWS.map(({ className, animate, duration, delay }) => (
            <m.div
              key={className}
              aria-hidden
              className={`absolute rounded-full pointer-events-none bg-radial to-transparent to-70% ${className}`}
              animate={animate}
              transition={{
                duration,
                delay,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          ))}

          <svg
            aria-hidden
            className="absolute inset-0 w-full h-full opacity-[0.06] pointer-events-none"
          >
            <defs>
              <pattern
                id="exp-grid"
                width="40"
                height="40"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="0.5"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#exp-grid)" />
          </svg>

          <div className="mian-container relative z-10">
            <m.div
              className="flex flex-col items-center text-center gap-6"
              initial={{ y: 30 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              <div className="flex items-center gap-3">
                <m.div
                  aria-hidden
                  className="h-px w-10 bg-linear-to-r from-transparent to-orange-3"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                />
                <span className="text-xs font-bold tracking-[0.22em] uppercase text-orange-3">
                  Experiences
                </span>
                <m.div
                  aria-hidden
                  className="h-px w-10 bg-linear-to-l from-transparent to-orange-3"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                />
              </div>

              <div className="grid items-end gap-6 md:grid-cols-2 md:gap-12 px-3">
                <h1 className="max-w-3xl font-georgia text-4xl font-bold leading-[1.15] tracking-tight md:text-6xl lg:text-7xl">
                  The world is better
                  <span className="block italic text-orange-500">
                    when experienced.
                  </span>
                </h1>

                <p className="ml-auto max-w-md text-sm leading-7 text-muted-foreground md:text-base">
                  Discover extraordinary places, meet local storytellers, and
                  find experiences worth remembering.
                </p>
              </div>

              <m.ul
                className="flex items-center gap-4 flex-wrap justify-center mt-2"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5 }}
              >
                {STATS.map(({ value, label, accent }) => (
                  <li key={label} className="flex items-center gap-2">
                    <span
                      className="text-xl font-extrabold font-georgia"
                      style={{ color: accent }}
                    >
                      {value}
                    </span>
                    <span className="text-xs text-gray-light">{label}</span>
                  </li>
                ))}
              </m.ul>
            </m.div>
          </div>
        </section>
      </MotionConfig>
    </LazyMotion>
  );
}
