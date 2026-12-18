"use client";

import React, { useRef } from "react";
import Link from "next/link";
import {
  Cpu,
  Zap,
  Cog,
  Binary,
  Bot,
  Building2,
  Radio,
  SunMedium,
  Gauge,
  Layers,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
} from "lucide-react";
import { DISCIPLINES } from "@/data/mockData";

// Visual rendering mapping matching the industrial design
const disciplineVisuals: Record<string, { icon: React.ElementType; label: string }> = {
  electronics: { icon: Cpu, label: "Electronics" },
  electrical: { icon: Zap, label: "Electrical Engineering" },
  mechanical: { icon: Cog, label: "Mechanical Engineering" },
  "computer-science": { icon: Binary, label: "Computer Science" },
  robotics: { icon: Bot, label: "Robotics & Automation" },
  civil: { icon: Building2, label: "Civil Engineering" },
  iot: { icon: Radio, label: "IoT & Communication" },
  "renewable-energy": { icon: SunMedium, label: "Renewable Energy" },
  instrumentation: { icon: Gauge, label: "Instrumentation & Control" },
  materials: { icon: Layers, label: "Materials Engineering" },
};

interface EngineeringDisciplinesProps {
  selectedDisciplineId?: string | null;
  onSelectDiscipline?: (id: string | null) => void;
}

export default function EngineeringDisciplines({
  selectedDisciplineId,
  onSelectDiscipline,
}: EngineeringDisciplinesProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const offset = direction === "left" ? -280 : 280;
      scrollRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  return (
    <section className="py-8 sm:py-10 bg-white border-b border-black/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left Title Column */}
          <div className="bb-reveal lg:col-span-3 space-y-1">
            <div className="flex items-center space-x-1.5">
              <span className="text-[#84cc16] font-black text-lg tracking-tighter">||</span>
              <h2 className="text-base sm:text-lg font-black text-black tracking-tight uppercase">
                ENGINEERING DISCIPLINES
              </h2>
            </div>
            <p className="text-xs text-zinc-600">
              Explore across all 10 specialized engineering fields.
            </p>
            <div className="pt-1 flex items-center space-x-3">
              <Link
                href="/projects"
                className="inline-flex items-center space-x-1 text-xs font-bold text-black hover:text-[#84cc16] transition-colors"
              >
                <span>View All Disciplines</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              {selectedDisciplineId && (
                <button
                  type="button"
                  onClick={() => onSelectDiscipline?.(null)}
                  className="text-xs font-mono text-zinc-500 hover:text-black underline cursor-pointer"
                >
                  Clear filter
                </button>
              )}
            </div>
          </div>

          {/* Right Cards Sequence with Horizontal Scroll */}
          <div className="lg:col-span-9 relative">
            {/* Scroll navigation arrows */}
            <div className="hidden sm:flex items-center space-x-1 absolute -top-8 right-0 z-10">
              <button
                type="button"
                onClick={() => scroll("left")}
                className="p-1 rounded-md border border-zinc-300 hover:border-black bg-white text-zinc-700 hover:text-black hover:shadow-brutal-sm transition-all cursor-pointer"
                aria-label="Scroll left"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scroll("right")}
                className="p-1 rounded-md border border-zinc-300 hover:border-black bg-white text-zinc-700 hover:text-black hover:shadow-brutal-sm transition-all cursor-pointer"
                aria-label="Scroll right"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Container showing all 10 disciplines with stagger reveals */}
            <div
              ref={scrollRef}
              className="flex items-center space-x-3 overflow-x-auto pb-2 scrollbar-none scroll-smooth pr-6"
            >
              {DISCIPLINES.map((discipline, idx) => {
                const visual = disciplineVisuals[discipline.id] || { icon: Cpu, label: discipline.name };
                const Icon = visual.icon;
                const isSelected = selectedDisciplineId === discipline.id;
                const delayClass = `bb-delay-${(idx % 6) + 1}`;

                return (
                  <button
                    key={discipline.id}
                    type="button"
                    onClick={() => onSelectDiscipline?.(isSelected ? null : discipline.id)}
                    className={`bb-reveal ${delayClass} tech-border-draw group flex-shrink-0 w-28 sm:w-32 h-32 rounded-2xl p-2.5 flex flex-col items-center justify-between text-center transition-all duration-200 cursor-pointer border ${
                      isSelected
                        ? "bg-[#ccff00] border-2 border-black shadow-brutal translate-y-[-2px]"
                        : "bg-white border border-zinc-300 hover:border-black hover:shadow-brutal-sm hover:-translate-y-1"
                    }`}
                  >
                    {/* Visual Icon Illustration Box */}
                    <div
                      className={`w-12 h-12 rounded-xl border flex items-center justify-center transition-all mt-1 ${
                        isSelected
                          ? "bg-black text-[#ccff00] border-black scale-102"
                          : "bg-zinc-50 border-zinc-200 text-zinc-800 group-hover:scale-105"
                      }`}
                    >
                      <Icon className="w-6 h-6 stroke-[1.75]" />
                    </div>

                    {/* Label */}
                    <span className="text-[11px] font-bold text-black leading-tight line-clamp-2 px-1">
                      {visual.label}
                    </span>

                    {/* Code */}
                    <span
                      className={`text-[9px] font-mono ${
                        isSelected ? "text-zinc-900 font-bold" : "text-zinc-400"
                      }`}
                    >
                      {discipline.disciplineCode}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
