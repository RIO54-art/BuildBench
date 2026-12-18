"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  PenTool,
  FlaskConical,
  CheckCircle,
  FileUp,
  FileCheck2,
  Globe2,
  ArrowRight,
  ShieldCheck,
  GitPullRequest,
} from "lucide-react";

export default function CommunityWorkflow() {
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    {
      title: "CREATE",
      subtitle: "Blueprint & BOM",
      description: "Draft your engineering concept, map required microcontroller pins, and auto-generate a structured bill of materials.",
      icon: PenTool,
      details: ["Component availability checking", "Schematic pin conflict detection", "Estimated budget calculation"],
    },
    {
      title: "EXPERIMENT",
      subtitle: "Virtual Simulation",
      description: "Test circuit continuity, load resistance, and kinematic ranges in the digital twin simulation environment.",
      icon: FlaskConical,
      details: ["SPICE transient analysis", "Kinematic range-of-motion test", "Firmware emulation in sandboxed RTOS"],
    },
    {
      title: "TEST",
      subtitle: "Hardware Bench",
      description: "Assemble physical prototype on the bench, capture logic analyzer traces, and log temperature/voltage telemetry.",
      icon: CheckCircle,
      details: ["Oscilloscope waveform validation", "Thermal camera hotspot logging", "Fail-safe emergency shutdown verification"],
    },
    {
      title: "SUBMIT",
      subtitle: "Peer Package",
      description: "Bundle Gerber files, STEP 3D models, bill-of-materials, and firmware into a standardized BuildBench package.",
      icon: FileUp,
      details: ["Open-hardware license selection", "Automated DRC (Design Rule Check)", "Markdown build documentation"],
    },
    {
      title: "REVIEW",
      subtitle: "Technical Audit",
      description: "Community reviewers and domain engineers evaluate schematic safety, reproducibility, and component sourcing.",
      icon: FileCheck2,
      details: ["Double-blind peer technical review", "Safety compliance comments", "Alternative part recommendation"],
    },
    {
      title: "PUBLISH",
      subtitle: "Global Index",
      description: "Your project is published with an immutable version hash, making it discoverable for thousands of engineers worldwide.",
      icon: Globe2,
      details: ["Searchable global directory", "One-click clone into workspace", "Community forks and enhancements"],
    },
  ];

  return (
    <section id="community-section" className="py-12 bg-[#f4f6f0] border-b border-black/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bb-reveal flex flex-col sm:flex-row sm:items-end justify-between pb-4 mb-8 border-b border-black/10 gap-2">
          <div>
            <div className="flex items-center space-x-2 mb-1">
              <span className="text-[#84cc16] font-black text-lg tracking-tighter">||</span>
              <h2 className="text-sm sm:text-base font-black text-black tracking-tight uppercase">
                ENGINEERING WORKFLOW PIPELINE
              </h2>
              <span className="text-[#a3e635] font-black text-sm tracking-tighter">{"///////"}</span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-600">
              The standardized 6-stage journey from experimental schematic to peer-reviewed hardware.
            </p>
          </div>

          <Link
            href="/community"
            className="inline-flex items-center space-x-1.5 text-xs font-bold text-black hover:text-[#84cc16] transition-colors"
          >
            <span>Community Guidelines</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 6-Step Stepper Cards — Pure Vertical Reveal & Subtle Elevation */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            const isCurrent = activeStep === idx;
            const delayClass = `bb-delay-${idx + 1}`;

            return (
              <button
                key={step.title}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`bb-reveal ${delayClass} tech-border-draw p-3 rounded-2xl text-left transition-all duration-200 border flex flex-col justify-between cursor-pointer ${
                  isCurrent
                    ? "bg-[#ccff00] border-2 border-black shadow-brutal translate-y-[-2px]"
                    : "bg-white border border-zinc-300 hover:border-black hover:shadow-brutal-sm hover:-translate-y-1"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono font-black text-zinc-600">
                      0{idx + 1}
                    </span>
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                        isCurrent ? "bg-black text-[#ccff00] scale-102" : "bg-zinc-100 text-zinc-700"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  <h3 className="text-xs font-black tracking-tight text-black">
                    {step.title}
                  </h3>
                  <span className="text-[10px] font-mono text-zinc-600 block mt-0.5 truncate">
                    {step.subtitle}
                  </span>
                </div>

                <div className="mt-3 pt-1.5 border-t border-black/10 text-[9px] font-mono font-bold text-zinc-700 flex items-center justify-between">
                  <span>{isCurrent ? "ACTIVE STAGE" : "INSPECT"}</span>
                  <span>→</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Step Detail Card with Smooth Fade-In and Clean Elevation */}
        <div className="bb-reveal bb-delay-2 bg-white border-2 border-black rounded-2xl p-5 sm:p-6 shadow-brutal hover:shadow-brutal-lg transition-all duration-200">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-3 text-left">
              <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-black text-white text-[10px] font-mono font-bold">
                <span>STAGE 0{activeStep + 1} OF 06</span>
                <span className="text-[#ccff00]">•</span>
                <span>{steps[activeStep].title}</span>
              </div>

              <h4 className="text-lg sm:text-xl font-black text-black">
                {steps[activeStep].title}: {steps[activeStep].subtitle}
              </h4>

              <p className="text-xs sm:text-sm text-zinc-700 leading-relaxed font-sans">
                {steps[activeStep].description}
              </p>

              <div className="pt-2">
                <span className="text-[11px] font-mono uppercase font-bold text-zinc-500 block mb-1.5">
                  Verification Criteria
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {steps[activeStep].details.map((d, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-xs text-zinc-800 flex items-start space-x-2 hover:border-black transition-colors"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#84cc16] flex-shrink-0 mt-0.5" />
                      <span className="text-[11px] font-medium leading-tight">{d}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="md:col-span-4 bg-zinc-100 rounded-xl p-4 border border-zinc-300 font-mono text-xs space-y-2">
              <div className="flex items-center justify-between pb-1.5 border-b border-zinc-300 text-[10px] text-zinc-600 font-bold">
                <span className="flex items-center gap-1">
                  <GitPullRequest className="w-3 h-3 text-black" />
                  PIPELINE_STATUS.sh
                </span>
                <span className="text-[#4d7c0f]">VERIFIED</span>
              </div>
              <div className="text-[10px] text-zinc-700 space-y-1">
                <p>&gt; Checking pin rule matrix... OK</p>
                <p>&gt; Netlist connectivity check... PASS</p>
                <p>&gt; License compliance... OSHW certified</p>
              </div>
              <div className="pt-2">
                <Link
                  href="/community"
                  className="block w-full py-2 rounded-lg bg-black text-[#ccff00] text-center text-xs font-bold hover:bg-zinc-800 transition-all hover:shadow-brutal-sm shadow-sm"
                >
                  Join Technical Review Council →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
