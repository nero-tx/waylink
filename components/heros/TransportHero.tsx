"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import * as m from "motion/react-m";

const STATS = [
  { value: "1,200+", label: "Routes" },
  { value: "98K+", label: "Bookings" },
  { value: "4.8★", label: "Avg Rating" },
  { value: "80+", label: "Countries" },
] as const;

const GLOWS = [
  {
    className: "-top-32 -right-32 w-125 h-125 from-blue-500/20",
    animate: { scale: [1, 1.12, 1], opacity: [0.7, 1, 0.7] },
    duration: 10,
    delay: 0,
  },
  {
    className: "-bottom-20 -left-20 w-96 h-96 from-sky-500/15",
    animate: { scale: [1, 1.1, 1] },
    duration: 12,
    delay: 2,
  },
  {
    className:
      "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 from-cyan-400/10",
    animate: { scale: [1, 1.2, 1] },
    duration: 8,
    delay: 1,
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

function TransportHero() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <section className="relative overflow-hidden pt-30 pb-16">
          {/* Ambient blue lighting */}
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

          {/* Background grid */}
          <svg
            aria-hidden
            className="absolute inset-0 h-full w-full opacity-[0.06] pointer-events-none"
          >
            <defs>
              <pattern
                id="transport-grid"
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

            <rect width="100%" height="100%" fill="url(#transport-grid)" />
          </svg>

          <div className="mian-container relative z-10">
            <m.div
              className="flex flex-col items-center gap-6 text-center"
              initial={{ y: 30 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              {/* Eyebrow */}
              <div className="flex items-center gap-3">
                <m.div
                  aria-hidden
                  className="h-px w-10 bg-linear-to-r from-transparent to-blue-500"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                />

                <span className="text-xs font-bold tracking-[0.22em] uppercase text-blue-600 dark:text-blue-400">
                  Transport
                </span>

                <m.div
                  aria-hidden
                  className="h-px w-10 bg-linear-to-l from-transparent to-blue-500"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                />
              </div>

              {/* Heading and description */}
              <div className="grid items-end gap-6 px-3 md:grid-cols-2 md:gap-12">
                <h1 className="max-w-3xl font-georgia text-4xl font-bold leading-[1.15] tracking-tight md:text-6xl lg:text-7xl">
                  Move the world
                  <span className="block italic bg-linear-to-r from-blue-500 via-sky-500 to-cyan-400 bg-clip-text text-transparent">
                    your way.
                  </span>
                </h1>

                <p className="ml-auto max-w-md text-sm leading-7 text-muted-foreground md:text-base">
                  From flights and trains to ferries and private transfers,
                  discover seamless ways to reach your next destination.
                </p>
              </div>

              {/* Statistics */}
              <m.ul
                className="mt-2 flex flex-wrap items-center justify-center gap-4"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5 }}
              >
                {STATS.map(({ value, label }) => (
                  <li key={label} className="flex items-center gap-2">
                    <span className="font-georgia text-xl font-extrabold text-blue-600 dark:text-blue-400">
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

export default TransportHero;
