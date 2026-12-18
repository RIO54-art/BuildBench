"use client";

import React, { useEffect } from "react";

export default function ScrollRevealProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Respect reduced motion
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    // Mark body as ready for progressive scroll animations
    document.body.classList.add("js-scroll-ready");

    const initObserver = () => {
      const elements = document.querySelectorAll(".bb-reveal");

      // Auto-reveal elements already visible in viewport immediately
      elements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          el.classList.add("bb-revealed");
        }
      });

      // Safety fallback: reveal everything after 1200ms to guarantee zero content blockage
      const safetyTimer = setTimeout(() => {
        document.querySelectorAll(".bb-reveal").forEach((el) => {
          el.classList.add("bb-revealed");
        });
      }, 1200);

      if (!("IntersectionObserver" in window)) {
        document.querySelectorAll(".bb-reveal").forEach((el) => {
          el.classList.add("bb-revealed");
        });
        return () => clearTimeout(safetyTimer);
      }

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("bb-revealed");
              observer.unobserve(entry.target);
            }
          });
        },
        {
          rootMargin: "0px 0px -40px 0px",
          threshold: 0.05,
        }
      );

      elements.forEach((el) => observer.observe(el));

      return () => {
        clearTimeout(safetyTimer);
        observer.disconnect();
      };
    };

    const cleanup = initObserver();

    return () => {
      cleanup?.();
      document.body.classList.remove("js-scroll-ready");
    };
  }, []);

  return <>{children}</>;
}
