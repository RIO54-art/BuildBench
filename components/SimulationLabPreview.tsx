"use client";

import React from "react";
import Link from "next/link";
import {
  FlaskConical,
  Zap,
  Box,
  Bot,
  Flame,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import { SIMULATION_MODULES } from "@/data/mockData";

const iconMap: Record<string, React.ElementType> = {
  Zap,
  Box,
  Bot,
  Flame,
};

export default function SimulationLabPreview() {
  return (
    <section id="simulation-lab" className="py-12 bg-[#f8faf7] border-b border-black/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bb-reveal flex flex-col sm:flex-row sm:items-end justify-between pb-4 mb-6 border-b border-black/10 gap-2">
          <div>
            <div className="flex items-center space-x-2 mb-1">
              <span className="text-[#84cc16] font-black text-lg tracking-tighter">||</span>
              <h2 className="text-sm sm:text-base font-black text-black tracking-tight uppercase">
                SIMULATION LAB ROADMAP
              </h2>
              <span className="text-[#a3e635] font-black text-sm tracking-tighter">{"///////"}</span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600">
              Virtual circuit analysis, WebAssembly SPICE solving, 3D kinematic assemblies, and physics testing in development.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#ccff00] text-black border border-black text-xs font-mono font-bold shadow-brutal-sm">
              <Clock className="w-3.5 h-3.5" />
              <span>PHASE 2 ROADMAP</span>
            </span>
            <Link
              href="/simulation-lab"
              className="inline-flex items-center space-x-1 text-xs font-bold text-black hover:text-[#84cc16] transition-colors ml-2"
            >
              <span>Explore Lab</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Development Notice with 3D CAD Teaser */}
        <div className="bb-reveal bb-delay-1 mb-8 p-4 rounded-2xl bg-amber-50/70 border-2 border-amber-300 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3 text-xs text-amber-950">
            <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="text-black font-bold">Scientific Accuracy Commitment: </strong>
              We do not build toy pseudo-simulators. BuildBench is engineering real WebAssembly-compiled
              Ngspice solver cores and WebGPU hardware-accelerated 3D kinematic solvers for verifiable hardware prototyping.
            </div>
          </div>

          <div className="flex-shrink-0 flex items-center space-x-2 text-xs font-mono">
            <span className="px-2.5 py-1 rounded-lg bg-black text-[#ccff00] font-bold shadow-sm">
              Wasm / WebGPU Engine
            </span>
          </div>
        </div>

        {/* 4 Simulation Modules with Pure Vertical Elevation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
          {SIMULATION_MODULES.map((module, idx) => {
            const Icon = iconMap[module.iconName] || FlaskConical;
            const delayClass = `bb-delay-${(idx % 4) + 1}`;

            return (
              <div
                key={module.id}
                className={`bb-reveal ${delayClass} tech-border-draw bg-white border-2 border-black rounded-2xl p-5 shadow-brutal flex flex-col justify-between hover:shadow-brutal-lg hover:-translate-y-1 transition-all duration-200 group`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-zinc-100 border border-black flex items-center justify-center text-black group-hover:bg-[#ccff00] transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-zinc-100 text-black border border-zinc-300 font-bold">
                      {module.status}
                    </span>
                  </div>

                  <h3 className="text-base font-black text-black mb-1.5 group-hover:text-zinc-800 transition-colors">
                    {module.title}
                  </h3>

                  <p className="text-xs text-zinc-600 leading-relaxed mb-4">
                    {module.description}
                  </p>

                  <div className="space-y-1.5 pt-3 border-t border-zinc-200">
                    <span className="text-[10px] font-mono uppercase font-bold text-zinc-500">
                      Planned Capabilities:
                    </span>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-zinc-800">
                      {module.features.map((feat, i) => (
                        <li key={i} className="flex items-center space-x-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#84cc16] flex-shrink-0" />
                          <span className="text-[11px] truncate">{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-zinc-200 flex items-center justify-between text-xs font-mono">
                  <span className="text-[10px] text-zinc-500">WebGPU Kernel</span>
                  <Link
                    href="/simulation-lab"
                    className="text-black font-bold hover:text-[#84cc16] inline-flex items-center gap-1"
                  >
                    <span>Architecture RFC</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
