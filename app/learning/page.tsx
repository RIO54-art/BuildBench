"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import GlobalSearchModal from "@/components/GlobalSearchModal";
import { ArrowLeft, CheckCircle, Clock } from "lucide-react";
import { CURRICULUM, formatMinutes, lessonMinutes } from "@/data/curriculum";

export default function LearningPage() {
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f8faf7] text-black flex flex-col font-sans">
      <Navbar onOpenSearch={() => setIsSearchOpen(true)} />

      <main className="flex-1 pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center space-x-1.5 text-xs font-mono text-zinc-600 hover:text-black mb-3 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Workspace</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-black/15">
            <div>
              <div className="flex items-center space-x-1.5 mb-1">
                <span className="text-[#84cc16] font-black text-lg tracking-tighter">||</span>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-black">
                  KNOWLEDGE BASE
                </span>
                <span className="text-[#a3e635] font-black text-xs">{"///////"}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-black tracking-tight">
                Engineering Learning Hub
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-zinc-600 max-w-2xl">
                Rigorous, hands-on engineering tutorials explaining physical principles, schematic design,
                and embedded firmware architecture.
              </p>
            </div>

            <span className="text-xs font-mono px-3 py-1.5 rounded-full bg-white border border-black text-black font-bold shadow-brutal-sm">
              Open Curricula
            </span>
          </div>
        </div>

        {/* Guided build track */}
        <Link
          href="/learning/rover-build"
          className="group mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#ccff00] border-2 border-black rounded-2xl p-5 shadow-brutal hover:shadow-brutal-lg transition-shadow"
        >
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-black/70">
              Guided build
            </span>
            <h2 className="text-lg font-black tracking-tight mt-0.5">
              Rover Build Track — 10 steps
            </h2>
            <p className="text-xs text-black/70 mt-1 max-w-xl">
              Chassis to first drive: parts needed, tickable actions, and the reason each step
              matters. Progress saves as you go.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold px-3 py-1.5 rounded-full bg-black text-[#ccff00] flex-shrink-0">
            Open track
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 fill-none stroke-current stroke-2">
              <path d="M2 8h11M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </Link>

        {/* Modules Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CURRICULUM.map((mod) => {
            return (
              <div
                key={mod.slug}
                className="bg-white border-2 border-black rounded-2xl p-5 shadow-brutal flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-black text-white">
                      {mod.category}
                    </span>
                    <span className="text-xs font-mono text-zinc-600 flex items-center gap-1 font-semibold">
                      <Clock className="w-3 h-3 text-black" />
                      {formatMinutes(lessonMinutes(mod))}
                    </span>
                  </div>

                  <h3 className="text-base font-black text-black mb-1.5">{mod.title}</h3>
                  <p className="text-xs text-zinc-600 leading-relaxed mb-4">
                    {mod.description}
                  </p>

                  <div className="space-y-1.5 pt-3 border-t border-zinc-200">
                    <span className="text-[11px] font-mono uppercase font-bold text-zinc-700">
                      Curriculum Highlights:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {mod.outcomes.map((t) => (
                        <div key={t} className="flex items-center space-x-1.5 text-xs text-zinc-800">
                          <CheckCircle className="w-3.5 h-3.5 text-[#84cc16] flex-shrink-0" />
                          <span className="text-[11px] truncate">{t}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-zinc-200 flex items-center justify-between text-xs font-mono">
                  <span className="text-zinc-600">Level: {mod.level}</span>
                  <Link
                    href={`/learning/${mod.slug}`}
                    className="px-3 py-1 rounded-full bg-black text-[#ccff00] text-xs font-bold hover:bg-zinc-800 transition-colors"
                  >
                    Open Module →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <Footer />

      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectProject={() => {}}
      />
    </div>
  );
}
