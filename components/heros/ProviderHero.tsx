"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import * as m from "motion/react-m";
import { Users, ShieldCheck } from "lucide-react";

const GLOWS = [
  {
    className: "-top-40 -left-32 size-125 from-orange-500/12",
    duration: 12,
    delay: 0,
  },
  {
    className: "-bottom-40 -right-32 size-125 from-blue-500/12",
    duration: 14,
    delay: 2,
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

function ProviderHero() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <section className="relative isolate overflow-hidden pt-30 pb-20">
          {GLOWS.map(({ className, duration, delay }) => (
            <m.div
              key={className}
              aria-hidden
              className={`pointer-events-none absolute rounded-full bg-radial to-transparent to-70% blur-3xl ${className}`}
              animate={{
                scale: [1, 1.12, 1],
                opacity: [0.5, 0.85, 0.5],
              }}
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
            className="pointer-events-none absolute inset-0 size-full text-blue-500/6"
          >
            <defs>
              <pattern
                id="provider-hero-grid"
                width="44"
                height="44"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 44 0 L 0 0 0 44"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="0.5"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#provider-hero-grid)" />
          </svg>

          <div className="mian-container relative z-10">
            <m.div
              className="mx-auto flex max-w-4xl flex-col items-center gap-7 text-center"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              {/* Eyebrow */}
              <m.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15, duration: 0.5 }}
                className="inline-flex items-center gap-2 rounded-full border border-orange-500/20 bg-orange-500/5 px-4 py-2 text-xs font-semibold tracking-wide text-orange-600 dark:text-orange-400"
              >
                <Users className="size-3.5" />
                Travel Providers
                <span className="size-1 rounded-full bg-orange-500" />
                <span className="text-muted-foreground">Our Network</span>
              </m.div>

              <m.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.8, ease: EASE }}
                className="font-georgia text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl md:text-6xl lg:text-7xl"
              >
                Meet the people
                <br className="hidden sm:block" /> behind{" "}
                <span className="italic text-blue-600 dark:text-blue-400">
                  every trip.
                </span>
              </m.h1>

              <m.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35, duration: 0.7 }}
                className="max-w-xl text-sm leading-7 text-muted-foreground sm:text-base"
              >
                Discover trusted travel experts, passionate local guides, and
                reliable transport operators. Find the people who make every
                journey worth remembering.
              </m.p>

              <m.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45, duration: 0.6 }}
                className="flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400"
              >
                <ShieldCheck className="size-4" />
                Verified travel partners you can trust
              </m.div>
            </m.div>
          </div>
        </section>
      </MotionConfig>
    </LazyMotion>
  );
}

export default ProviderHero;
