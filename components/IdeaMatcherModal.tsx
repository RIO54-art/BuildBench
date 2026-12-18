"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  X,
  Lightbulb,
  ArrowRight,
  Wrench,
  CheckCircle2,
} from "lucide-react";
import { EngineeringProject } from "@/data/types";
import { searchProjectsByIdea } from "@/lib/buildEngine";

interface IdeaMatcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProject: (project: EngineeringProject) => void;
}

export default function IdeaMatcherModal({
  isOpen,
  onClose,
  onSelectProject,
}: IdeaMatcherModalProps) {
  const [ideaText, setIdeaText] = useState("");

  if (!isOpen) return null;

  const exampleIdeas = [
    "Automatic plant watering with moisture telemetry",
    "Autonomous differential drive line tracker with PID",
    "Dual-axis solar heliostat with light sensors",
    "Desktop CNC plotter for PCB etching and drawing",
    "Long-range LoRa wireless meteorological station",
    "Non-contact ultrasonic liquid reservoir controller",
  ];

  const matchedResults = searchProjectsByIdea(ideaText);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="relative w-full max-w-3xl max-h-[90vh] bg-white border-2 border-black rounded-2xl shadow-brutal-lg overflow-hidden flex flex-col scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-black/15 bg-[#f8faf7] flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center space-x-1.5 text-xs font-mono font-bold text-black uppercase">
              <span className="text-[#84cc16]">||</span>
              <span>DETERMINISTIC IDEA & ARCHITECTURE MATCHER</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-black tracking-tight">
              I Want to Build — Discover Proven Engineering Blueprints
            </h3>
            <p className="text-xs text-zinc-600">
              Describe what you want to construct. BuildBench deterministically parses engineering requirements, sensor transducers, and actuators.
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

        {/* Input Form */}
        <div className="p-5 border-b border-black/15 bg-[#f8faf7] space-y-3">
          <textarea
            rows={2}
            value={ideaText}
            onChange={(e) => setIdeaText(e.target.value)}
            placeholder="e.g., I want to build a solar powered telemetry station that sends sensor readings over long distances without WiFi..."
            className="w-full p-3 bg-white border-2 border-black rounded-xl text-sm text-black placeholder-zinc-400 focus:outline-none font-sans"
          />

          <div>
            <span className="text-[11px] font-mono text-zinc-500 uppercase font-bold block mb-1">
              Sample Engineering Prompts:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {exampleIdeas.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setIdeaText(example)}
                  className="text-[11px] font-mono px-2 py-0.5 rounded bg-white text-zinc-800 hover:bg-[#ccff00] border border-black transition-colors text-left cursor-pointer"
                >
                  &quot;{example.slice(0, 42)}...&quot;
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Results List */}
        <div className="p-5 overflow-y-auto space-y-3 flex-1 bg-white">
          <div className="flex items-center justify-between pb-2 border-b border-black/10 text-xs font-mono font-bold text-black uppercase">
            <span>Relevant Engineering Blueprints ({matchedResults.length})</span>
            <span>Deterministic Alignment</span>
          </div>

          <div className="space-y-3">
            {matchedResults.map(({ project, matchedKeywords, matchReason }) => (
              <div
                key={project.id}
                onClick={() => {
                  onClose();
                  onSelectProject(project);
                }}
                className="p-3.5 rounded-xl bg-[#fbfbf9] border border-black hover:shadow-brutal-sm cursor-pointer transition-all flex flex-col justify-between group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-black text-white">
                        {project.disciplineName}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-600">
                        {project.difficulty}
                      </span>
                    </div>
                    <h4 className="text-base font-black text-black group-hover:text-zinc-800 mt-1">
                      {project.title}
                    </h4>
                    <p className="text-xs text-zinc-600 mt-0.5 leading-snug">
                      {project.shortDescription}
                    </p>
                  </div>

                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#ccff00] text-black border border-black flex-shrink-0">
                    MATCH
                  </span>
                </div>

                <div className="mt-2 text-[11px] font-mono text-zinc-600 bg-white p-2 rounded border border-zinc-200">
                  <span className="font-bold text-black">Matched keywords: </span>
                  {matchedKeywords.join(", ")}
                </div>

                <div className="mt-2 pt-2 border-t border-zinc-200 flex items-center justify-between text-xs">
                  <span className="text-[11px] font-mono text-zinc-600 truncate pr-2">
                    BOM: {project.componentsPreview.map((c) => c.name).join(", ")}
                  </span>
                  <span className="text-black font-bold flex items-center gap-1 flex-shrink-0">
                    <span>Inspect</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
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
