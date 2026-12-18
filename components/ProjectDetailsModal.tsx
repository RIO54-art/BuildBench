"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  X,
  Clock,
  Cpu,
  Layers,
  FileCode2,
  AlertTriangle,
  Share2,
  CheckCircle,
  ExternalLink,
} from "lucide-react";
import { EngineeringProject } from "@/data/types";
import { ALL_COMPONENTS as COMPONENT_ITEMS } from "@/data/catalogueData";

interface ProjectDetailsModalProps {
  project: EngineeringProject | null;
  onClose: () => void;
}

export default function ProjectDetailsModal({
  project,
  onClose,
}: ProjectDetailsModalProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "bom" | "firmware">("overview");
  const [copied, setCopied] = useState(false);

  if (!project) return null;

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.origin + `/projects#${project.slug}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="relative w-full max-w-3xl max-h-[90vh] bg-white border-2 border-black rounded-2xl shadow-brutal-lg overflow-hidden flex flex-col scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="p-5 border-b border-black/15 bg-[#f8faf7] flex items-start justify-between">
          <div className="space-y-1 pr-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-black text-white">
                {project.disciplineName}
              </span>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-[#ccff00] text-black border border-black">
                {project.difficulty}
              </span>
              <span className="text-[11px] font-mono text-zinc-600 flex items-center gap-1 font-semibold">
                <Clock className="w-3 h-3 text-black" />
                {project.estimatedTime}
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-black tracking-tight">
              {project.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-black flex items-center justify-center hover:bg-zinc-200 text-black font-bold transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Prototype Warning Banner */}
        <div className="px-5 py-2 bg-amber-50 border-b border-amber-200 flex items-center gap-2 text-xs text-amber-900 font-medium">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span>
            <strong>Demonstration Prototype:</strong> Verified PCB gerbers and BOM purchasing links will unlock in the Testing Lab release.
          </span>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-black/10 px-5 bg-white text-xs font-mono">
          <button
            type="button"
            onClick={() => setActiveTab("overview")}
            className={`py-3 px-4 border-b-2 font-bold transition-colors ${
              activeTab === "overview"
                ? "border-black text-black bg-zinc-50"
                : "border-transparent text-zinc-500 hover:text-black"
            }`}
          >
            Architecture & Pinouts
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("bom")}
            className={`py-3 px-4 border-b-2 font-bold transition-colors ${
              activeTab === "bom"
                ? "border-black text-black bg-zinc-50"
                : "border-transparent text-zinc-500 hover:text-black"
            }`}
          >
            Bill of Materials ({project.componentsPreview.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("firmware")}
            className={`py-3 px-4 border-b-2 font-bold transition-colors ${
              activeTab === "firmware"
                ? "border-black text-black bg-zinc-50"
                : "border-transparent text-zinc-500 hover:text-black"
            }`}
          >
            Firmware Template
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1 text-sm text-zinc-800">
          {activeTab === "overview" && (
            <div className="space-y-4">
              {/* Photo & Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-5 h-36 rounded-xl overflow-hidden border border-black bg-zinc-100">
                  <img
                    src={project.imageUrl}
                    alt={project.imageAlt}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="sm:col-span-7 space-y-1.5">
                  <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold">
                    Design Synopsis
                  </span>
                  <p className="text-xs sm:text-sm text-zinc-800 leading-relaxed font-medium">
                    {project.shortDescription}
                  </p>
                </div>
              </div>

              {/* Pinout Table */}
              <div className="space-y-1.5">
                <span className="text-xs font-mono uppercase font-bold text-zinc-700">
                  Subsystem Pinout Mapping
                </span>
                <div className="rounded-xl border border-black overflow-hidden font-mono text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-[#f4f6f0] text-black border-b border-black font-bold">
                      <tr>
                        <th className="py-2 px-3">Subsystem</th>
                        <th className="py-2 px-3">MCU Pin / Bus</th>
                        <th className="py-2 px-3">Signal Type</th>
                        <th className="py-2 px-3">Voltage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 bg-white">
                      <tr>
                        <td className="py-2 px-3 font-semibold text-black">Sensor Input 1</td>
                        <td className="py-2 px-3 text-[#4d7c0f] font-bold">GPIO 34 / A0</td>
                        <td className="py-2 px-3 text-zinc-600">Analog (0-3.3V)</td>
                        <td className="py-2 px-3 text-zinc-600">3.3V DC</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-semibold text-black">Actuator / Driver</td>
                        <td className="py-2 px-3 text-black font-bold">GPIO 26 / D9</td>
                        <td className="py-2 px-3 text-zinc-600">PWM (20kHz)</td>
                        <td className="py-2 px-3 text-zinc-600">5V Ext</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-semibold text-black">Telemetry Bus</td>
                        <td className="py-2 px-3 text-blue-700 font-bold">I2C (SDA/SCL)</td>
                        <td className="py-2 px-3 text-zinc-600">Fast Mode</td>
                        <td className="py-2 px-3 text-zinc-600">3.3V DC</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 pt-2">
                {project.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-300"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {activeTab === "bom" && (
            <div className="space-y-3">
              <span className="text-xs font-mono font-bold text-zinc-700">
                Required Components & Parts
              </span>
              <div className="divide-y divide-zinc-200 border border-black rounded-xl overflow-hidden bg-white">
                {project.componentsPreview.map((comp, idx) => {
                  const matchedComp = COMPONENT_ITEMS.find((c) => c.id === comp.componentId);

                  return (
                    <div
                      key={idx}
                      className="p-3 flex items-center justify-between hover:bg-zinc-50 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        {matchedComp ? (
                          <div className="w-10 h-10 rounded-lg overflow-hidden border border-zinc-200 bg-white p-0.5 flex-shrink-0">
                            <img
                              src={matchedComp.imageUrl}
                              alt={matchedComp.name}
                              className="w-full h-full object-contain"
                            />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-zinc-100 border border-zinc-300 flex items-center justify-center text-zinc-600 font-mono text-xs">
                            IC
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-black text-xs sm:text-sm">
                            {comp.name}
                          </div>
                          <div className="text-[11px] font-mono text-zinc-500">
                            Classification: {comp.type}
                          </div>
                        </div>
                      </div>

                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-zinc-100 text-black border border-zinc-300">
                        Qty: {comp.count || 1}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "firmware" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono font-bold text-zinc-700">
                <span>main.cpp (Reference PlatformIO)</span>
                <span className="text-black">C++ / Arduino Core</span>
              </div>
              <pre className="p-4 rounded-xl bg-zinc-950 text-zinc-100 border border-black text-xs font-mono overflow-x-auto leading-relaxed">
{`#include <Arduino.h>
#include <Wire.h>

#define PIN_ACTUATOR_PWM 26
#define PIN_ANALOG_IN    34

void setup() {
  Serial.begin(115200);
  pinMode(PIN_ACTUATOR_PWM, OUTPUT);
  pinMode(PIN_ANALOG_IN, INPUT);
  Wire.begin(21, 22);
  Serial.println("[BUILDBENCH] Hardware calibrated.");
}

void loop() {
  int raw = analogRead(PIN_ANALOG_IN);
  float norm = (float)raw / 4095.0f;
  if (norm < 0.35f) {
    digitalWrite(PIN_ACTUATOR_PWM, HIGH);
  } else {
    digitalWrite(PIN_ACTUATOR_PWM, LOW);
  }
  delay(100);
}`}
              </pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-black/15 bg-[#f8faf7] flex items-center justify-between">
          <button
            type="button"
            onClick={handleShare}
            className="px-3 py-1.5 rounded-full bg-white border border-zinc-300 hover:border-black text-xs font-mono font-bold text-black flex items-center space-x-1.5 transition-colors"
          >
            {copied ? <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copied ? "Link Copied!" : "Share Link"}</span>
          </button>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-full bg-white border border-black text-xs font-bold text-black hover:bg-zinc-100 cursor-pointer"
            >
              Close
            </button>
            <Link
              href={`/projects/${project.id}`}
              className="px-4 py-1.5 rounded-full bg-black text-[#ccff00] hover:bg-zinc-800 text-xs font-bold shadow-brutal-sm flex items-center space-x-1"
            >
              <span>Full Blueprint Page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
