"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface DiscoveryCardsProps {
  onOpenComponentMatcher: () => void;
  onOpenIdeaMatcher: () => void;
}

export default function DiscoveryCards({
  onOpenComponentMatcher,
  onOpenIdeaMatcher,
}: DiscoveryCardsProps) {
  return (
    <section className="py-8 sm:py-10 bg-[#f4f6f0] border-b border-black/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* The 4 Discovery Cards — Gentle vertical reveal, clean elevation, zero horizontal sliding */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Card 1: Have Components */}
          <div
            onClick={onOpenComponentMatcher}
            className="bb-reveal bb-delay-1 tech-border-draw group bg-white border border-black rounded-2xl p-3 sm:p-3.5 shadow-brutal-sm hover:shadow-brutal hover:-translate-y-1 transition-all duration-200 cursor-pointer flex items-center space-x-3.5"
          >
            {/* Real Photograph Thumbnail with gentle scale */}
            <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl overflow-hidden bg-zinc-100 border border-black/10 flex-shrink-0">
              <img
                src="/assets/discovery/have_components.jpg"
                alt="Components on workbench"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="eager"
              />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 pr-1">
              <div className="flex items-center space-x-1 mb-0.5">
                <span className="text-[#84cc16] font-black text-sm tracking-tighter">||</span>
                <h3 className="text-xs sm:text-sm font-black text-black tracking-tight uppercase truncate">
                  HAVE COMPONENTS
                </h3>
              </div>
              <p className="text-[11px] text-zinc-600 line-clamp-2 leading-snug">
                Select the components you own and find projects you can build.
              </p>
            </div>

            {/* Circular Lime Arrow Button — clean, stable */}
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#ccff00] group-hover:bg-[#bbf43c] border border-black flex items-center justify-center text-black flex-shrink-0 transition-colors">
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
          </div>

          {/* Card 2: Want to Build */}
          <div
            onClick={onOpenIdeaMatcher}
            className="bb-reveal bb-delay-2 tech-border-draw group bg-white border border-black rounded-2xl p-3 sm:p-3.5 shadow-brutal-sm hover:shadow-brutal hover:-translate-y-1 transition-all duration-200 cursor-pointer flex items-center space-x-3.5"
          >
            {/* Real Photograph Thumbnail */}
            <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl overflow-hidden bg-zinc-100 border border-black/10 flex-shrink-0">
              <img
                src="/assets/discovery/want_to_build.jpg"
                alt="Glowing idea light bulb"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="eager"
              />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 pr-1">
              <div className="flex items-center space-x-1 mb-0.5">
                <span className="text-[#84cc16] font-black text-sm tracking-tighter">||</span>
                <h3 className="text-xs sm:text-sm font-black text-black tracking-tight uppercase truncate">
                  WANT TO BUILD
                </h3>
              </div>
              <p className="text-[11px] text-zinc-600 line-clamp-2 leading-snug">
                Describe your idea and discover relevant projects.
              </p>
            </div>

            {/* Circular Lime Arrow Button */}
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#ccff00] group-hover:bg-[#bbf43c] border border-black flex items-center justify-center text-black flex-shrink-0 transition-colors">
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
          </div>

          {/* Card 3: Explore Projects */}
          <Link
            href="/projects"
            className="bb-reveal bb-delay-3 tech-border-draw group bg-white border border-black rounded-2xl p-3 sm:p-3.5 shadow-brutal-sm hover:shadow-brutal hover:-translate-y-1 transition-all duration-200 flex items-center space-x-3.5"
          >
            {/* Real Photograph Thumbnail */}
            <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl overflow-hidden bg-zinc-100 border border-black/10 flex-shrink-0">
              <img
                src="/assets/discovery/explore_projects.jpg"
                alt="Robot chassis project"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="eager"
              />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 pr-1">
              <h3 className="text-xs sm:text-sm font-black text-black tracking-tight uppercase truncate">
                EXPLORE PROJECTS
              </h3>
              <p className="text-[11px] text-zinc-600 line-clamp-2 leading-snug">
                Browse projects across engineering disciplines.
              </p>
            </div>

            {/* Circular Lime Arrow Button */}
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#ccff00] group-hover:bg-[#bbf43c] border border-black flex items-center justify-center text-black flex-shrink-0 transition-colors">
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
          </Link>

          {/* Card 4: Explore Components */}
          <Link
            href="/components"
            className="bb-reveal bb-delay-4 tech-border-draw group bg-white border border-black rounded-2xl p-3 sm:p-3.5 shadow-brutal-sm hover:shadow-brutal hover:-translate-y-1 transition-all duration-200 flex items-center space-x-3.5"
          >
            {/* Real Photograph Thumbnail */}
            <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl overflow-hidden bg-zinc-100 border border-black/10 flex-shrink-0">
              <img
                src="/assets/discovery/explore_components.jpg"
                alt="Electronic breakout module"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="eager"
              />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 pr-1">
              <h3 className="text-xs sm:text-sm font-black text-black tracking-tight uppercase truncate">
                EXPLORE COMPONENTS
              </h3>
              <p className="text-[11px] text-zinc-600 line-clamp-2 leading-snug">
                Discover components, specs and applications.
              </p>
            </div>

            {/* Circular Lime Arrow Button */}
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#ccff00] group-hover:bg-[#bbf43c] border border-black flex items-center justify-center text-black flex-shrink-0 transition-colors">
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
