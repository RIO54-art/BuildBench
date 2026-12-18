"use client";

import React, { useEffect, useRef, useState } from "react";

interface IntroAnimationProps {
  onComplete: () => void;
}

// SVG cursor icon component
function CursorIcon({
  color,
  size = 28,
}: {
  color: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      stroke="#fff"
      strokeWidth="1"
      style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.25))" }}
    >
      <path d="M4 2l16 10-7 1-4 7z" />
    </svg>
  );
}

export default function IntroAnimation({ onComplete }: IntroAnimationProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const cursor1Ref = useRef<HTMLDivElement>(null);
  const cursor2Ref = useRef<HTMLDivElement>(null);
  const cursor3Ref = useRef<HTMLDivElement>(null);
  const cursor4Ref = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const headline1Ref = useRef<HTMLDivElement>(null);
  const headline2Ref = useRef<HTMLDivElement>(null);
  const headline3Ref = useRef<HTMLDivElement>(null);
  const card1Ref = useRef<HTMLDivElement>(null);
  const card2Ref = useRef<HTMLDivElement>(null);
  const card3Ref = useRef<HTMLDivElement>(null);
  const card4Ref = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const lineH1Ref = useRef<SVGLineElement>(null);
  const lineV1Ref = useRef<SVGLineElement>(null);
  const lineH2Ref = useRef<SVGLineElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    // Check session storage
    if (typeof sessionStorage !== "undefined") {
      if (sessionStorage.getItem("bb_intro_shown") === "true") {
        onComplete();
        return;
      }
    }

    // Respect prefers-reduced-motion
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.setItem("bb_intro_shown", "true");
      }
      onComplete();
      return;
    }

    // Load GSAP dynamically to avoid SSR issues
    import("gsap").then(({ gsap }) => {
      const isMobile = window.innerWidth < 768;

      const complete = () => {
        if (typeof sessionStorage !== "undefined") {
          sessionStorage.setItem("bb_intro_shown", "true");
        }
        // Fade out the overlay
        gsap.to(overlayRef.current, {
          opacity: 0,
          duration: 0.5,
          ease: "power2.inOut",
          onComplete: () => {
            setVisible(false);
            onComplete();
          },
        });
      };

      if (isMobile) {
        // Mobile: simple logo appear + fade
        const tl = gsap.timeline({ onComplete: complete });
        tlRef.current = tl;

        tl.from(logoRef.current, {
          scale: 0.6,
          opacity: 0,
          duration: 0.6,
          ease: "back.out(1.7)",
        })
          .from(
            [headline1Ref.current, headline2Ref.current, headline3Ref.current],
            {
              y: 20,
              opacity: 0,
              stagger: 0.15,
              duration: 0.4,
              ease: "power3.out",
            },
            "-=0.2"
          )
          .to({}, { duration: 0.8 })
          .to(overlayRef.current, {
            opacity: 0,
            duration: 0.5,
            ease: "power2.inOut",
            onComplete: () => {
              setVisible(false);
              onComplete();
            },
          });

        return;
      }

      // --- DESKTOP: Full cinematic intro ---
      const W = window.innerWidth;
      const H = window.innerHeight;

      // Helper: set initial positions (clean vertical entry from top/bottom margins)
      const cursors = [
        cursor1Ref.current,
        cursor2Ref.current,
        cursor3Ref.current,
        cursor4Ref.current,
      ];
      // Off-screen initial positions: vertical alignment without horizontal darting
      const offScreenPositions = [
        { x: W * 0.25, y: -60 },
        { x: W * 0.50, y: -60 },
        { x: W * 0.75, y: -60 },
        { x: W * 0.40, y: H + 60 },
      ];
      // On-screen targets for scene 1 (purposeful, stable inspection points)
      const onScreenPositions = [
        { x: W * 0.25, y: H * 0.35 },
        { x: W * 0.50, y: H * 0.25 },
        { x: W * 0.75, y: H * 0.35 },
        { x: W * 0.40, y: H * 0.65 },
      ];

      cursors.forEach((c, i) => {
        if (c) {
          gsap.set(c, {
            x: offScreenPositions[i].x,
            y: offScreenPositions[i].y,
            opacity: 0,
          });
        }
      });

      // Initial hide of content elements
      gsap.set(
        [
          logoRef.current,
          headline1Ref.current,
          headline2Ref.current,
          headline3Ref.current,
          photoRef.current,
          tagRef.current,
        ],
        { opacity: 0, y: 0 }
      );

      gsap.set(
        [card1Ref.current, card2Ref.current, card3Ref.current, card4Ref.current],
        { opacity: 0, y: 40, scale: 0.92 }
      );

      // SVG lines start collapsed
      if (lineH1Ref.current) {
        lineH1Ref.current.style.strokeDasharray = "400";
        lineH1Ref.current.style.strokeDashoffset = "400";
      }
      if (lineV1Ref.current) {
        lineV1Ref.current.style.strokeDasharray = "300";
        lineV1Ref.current.style.strokeDashoffset = "300";
      }
      if (lineH2Ref.current) {
        lineH2Ref.current.style.strokeDasharray = "250";
        lineH2Ref.current.style.strokeDashoffset = "250";
      }

      const tl = gsap.timeline({ onComplete: complete });
      tlRef.current = tl;

      // ─── SCENE 1: CURSORS ARRIVE (0 → 1.4s) ───
      tl
        // Cursors fly in from edges
        .to(cursor1Ref.current, {
          x: onScreenPositions[0].x,
          y: onScreenPositions[0].y,
          opacity: 1,
          duration: 0.7,
          ease: "power3.out",
        })
        .to(
          cursor2Ref.current,
          {
            x: onScreenPositions[1].x,
            y: onScreenPositions[1].y,
            opacity: 1,
            duration: 0.65,
            ease: "power3.out",
          },
          "-=0.5"
        )
        .to(
          cursor3Ref.current,
          {
            x: onScreenPositions[2].x,
            y: onScreenPositions[2].y,
            opacity: 1,
            duration: 0.6,
            ease: "power3.out",
          },
          "-=0.4"
        )
        .to(
          cursor4Ref.current,
          {
            x: onScreenPositions[3].x,
            y: onScreenPositions[3].y,
            opacity: 1,
            duration: 0.55,
            ease: "power3.out",
          },
          "-=0.4"
        )
        // SVG lines draw themselves
        .to(
          lineH1Ref.current,
          { strokeDashoffset: 0, duration: 0.6, ease: "power2.inOut" },
          "-=0.3"
        )
        .to(
          lineV1Ref.current,
          { strokeDashoffset: 0, duration: 0.5, ease: "power2.inOut" },
          "-=0.4"
        )
        .to(
          lineH2Ref.current,
          { strokeDashoffset: 0, duration: 0.5, ease: "power2.inOut" },
          "-=0.3"
        )

        // ─── SCENE 2: ASSEMBLY (1.4s → 3.6s) ───
        // Cursor 1 moves toward logo area
        .to(
          cursor1Ref.current,
          {
            x: W * 0.42,
            y: H * 0.4,
            duration: 0.6,
            ease: "power2.inOut",
          },
          "+=0.1"
        )
        // Logo pops in (cursor "clicks" it)
        .to(
          logoRef.current,
          {
            opacity: 1,
            scale: 1,
            duration: 0.5,
            ease: "back.out(1.7)",
          },
          "-=0.1"
        )
        // Cursor 1 bounces (simulates click)
        .to(
          cursor1Ref.current,
          { scale: 0.85, duration: 0.08, yoyo: true, repeat: 1 },
          "-=0.1"
        )

        // Headline lines stagger in
        .to(
          headline1Ref.current,
          { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" },
          "+=0.05"
        )
        .to(
          headline2Ref.current,
          { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" },
          "-=0.2"
        )
        .to(
          headline3Ref.current,
          { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" },
          "-=0.2"
        )

        // Cursor 3 moves toward photo area
        .to(
          cursor3Ref.current,
          { x: W * 0.73, y: H * 0.42, duration: 0.5, ease: "power2.inOut" },
          "-=0.2"
        )
        // Photo reveals vertically with scale-up (no horizontal slide)
        .fromTo(
          photoRef.current,
          { opacity: 0, y: 24, scale: 0.95 },
          { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "power2.out" },
          "-=0.1"
        )

        // Tag floats in
        .to(
          tagRef.current,
          { opacity: 1, duration: 0.3, ease: "power2.out" },
          "-=0.2"
        )

        // Cursors 2 & 4 move toward card areas
        .to(
          cursor2Ref.current,
          { x: W * 0.22, y: H * 0.72, duration: 0.5, ease: "power2.inOut" },
          "-=0.3"
        )
        .to(
          cursor4Ref.current,
          { x: W * 0.65, y: H * 0.72, duration: 0.5, ease: "power2.inOut" },
          "-=0.4"
        )

        // Cards fly up and in, staggered
        .to(
          [card1Ref.current, card2Ref.current],
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.45,
            stagger: 0.1,
            ease: "back.out(1.5)",
          },
          "-=0.1"
        )
        .to(
          cursor2Ref.current,
          { scale: 0.85, duration: 0.08, yoyo: true, repeat: 1 },
          "-=0.05"
        )
        .to(
          [card3Ref.current, card4Ref.current],
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.45,
            stagger: 0.1,
            ease: "back.out(1.5)",
          },
          "-=0.2"
        )
        .to(
          cursor4Ref.current,
          { scale: 0.85, duration: 0.08, yoyo: true, repeat: 1 },
          "-=0.05"
        )

        // ─── SCENE 3: COMPLETION (3.6s → 5.0s) ───
        // Cursors gently fade out with smooth vertical release (no horizontal darting)
        .to(
          cursor1Ref.current,
          { y: "-=25", opacity: 0, duration: 0.5, ease: "power2.in" },
          "+=0.15"
        )
        .to(
          cursor2Ref.current,
          { y: "-=25", opacity: 0, duration: 0.5, ease: "power2.in" },
          "-=0.35"
        )
        .to(
          cursor3Ref.current,
          { y: "-=25", opacity: 0, duration: 0.5, ease: "power2.in" },
          "-=0.35"
        )
        .to(
          cursor4Ref.current,
          { y: "+=25", opacity: 0, duration: 0.5, ease: "power2.in" },
          "-=0.35"
        )
        // Brief pause, then overlay fades
        .to({}, { duration: 0.3 });

      // Show skip button after a short delay
      if (skipRef.current) {
        gsap.to(skipRef.current, {
          opacity: 1,
          duration: 0.4,
          delay: 0.6,
          ease: "power2.out",
        });
      }
    });

    return () => {
      if (tlRef.current) {
        tlRef.current.kill();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSkip = () => {
    if (tlRef.current) {
      tlRef.current.kill();
    }
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem("bb_intro_shown", "true");
    }
    if (overlayRef.current) {
      import("gsap").then(({ gsap }) => {
        gsap.to(overlayRef.current, {
          opacity: 0,
          duration: 0.35,
          ease: "power2.inOut",
          onComplete: () => {
            setVisible(false);
            onComplete();
          },
        });
      });
    } else {
      setVisible(false);
      onComplete();
    }
  };

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[9999] bg-[#f8faf7] blueprint-grid flex flex-col items-center justify-center overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Skip button — visible immediately and fully clickable */}
      <button
        ref={skipRef}
        onClick={handleSkip}
        className="fixed top-5 right-5 z-[10000] px-4 py-2 rounded-full bg-white border-2 border-black text-xs font-bold font-mono shadow-brutal hover:bg-[#ccff00] transition-all cursor-pointer flex items-center space-x-1.5"
        style={{ opacity: 1 }}
        aria-label="Skip intro animation"
      >
        <span>Skip Intro</span>
        <span>→</span>
      </button>

      {/* SVG decorative technical lines */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ overflow: "visible" }}
      >
        {/* Horizontal line across center-left */}
        <line
          ref={lineH1Ref}
          x1="0"
          y1="38%"
          x2="42%"
          y2="38%"
          stroke="#ccff00"
          strokeWidth="1.5"
          opacity="0.7"
        />
        {/* Vertical accent line */}
        <line
          ref={lineV1Ref}
          x1="42%"
          y1="10%"
          x2="42%"
          y2="90%"
          stroke="#000"
          strokeWidth="0.75"
          opacity="0.12"
        />
        {/* Horizontal line bottom */}
        <line
          ref={lineH2Ref}
          x1="30%"
          y1="78%"
          x2="80%"
          y2="78%"
          stroke="#000"
          strokeWidth="0.75"
          opacity="0.15"
        />
      </svg>

      {/* Corner coordinate labels */}
      <div className="absolute top-4 left-4 text-[9px] font-mono text-zinc-400 select-none">
        REF: BB-INTRO // 2026
      </div>
      <div className="absolute bottom-4 right-4 text-[9px] font-mono text-zinc-400 select-none">
        SYS: INITIALIZING...
      </div>

      {/* Main centered composition */}
      <div className="relative flex flex-col items-center w-full max-w-3xl px-8 md:px-12 text-center space-y-5">
        {/* Logo */}
        <div ref={logoRef} className="flex items-center space-x-3 mb-2">
          <svg width="56" height="56" viewBox="0 0 36 36" className="w-10 h-10 md:w-14 md:h-14">
            <polygon
              points="18,3 32,11 18,19 4,11"
              fill="#ccff00"
              stroke="#0a0c0a"
              strokeWidth="2.5"
            />
            <polygon
              points="4,11 18,19 18,33 4,25"
              fill="#0a0c0a"
              stroke="#0a0c0a"
              strokeWidth="2.5"
            />
            <polygon
              points="18,19 32,11 32,25 18,33"
              fill="#ffffff"
              stroke="#0a0c0a"
              strokeWidth="2.5"
            />
            <circle cx="18" cy="19" r="2.5" fill="#ccff00" />
          </svg>
          <div className="text-left">
            <span className="block text-2xl md:text-3xl font-black tracking-tight text-black leading-none">
              BuildBench
            </span>
            <span className="block text-[11px] font-mono text-zinc-500 tracking-tight mt-0.5">
              From Idea to Reality.
            </span>
          </div>
        </div>

        {/* Staggered headline */}
        <div className="space-y-1 md:space-y-0.5">
          <div
            ref={headline1Ref}
            className="text-5xl md:text-7xl font-black tracking-tight text-black leading-none"
          >
            BUILD.
          </div>
          <div
            ref={headline2Ref}
            className="text-5xl md:text-7xl font-black tracking-tight text-black leading-none"
          >
            EXPERIMENT.
          </div>
          <div
            ref={headline3Ref}
            className="text-5xl md:text-7xl font-black tracking-tight text-[#84cc16] leading-none"
          >
            CREATE.
          </div>
        </div>

        {/* Hero Photo teaser */}
        <div
          ref={photoRef}
          className="hidden md:block absolute right-[-180px] top-[-60px] w-56 rounded-xl overflow-hidden border-2 border-black shadow-brutal"
        >
          <img
            src="/assets/hero/hero_workbench.jpg"
            alt="Engineering workbench"
            className="w-full h-36 object-cover"
          />
          <div ref={tagRef} className="absolute top-2 left-2 bg-white/95 border border-black px-2 py-1 rounded-lg text-[9px] font-mono font-bold text-black shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-[#84cc16] inline-block mr-1" />
            Arduino UNO
          </div>
        </div>

        {/* Discovery cards preview (mini) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 w-full max-w-xl mt-2">
          {[
            { ref: card1Ref, label: "HAVE COMPONENTS", img: "/assets/discovery/have_components.jpg" },
            { ref: card2Ref, label: "WANT TO BUILD", img: "/assets/discovery/want_to_build.jpg" },
            { ref: card3Ref, label: "EXPLORE PROJECTS", img: "/assets/discovery/explore_projects.jpg" },
            { ref: card4Ref, label: "EXPLORE COMPONENTS", img: "/assets/discovery/explore_components.jpg" },
          ].map((card, i) => (
            <div
              key={i}
              ref={card.ref}
              className="rounded-xl border border-black bg-white shadow-brutal-sm overflow-hidden"
            >
              <img
                src={card.img}
                alt={card.label}
                className="w-full h-14 object-cover"
              />
              <div className="px-1.5 py-1 text-[8px] font-mono font-black text-black uppercase tracking-tight leading-tight">
                {card.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Animated SVG cursor decorations (non-interactive, decorative only) */}
      <div
        ref={cursor1Ref}
        className="absolute top-0 left-0 pointer-events-none z-50 opacity-0"
        style={{ transform: "translate(25vw, -60px)" }}
      >
        <CursorIcon color="#ccff00" size={30} />
        <div className="absolute top-8 left-2 text-[8px] font-mono bg-black text-white px-1.5 py-0.5 rounded whitespace-nowrap">
          Engineer_01
        </div>
      </div>

      <div
        ref={cursor2Ref}
        className="absolute top-0 left-0 pointer-events-none z-50 opacity-0"
        style={{ transform: "translate(50vw, -60px)" }}
      >
        <CursorIcon color="#6366f1" size={28} />
        <div className="absolute top-8 left-2 text-[8px] font-mono bg-black text-white px-1.5 py-0.5 rounded whitespace-nowrap">
          Engineer_02
        </div>
      </div>

      <div
        ref={cursor3Ref}
        className="absolute top-0 left-0 pointer-events-none z-50 opacity-0"
        style={{ transform: "translate(75vw, -60px)" }}
      >
        <CursorIcon color="#f59e0b" size={26} />
        <div className="absolute top-8 left-2 text-[8px] font-mono bg-black text-white px-1.5 py-0.5 rounded whitespace-nowrap">
          Engineer_03
        </div>
      </div>

      <div
        ref={cursor4Ref}
        className="absolute top-0 left-0 pointer-events-none z-50 opacity-0"
        style={{ transform: "translate(40vw, calc(100vh + 60px))" }}
      >
        <CursorIcon color="#ec4899" size={26} />
        <div className="absolute top-8 left-2 text-[8px] font-mono bg-black text-white px-1.5 py-0.5 rounded whitespace-nowrap">
          Engineer_04
        </div>
      </div>
    </div>
  );
}
