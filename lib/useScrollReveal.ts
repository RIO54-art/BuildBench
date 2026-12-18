"use client";

import { useEffect, useRef } from "react";

/**
 * Custom hook for GSAP ScrollTrigger animations.
 * Dynamically imports GSAP + ScrollTrigger to avoid SSR issues.
 * Returns a ref to attach to the section container.
 */
export function useScrollReveal<T extends HTMLElement>(
  animation: (
    gsap: typeof import("gsap").gsap,
    ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger,
    container: T
  ) => void,
  deps: React.DependencyList = []
) {
  const containerRef = useRef<T>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Check prefers-reduced-motion
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let ctx: { revert: () => void } | null = null;

    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([gsapMod, scrollMod]) => {
        const gsap = gsapMod.gsap;
        const ScrollTrigger = scrollMod.ScrollTrigger;
        gsap.registerPlugin(ScrollTrigger);

        if (!containerRef.current) return;

        // Use GSAP context for clean cleanup
        ctx = gsap.context(() => {
          animation(gsap, ScrollTrigger, containerRef.current!);
        }, containerRef.current);
      }
    );

    return () => {
      if (ctx) ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return containerRef;
}
