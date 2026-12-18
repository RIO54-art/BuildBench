"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  X,
  Cpu,
  CheckCircle,
  Plus,
  ArrowRight,
  Search,
  Wrench,
  ExternalLink,
} from "lucide-react";
import { ALL_COMPONENTS, ALL_PROJECTS } from "@/data/catalogueData";
import { EngineeringProject } from "@/data/types";
import { matchInventoryToProjects } from "@/lib/buildEngine";

interface ComponentMatcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProject: (project: EngineeringProject) => void;
}

export default function ComponentMatcherModal({
  isOpen,
  onClose,
  onSelectProject,
}: ComponentMatcherModalProps) {
  const [selectedComponentIds, setSelectedComponentIds] = useState<string[]>([
    "arduino-uno",
    "hc-sr04",
  ]);
  const [searchTerm, setSearchTerm] = useState("");

  if (!isOpen) return null;

  const toggleComponent = (id: string) => {
    if (selectedComponentIds.includes(id)) {
      setSelectedComponentIds(selectedComponentIds.filter((c) => c !== id));
    } else {
      setSelectedComponentIds([...selectedComponentIds, id]);
    }
  };

  // Convert selected component IDs to InventoryItem format
  const inventoryItems = selectedComponentIds.map((id) => ({
    componentId: id,
    quantity: 1,
  }));

  const matchResults = matchInventoryToProjects(inventoryItems);

  const filteredComponents = ALL_COMPONENTS.filter((comp) => {
    const q = searchTerm.toLowerCase();
    return (
      comp.name.toLowerCase().includes(q) ||
      comp.categoryName.toLowerCase().includes(q) ||
      comp.manufacturer.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="relative w-full max-w-4xl max-h-[90vh] bg-white border-2 border-black rounded-2xl shadow-brutal-lg overflow-hidden flex flex-col scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-black/15 bg-[#f8faf7] flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center space-x-1.5 text-xs font-mono font-bold text-black uppercase">
              <span className="text-[#84cc16]">||</span>
              <span>DETERMINISTIC COMPONENT MATCHER</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-black tracking-tight">
              I Have Components — What Can I Build?
            </h3>
            <p className="text-xs text-zinc-600">
              Select verified components from the catalogue. BuildBench calculates exact schematic requirements and bill-of-materials availability.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-black flex items-center justify-center hover:bg-zinc-200 text-black font-bold transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Split Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 overflow-hidden">
          {/* Left: Component Selector */}
          <div className="md:col-span-5 p-4 border-r border-black/10 overflow-y-auto space-y-3 bg-[#f8faf7]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-black uppercase">
                Catalogue Components
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#ccff00] text-black border border-black font-bold">
                {selectedComponentIds.length} selected
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter 31 components..."
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-black rounded-lg text-xs text-black placeholder-zinc-400 focus:outline-none"
              />
            </div>

            <div className="space-y-1 max-h-[380px] overflow-y-auto pr-1">
              {filteredComponents.map((comp) => {
                const isChecked = selectedComponentIds.includes(comp.id);
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => toggleComponent(comp.id)}
                    className={`w-full p-2 rounded-xl text-left text-xs font-mono font-bold transition-all flex items-center justify-between border cursor-pointer ${
                      isChecked
                        ? "bg-[#ccff00] text-black border-black shadow-[1.5px_1.5px_0px_0px_#000]"
                        : "bg-white text-zinc-700 border-zinc-200 hover:border-black"
                    }`}
                  >
                    <div className="truncate pr-2">
                      <div className="truncate">{comp.name}</div>
                      <div className="text-[10px] text-zinc-500 font-normal truncate">
                        {comp.categoryName.split("&")[0]} • {comp.operatingVoltage.split("(")[0]}
                      </div>
                    </div>
                    {isChecked ? (
                      <CheckCircle className="w-4 h-4 text-black flex-shrink-0" />
                    ) : (
                      <Plus className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Matched Projects */}
          <div className="md:col-span-7 p-4 overflow-y-auto space-y-3 bg-white">
            <div className="flex items-center justify-between pb-2 border-b border-black/10">
              <span className="text-xs font-mono font-bold text-black uppercase">
                Matching Blueprints ({matchResults.length})
              </span>
              <span className="text-[10px] font-mono text-zinc-500">
                Deterministic BOM Status
              </span>
            </div>

            <div className="space-y-2.5">
              {matchResults.map(({ project, status, satisfiedComponents, missingComponents }) => {
                const totalRequired = project.componentsPreview.length;
                const ownedMatches = satisfiedComponents.length;

                return (
                  <div
                    key={project.id}
                    onClick={() => {
                      onClose();
                      onSelectProject(project);
                    }}
                    className="p-3.5 rounded-xl bg-[#fbfbf9] border border-black hover:shadow-brutal-sm cursor-pointer transition-all flex flex-col justify-between group"
                  >
                    <div className="flex items-start justify-between gap-3 mb-1.5">
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-black text-white">
                            {project.disciplineName}
                          </span>
                          <span className="text-[10px] font-mono text-zinc-600">
                            {project.difficulty}
                          </span>
                        </div>
                        <h4 className="text-sm font-black text-black group-hover:text-zinc-700 mt-1">
                          {project.title}
                        </h4>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <span
                          className={`text-xs font-bold font-mono px-2 py-0.5 rounded border border-black ${
                            status === "can-build"
                              ? "bg-[#ccff00] text-black"
                              : ownedMatches > 0
                              ? "bg-amber-200 text-black"
                              : "bg-zinc-100 text-zinc-500"
                          }`}
                        >
                          {status === "can-build" ? "CAN BUILD" : `${ownedMatches}/${totalRequired} PARTS`}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-zinc-600 line-clamp-1 mb-2">
                      {project.shortDescription}
                    </p>

                    <div className="flex flex-wrap gap-1">
                      {project.componentsPreview.map((c, i) => {
                        const isOwned = c.componentId ? selectedComponentIds.includes(c.componentId) : false;
                        return (
                          <span
                            key={i}
                            className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                              isOwned
                                ? "bg-[#ccff00]/60 border-black text-black font-bold"
                                : "bg-zinc-100 border-zinc-200 text-zinc-500"
                            }`}
                          >
                            {isOwned ? "✓ " : ""}{c.name}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-black/15 bg-[#f8faf7] flex items-center justify-between text-xs font-mono text-zinc-600">
          <Link
            href="/build-engine"
            onClick={onClose}
            className="inline-flex items-center space-x-1.5 font-bold text-black hover:text-[#84cc16] underline"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Open Complete Build Engine Workspace →</span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-full bg-black text-white hover:bg-zinc-800 font-bold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
