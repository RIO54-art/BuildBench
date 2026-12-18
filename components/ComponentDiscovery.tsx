"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Cpu,
  Activity,
  RotateCw,
  BatteryCharging,
  Sliders,
  Layers,
  Sparkles,
  Tv,
  Radio,
  Wrench,
} from "lucide-react";
import { ALL_COMPONENTS as COMPONENT_ITEMS, COMPONENT_CATEGORIES } from "@/data/catalogueData";
import { ComponentItem } from "@/data/types";

const categoryIconMap: Record<string, React.ElementType> = {
  microcontrollers: Cpu,
  sensors: Activity,
  motors: RotateCw,
  "motor-drivers": Wrench,
  displays: Tv,
  communication: Radio,
  power: BatteryCharging,
  passives: Sliders,
};

export default function ComponentDiscovery() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedComponent, setSelectedComponent] = useState<ComponentItem | null>(null);

  const filteredComponents = COMPONENT_ITEMS.filter((item) => {
    if (selectedCategory === "all") return true;
    return item.categoryId === selectedCategory;
  });

  return (
    <section id="components-section" className="py-12 bg-white border-b border-black/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="bb-reveal flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-6 border-b border-black/10 gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[#84cc16] font-black text-lg tracking-tighter">||</span>
              <h2 className="text-sm sm:text-base font-black text-black tracking-tight uppercase">
                COMPONENT LIBRARY &amp; HARDWARE CATALOGUE
              </h2>
              <span className="text-[#a3e635] font-black text-sm tracking-tighter hidden sm:inline">
                {"///////"}
              </span>
            </div>
            <p className="text-xs text-zinc-600 mt-1">
              Verified specifications, real product photographs, and pinout diagrams for open hardware.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-700 border border-zinc-200 font-bold">
              {COMPONENT_ITEMS.length} Verified Components Available
            </span>
            <Link
              href="/components"
              className="inline-flex items-center space-x-1 text-xs font-bold text-black hover:text-[#84cc16] transition-colors"
            >
              <span>Full Component Directory</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Category Filter Pills Bar — All 5 Categories + All */}
        <div className="bb-reveal bb-delay-1 flex items-center space-x-2 overflow-x-auto pb-3 mb-8 scrollbar-none text-xs">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`px-3.5 py-1.5 rounded-xl font-mono text-xs transition-all flex items-center space-x-1.5 flex-shrink-0 cursor-pointer ${
              selectedCategory === "all"
                ? "bg-[#ccff00] text-black border-2 border-black font-bold shadow-brutal-sm"
                : "bg-white text-zinc-700 border border-zinc-300 hover:border-black hover:text-black hover:shadow-brutal-sm"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>All Categories ({COMPONENT_ITEMS.length})</span>
          </button>

          {COMPONENT_CATEGORIES.map((cat) => {
            const Icon = categoryIconMap[cat.id] || Layers;
            const isCatActive = selectedCategory === cat.id;
            const count = COMPONENT_ITEMS.filter((c) => c.categoryId === cat.id).length;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-xl font-mono text-xs transition-all flex items-center space-x-1.5 flex-shrink-0 cursor-pointer ${
                  isCatActive
                    ? "bg-[#ccff00] text-black border-2 border-black font-bold shadow-brutal-sm"
                    : "bg-white text-zinc-700 border border-zinc-300 hover:border-black hover:text-black hover:shadow-brutal-sm"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.name}</span>
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-black/10 ml-1">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Component Cards Grid with Staggered Entrances and Subtle Vertical Hover Elevation */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredComponents.map((comp, idx) => {
            const delayClass = `bb-delay-${(idx % 6) + 1}`;
            return (
              <div
                key={comp.id}
                onClick={() => setSelectedComponent(comp)}
                className={`bb-reveal ${delayClass} tech-border-draw group bg-white border border-black rounded-2xl p-3 flex flex-col justify-between hover:shadow-brutal hover:-translate-y-1 transition-all duration-200 cursor-pointer relative`}
              >
                {/* Top: Category code & In-Stock indicator */}
                <div className="flex items-center justify-between pb-1.5 mb-1 text-[9px] font-mono text-zinc-500">
                  <span className="uppercase truncate max-w-[100px]">{comp.categoryName}</span>
                  <span className="flex items-center text-emerald-600 font-bold gap-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                    Verified
                  </span>
                </div>

                {/* Real Component Photograph with clean zoom */}
                <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-[#fafafa] border border-zinc-200 p-2 flex items-center justify-center my-1 group-hover:border-black transition-colors">
                  <img
                    src={comp.imageUrl}
                    alt={comp.imageAlt}
                    className="w-full h-full object-contain transition-transform duration-300 ease-out group-hover:scale-105"
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = "none";
                    }}
                  />
                </div>

                {/* Title & Specs */}
                <div className="pt-2 text-left">
                  <h3 className="text-xs font-black text-black group-hover:text-zinc-900 truncate">
                    {comp.name}
                  </h3>
                  <p className="text-[10px] text-zinc-500 line-clamp-1 mt-0.5 font-sans">
                    {comp.shortDescription}
                  </p>

                  {/* Operating voltage pill */}
                  <div className="mt-2 pt-2 border-t border-zinc-100 flex items-center justify-between text-[10px] font-mono">
                    <span className="text-zinc-500 truncate max-w-[85px]">{comp.operatingVoltage}</span>
                    <span className="text-black font-bold group-hover:underline flex items-center gap-0.5">
                      Specs →
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Component Spec Modal with Scale-In Animation */}
      {selectedComponent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm fade-in">
          <div className="relative w-full max-w-xl bg-white border-2 border-black rounded-2xl p-6 shadow-brutal-lg max-h-[90vh] overflow-y-auto scale-in">
            <div className="flex items-start justify-between pb-3 mb-4 border-b border-black/15">
              <div>
                <span className="text-[10px] font-mono uppercase text-[#4d7c0f] font-bold">
                  {selectedComponent.categoryName} • TECHNICAL DATASHEET
                </span>
                <h3 className="text-xl font-black text-black mt-0.5">
                  {selectedComponent.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComponent(null)}
                className="w-8 h-8 rounded-full border border-black flex items-center justify-center hover:bg-zinc-100 text-black font-bold transition-colors cursor-pointer"
                aria-label="Close component details"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center mb-5">
              <div className="w-full aspect-square rounded-xl bg-zinc-50 border border-zinc-200 p-3 flex items-center justify-center">
                <img
                  src={selectedComponent.imageUrl}
                  alt={selectedComponent.imageAlt}
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="space-y-3 text-xs">
                <p className="text-zinc-700 leading-relaxed font-sans">
                  {selectedComponent.shortDescription}
                </p>

                <div className="pt-2 border-t border-zinc-200 space-y-1.5 font-mono text-[11px]">
                  <div>
                    <span className="text-zinc-500">Operating Voltage:</span>{" "}
                    <strong className="text-black">{selectedComponent.operatingVoltage}</strong>
                  </div>
                  <div>
                    <span className="text-zinc-500">Package Type:</span>{" "}
                    <strong className="text-black">{selectedComponent.packageType}</strong>
                  </div>
                  <div>
                    <span className="text-zinc-500">License:</span>{" "}
                    <span className="text-zinc-700">{selectedComponent.license}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Status:</span>{" "}
                    <span className="text-emerald-700 font-bold">In Catalogue (Verified)</span>
                  </div>
                </div>

                {selectedComponent.pinout && (
                  <div className="pt-2 border-t border-zinc-200">
                    <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold block mb-1">
                      Key Pinout Connections
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {selectedComponent.pinout.map((pin, i) => (
                        <span
                          key={i}
                          className="px-1.5 py-0.5 bg-zinc-100 border border-zinc-300 rounded text-[10px] font-mono text-zinc-800"
                        >
                          {pin}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {selectedComponent.specs && (
              <div className="mb-5 p-3 rounded-xl bg-zinc-50 border border-zinc-200">
                <span className="text-[10px] font-mono uppercase font-bold text-zinc-600 block mb-2">
                  Parametric Specifications
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  {Object.entries(selectedComponent.specs).map(([key, val]) => (
                    <div key={key} className="flex flex-col">
                      <span className="text-[10px] text-zinc-400">{key}</span>
                      <span className="text-black font-semibold">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-zinc-200 flex items-center justify-between">
              <span className="text-[10px] font-mono text-zinc-500">
                Photo: {selectedComponent.attribution}
              </span>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setSelectedComponent(null)}
                  className="px-3 py-1.5 rounded-full border border-black text-xs font-bold hover:bg-zinc-100 transition-colors cursor-pointer"
                >
                  Close
                </button>
                <Link
                  href="/components"
                  onClick={() => setSelectedComponent(null)}
                  className="px-4 py-1.5 rounded-full bg-black text-white hover:bg-zinc-800 text-xs font-bold transition-all hover:shadow-brutal-sm"
                >
                  Full Component Catalogue →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
