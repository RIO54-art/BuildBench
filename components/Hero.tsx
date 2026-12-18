"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Search,
  ArrowRight,
} from "lucide-react";

interface HeroProps {
  onSearchSubmit: (query: string) => void;
  onStartBuilding: () => void;
}

export default function Hero({ onSearchSubmit, onStartBuilding }: HeroProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [imageError, setImageError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onSearchSubmit(searchQuery.trim());
    }
  };

  return (
    <section className="relative pt-24 pb-12 md:pt-32 md:pb-16 bg-[#f8faf7] blueprint-grid border-b border-black/10 overflow-hidden">
      {/* Background technical accents — static and crisp */}
      <div className="absolute top-12 left-10 text-[10px] font-mono text-zinc-400 select-none hidden lg:block">
        REF: BB-SPEC-2026 {"// "}GRID 28x28
      </div>
      <div className="absolute top-12 right-12 text-[10px] font-mono text-zinc-400 select-none hidden lg:block">
        SYS_STATUS: ONLINE [240MHz]
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Bold Typography & Search */}
          <div className="lg:col-span-6 space-y-6 text-left">
            {/* Engineering pill badge */}
            <div className="bb-reveal inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white border border-black/80 shadow-[1.5px_1.5px_0px_0px_#0a0c0a] hover:shadow-brutal transition-all">
              <span className="text-[11px] font-mono font-bold tracking-wider text-black uppercase">
                ENGINEERING • INNOVATION • CREATIVITY
              </span>
              <span className="text-[#a3e635] font-black tracking-tighter">{"///////"}</span>
            </div>

            {/* Main Editorial Heading — Stable, Solid, Bold */}
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight text-ink-pure leading-[0.98]">
              <span className="bb-reveal block">
                BUILD.
              </span>
              <span className="bb-reveal bb-delay-1 block">
                EXPERIMENT.
              </span>
              <span className="bb-reveal bb-delay-2 block text-[#84cc16] drop-shadow-sm">
                CREATE.
              </span>
            </h1>

            {/* Supporting Text */}
            <p className="bb-reveal bb-delay-2 text-base sm:text-lg text-zinc-700 max-w-xl font-normal leading-relaxed">
              One place to discover engineering projects, explore components, experiment
              with designs and turn ideas into reality.
            </p>

            {/* Large Search Bar */}
            <div className="bb-reveal bb-delay-3 pt-1 max-w-xl">
              <form onSubmit={handleSubmit} className="relative">
                <div className="relative flex items-center bg-white border-2 border-black rounded-full px-4 py-2 shadow-brutal focus-within:shadow-[4px_4px_0px_0px_#ccff00] transition-all">
                  <Search className="w-5 h-5 text-zinc-600 mr-2 flex-shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="What do you want to build or explore?"
                    className="w-full bg-transparent text-sm sm:text-base text-zinc-900 placeholder-zinc-400 focus:outline-none font-medium"
                  />
                  <button
                    type="submit"
                    className="w-9 h-9 rounded-full bg-[#ccff00] hover:bg-[#bbf43c] text-black border border-black flex items-center justify-center font-black transition-transform active:scale-95 flex-shrink-0 ml-2 shadow-sm"
                    aria-label="Search"
                  >
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>
              </form>
            </div>

            {/* Action Buttons — Subtle Vertical Hover Elevation */}
            <div className="bb-reveal bb-delay-4 pt-2 flex flex-wrap items-center gap-3">
              <Link
                href="/projects"
                className="px-6 py-2.5 rounded-full bg-black text-white hover:bg-zinc-800 font-bold text-xs sm:text-sm tracking-wide transition-all shadow-brutal hover:shadow-brutal-lg hover:-translate-y-0.5 active:translate-y-0 flex items-center space-x-2"
              >
                <span>Explore Projects</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>

              <button
                type="button"
                onClick={onStartBuilding}
                className="px-6 py-2.5 rounded-full bg-white text-black hover:bg-zinc-50 border border-black font-bold text-xs sm:text-sm tracking-wide transition-all shadow-[2px_2px_0px_0px_#000] hover:shadow-brutal hover:-translate-y-0.5 active:translate-y-0 flex items-center space-x-2"
              >
                <span>Start Building</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right Column: Hero Engineering Photography & Industrial Badge */}
          <div className="bb-reveal bb-delay-3 lg:col-span-6 relative">
            <div className="relative mx-auto max-w-lg lg:max-w-none">
              {/* Outer Card with Thin Black Border, Clip-Path and Solid Shadow */}
              <div className="clip-reveal relative rounded-2xl bg-white border-2 border-black p-2.5 shadow-brutal-lg overflow-hidden group hover:shadow-[6px_6px_0px_0px_#0a0c0a] hover:-translate-y-1 transition-all duration-300">
                {/* Hero Composite Photo */}
                <div className="relative w-full h-[320px] sm:h-[390px] rounded-xl overflow-hidden bg-zinc-100 border border-black/15 flex items-center justify-center">
                  {!imageError ? (
                    <img
                      src="/assets/hero/hero_workbench.jpg"
                      alt="Engineering Prototyping Workbench with Arduino Uno, sensors, and robotics chassis"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                      loading="eager"
                      onError={() => setImageError(true)}
                    />
                  ) : (
                    <div className="p-6 text-center text-zinc-500 font-mono text-xs">
                      [Engineering Workbench Laboratory]
                    </div>
                  )}

                  {/* Gradient bottom overlay for contrast */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

                  {/* Floating Annotation Tag 1: Arduino UNO — Steady and clean */}
                  <div className="absolute top-4 left-4 z-20 bg-white/95 backdrop-blur-sm border border-black px-3 py-1.5 rounded-xl shadow-brutal-sm text-left">
                    <div className="flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#84cc16]" />
                      <span className="text-xs font-bold text-black font-mono">Arduino UNO</span>
                    </div>
                    <span className="text-[10px] text-zinc-500 font-mono block">
                      Popular • Open Source
                    </span>
                  </div>

                  {/* Floating Annotation Tag 2: Top Right TURN IDEAS INTO INNOVATION */}
                  <div className="absolute top-4 right-4 z-20 bg-black/90 text-white border border-black px-3 py-1.5 rounded-xl shadow-md text-right font-mono text-[10px] font-bold">
                    <span>TURN IDEAS</span>{" "}
                    <span className="text-[#ccff00] font-black">{"///////"}</span>
                    <span className="block text-zinc-300">INTO INNOVATION</span>
                  </div>

                  {/* Floating Annotation Tag 3: Bottom Left Telemetry */}
                  <div className="absolute bottom-4 left-4 z-20 bg-white/95 border border-black px-3 py-1 rounded-lg text-[10px] font-mono text-zinc-700 shadow-sm flex items-center space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>ULTRASONIC &amp; MOTOR RIG OK</span>
                  </div>
                </div>

                {/* Technical corner coordinate markings */}
                <div className="pt-2 px-1 flex items-center justify-between text-[10px] font-mono text-zinc-500">
                  <span>COORD: X=104.2 Y=88.5</span>
                  <span className="text-black font-bold">BUILDBENCH HARDWARE LAB</span>
                  <span>5V / 3.3V DUAL BUS</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
