import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getAllProjects, getProjectById, getAllComponents } from "@/lib/db";
import { pageMetadata } from "@/lib/site";
import {
  ArrowLeft,
  Clock,
  DollarSign,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  Code2,
  Cpu,
  Layers,
  HelpCircle,
  BookOpen,
  FileCode,
  ShieldAlert,
  ExternalLink,
  Zap,
  Box,
} from "lucide-react";

export async function generateStaticParams() {
  const projects = await getAllProjects();
  return projects.map((p) => ({ id: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const project = await getProjectById(params.id);
  if (!project) {
    return { title: "Project not found", robots: { index: false, follow: false } };
  }

  return pageMetadata({
    title: project.title,
    description: project.shortDescription,
    path: `/projects/${params.id}`,
    image: project.imageUrl
      ? { url: project.imageUrl, alt: project.imageAlt }
      : undefined,
  });
}

interface ProjectPageProps {
  params: { id: string };
}

export default async function ProjectDetailPage({ params }: ProjectPageProps) {
  const project = await getProjectById(params.id);
  if (!project) {
    notFound();
  }

  const allProjects = await getAllProjects();
  const allComponents = await getAllComponents();

  // Find other projects in the same discipline
  const relatedProjects = allProjects
    .filter((p) => p.id !== project.id && p.disciplineId === project.disciplineId)
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-[#f8faf7] text-black flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        {/* Navigation Breadcrumb */}
        <div className="mb-6">
          <Link
            href="/projects"
            className="inline-flex items-center space-x-1.5 text-xs font-mono font-bold text-zinc-600 hover:text-black mb-3 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Project Repository</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded bg-black text-white">
              {project.disciplineName}
            </span>
            <span className="text-[10px] font-mono font-black px-2.5 py-0.5 rounded bg-[#ccff00] border border-black text-black">
              {project.difficulty}
            </span>
            <span className="inline-flex items-center space-x-1 text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-200 text-zinc-800 border border-zinc-400">
              <CheckCircle2 className="w-3 h-3 text-[#84cc16]" />
              <span>{project.verificationStatus || "Bench-Tested"}</span>
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-black tracking-tight">
            {project.title}
          </h1>
          {project.subtitle && (
            <p className="mt-2 text-sm sm:text-lg text-zinc-600 font-medium max-w-3xl leading-relaxed">
              {project.subtitle}
            </p>
          )}
        </div>

        {/* Hero Section: Project Photograph & Quick Specs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
          {/* Main Project Hero Photo */}
          <div className="lg:col-span-7 bg-white border-2 border-black rounded-3xl overflow-hidden shadow-brutal flex flex-col">
            <div className="relative w-full h-80 sm:h-96 bg-zinc-100">
              <img
                src={project.imageUrl}
                alt={project.imageAlt}
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-3 left-3 bg-black/80 backdrop-blur-sm text-white px-3 py-1 rounded-lg text-xs font-mono">
                {project.imageAlt}
              </div>
            </div>
            <div className="p-6 bg-white border-t border-zinc-200">
              <h2 className="text-xs font-mono font-black uppercase text-zinc-500 mb-2">
                Executive Overview
              </h2>
              <p className="text-sm sm:text-base text-zinc-800 leading-relaxed">
                {project.description || project.shortDescription}
              </p>
            </div>
          </div>

          {/* Quick Metrics & Parameters Card */}
          <div className="lg:col-span-5 flex flex-col space-y-4">
            <div className="bg-white border-2 border-black rounded-3xl p-6 shadow-brutal space-y-4">
              <h2 className="text-sm font-mono font-black uppercase tracking-wider text-black pb-2 border-b border-zinc-200">
                Project Parameters
              </h2>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-2xl bg-zinc-50 border border-zinc-200">
                  <div className="flex items-center space-x-1.5 text-zinc-500 text-xs font-mono mb-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Est. Time</span>
                  </div>
                  <strong className="text-sm sm:text-base text-black font-black">
                    {project.estimatedTime}
                  </strong>
                </div>

                <div className="p-3 rounded-2xl bg-zinc-50 border border-zinc-200">
                  <div className="flex items-center space-x-1.5 text-zinc-500 text-xs font-mono mb-1">
                    <DollarSign className="w-3.5 h-3.5" />
                    <span>Est. Budget</span>
                  </div>
                  <strong className="text-sm sm:text-base text-black font-black">
                    {project.estimatedCost || "Varies with source"}
                  </strong>
                </div>
              </div>

              {/* Required Tools */}
              {project.requiredTools && project.requiredTools.length > 0 && (
                <div className="pt-2">
                  <div className="flex items-center space-x-1.5 text-xs font-mono font-bold text-black mb-2">
                    <Wrench className="w-3.5 h-3.5 text-[#84cc16]" />
                    <span>Required Workshop Tools</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {project.requiredTools.map((tool, i) => (
                      <span
                        key={i}
                        className="text-xs font-mono px-2 py-1 bg-zinc-100 border border-zinc-300 rounded-lg text-zinc-700"
                      >
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Tags */}
              <div className="pt-2">
                <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-2">
                  Classifications & Tags
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {project.tags.map((t, i) => (
                    <span
                      key={i}
                      className="text-xs font-mono px-2 py-0.5 rounded-full bg-[#ccff00]/40 border border-black/30 text-black font-bold"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
              {/* Interactive Virtual Workspaces Card */}
              <div className="pt-2 border-t border-zinc-200 space-y-2">
                <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold block">
                  Interactive Prototyping Workspaces
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Link
                    href={`/circuit-studio?project=${project.id}`}
                    className="p-2.5 rounded-xl border border-black bg-[#ccff00] hover:bg-[#b8e600] text-black font-mono font-bold text-xs flex items-center justify-center space-x-1.5 shadow-[1.5px_1.5px_0px_0px_#000] transition-colors"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Circuit Studio</span>
                  </Link>

                  <Link
                    href={`/workshop-3d?project=${project.id}`}
                    className="p-2.5 rounded-xl border border-black bg-white hover:bg-zinc-100 text-black font-mono font-bold text-xs flex items-center justify-center space-x-1.5 shadow-[1.5px_1.5px_0px_0px_#000] transition-colors"
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>3D Workshop</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bill of Materials (BOM) — Genuine Linked Component Requirements */}
        <div className="bg-white border-2 border-black rounded-3xl p-6 sm:p-8 shadow-brutal mb-12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-zinc-200">
            <div>
              <div className="flex items-center space-x-2 mb-1">
                <span className="text-[#84cc16] font-black text-lg">||</span>
                <h2 className="text-xl font-black text-black tracking-tight uppercase">
                  Bill of Materials (BOM) & Components
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-zinc-600 font-mono">
                Every component is directly mapped into the BuildBench hardware database.
              </p>
            </div>
            <span className="text-xs font-mono px-3 py-1 rounded-full bg-[#ccff00] border border-black font-bold shrink-0">
              {project.componentsPreview.length} Line Items
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {project.componentsPreview.map((comp, idx) => {
              const matchedDbComponent = allComponents.find((c) => c.id === comp.componentId);

              return (
                <div
                  key={idx}
                  className="p-4 rounded-2xl border-2 border-black bg-zinc-50 hover:bg-white hover:shadow-brutal-sm transition-all flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                        {comp.type}
                      </span>
                      <h4 className="text-sm font-black text-black truncate">{comp.name}</h4>
                    </div>
                    <span className="text-xs font-mono font-black px-2 py-0.5 rounded bg-black text-white shrink-0">
                      Qty: {comp.count || 1}
                    </span>
                  </div>

                  {comp.specifications && (
                    <p className="text-xs font-mono text-zinc-600 mb-3 bg-white p-2 rounded-lg border border-zinc-200">
                      {comp.specifications}
                    </p>
                  )}

                  {matchedDbComponent ? (
                    <Link
                      href={`/components/${matchedDbComponent.id}`}
                      className="inline-flex items-center justify-between text-xs font-mono font-bold text-black hover:text-[#84cc16] mt-2 pt-2 border-t border-zinc-200 transition-colors"
                    >
                      <span>Inspect Hardware Specs</span>
                      <span>→</span>
                    </Link>
                  ) : (
                    <span className="text-[10px] font-mono text-zinc-400 mt-2 pt-2 border-t border-zinc-200">
                      Standard Hardware
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Circuit Diagram & Wiring Guide */}
        {project.circuitDescription && (
          <div className="bg-white border-2 border-black rounded-3xl p-6 sm:p-8 shadow-brutal mb-12">
            <div className="flex items-center space-x-2 mb-3">
              <Cpu className="w-5 h-5 text-[#84cc16]" />
              <h2 className="text-lg font-black text-black tracking-tight uppercase">
                Circuit Architecture & Pin Interconnect Netlist
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-700 leading-relaxed font-mono bg-zinc-50 p-4 rounded-2xl border border-zinc-200 mb-4">
              {project.circuitDescription}
            </p>
          </div>
        )}

        {/* Step-by-Step Assembly Instructions */}
        {project.assemblySteps && project.assemblySteps.length > 0 && (
          <div className="bg-white border-2 border-black rounded-3xl p-6 sm:p-8 shadow-brutal mb-12">
            <div className="flex items-center space-x-2 mb-6">
              <span className="text-[#84cc16] font-black text-lg">||</span>
              <h2 className="text-xl font-black text-black tracking-tight uppercase">
                Assembly & Build Instructions
              </h2>
            </div>

            <div className="space-y-6">
              {project.assemblySteps.map((step) => (
                <div
                  key={step.stepNumber}
                  className="flex gap-4 sm:gap-6 pb-6 border-b border-zinc-200 last:border-b-0 last:pb-0"
                >
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black text-[#ccff00] font-mono font-black text-sm sm:text-base flex items-center justify-center shrink-0 shadow-brutal-sm">
                    {step.stepNumber}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-base sm:text-lg font-black text-black mb-1">
                      {step.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-zinc-700 leading-relaxed">
                      {step.instruction}
                    </p>
                    {step.tip && (
                      <div className="mt-2 text-xs font-mono bg-[#ccff00]/25 border-l-2 border-black p-2 text-zinc-900 rounded-r-lg">
                        <strong>Engineering Note:</strong> {step.tip}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Embedded Firmware Source Code */}
        {project.sourceCode && project.sourceCode.code && (
          <div className="bg-[#0a0c0a] text-white border-2 border-black rounded-3xl p-6 sm:p-8 shadow-brutal mb-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-4 border-b border-zinc-800">
              <div className="flex items-center space-x-2">
                <Code2 className="w-5 h-5 text-[#ccff00]" />
                <span className="text-sm font-mono font-black tracking-wide text-white">
                  {project.sourceCode.filename}
                </span>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                  {project.sourceCode.language}
                </span>
              </div>
              {project.sourceCode.libraries && (
                <div className="text-xs font-mono text-zinc-400">
                  Required: {project.sourceCode.libraries.join(", ")}
                </div>
              )}
            </div>

            <pre className="overflow-x-auto text-xs sm:text-sm font-mono text-zinc-200 leading-relaxed p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
              <code>{project.sourceCode.code}</code>
            </pre>
          </div>
        )}

        {/* Testing & Troubleshooting Guide */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          {/* Testing Procedure */}
          {project.testingInstructions && project.testingInstructions.length > 0 && (
            <div className="bg-white border-2 border-black rounded-3xl p-6 shadow-brutal">
              <h2 className="text-base font-black text-black uppercase tracking-tight mb-4 flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-[#84cc16]" />
                <span>Bench Testing & Validation</span>
              </h2>
              <ul className="space-y-2 text-xs sm:text-sm text-zinc-700 font-mono">
                {project.testingInstructions.map((test, idx) => (
                  <li key={idx} className="flex items-start space-x-2">
                    <span className="text-[#84cc16] font-bold">▶</span>
                    <span>{test}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Troubleshooting Table */}
          {project.troubleshooting && project.troubleshooting.length > 0 && (
            <div className="bg-white border-2 border-black rounded-3xl p-6 shadow-brutal">
              <h2 className="text-base font-black text-black uppercase tracking-tight mb-4 flex items-center space-x-2">
                <HelpCircle className="w-5 h-5 text-amber-500" />
                <span>Troubleshooting Matrix</span>
              </h2>
              <div className="space-y-3">
                {project.troubleshooting.map((t, idx) => (
                  <div key={idx} className="text-xs font-mono bg-zinc-50 p-3 rounded-xl border border-zinc-200">
                    <strong className="text-black block mb-1">Issue: {t.issue}</strong>
                    <div className="text-zinc-500 mb-1">Cause: {t.cause}</div>
                    <div className="text-[#84cc16] font-bold">Solution: {t.solution}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Safety Notes & Citations */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          {/* Safety Notes */}
          {project.safetyNotes && project.safetyNotes.length > 0 && (
            <div className="bg-amber-50 border-2 border-amber-400 rounded-3xl p-6 shadow-brutal-sm">
              <h3 className="text-sm font-mono font-black text-amber-900 uppercase tracking-wider mb-3 flex items-center space-x-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Safety & Operational Precautions</span>
              </h3>
              <ul className="space-y-2 text-xs text-amber-900 font-mono">
                {project.safetyNotes.map((note, i) => (
                  <li key={i} className="flex items-start space-x-2">
                    <span>⚠</span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Literature Sources */}
          {project.sources && project.sources.length > 0 && (
            <div className="bg-white border-2 border-black rounded-3xl p-6 shadow-brutal">
              <h3 className="text-sm font-mono font-black text-black uppercase tracking-wider mb-3 flex items-center space-x-2">
                <BookOpen className="w-4 h-4 text-[#84cc16]" />
                <span>Literature & Documentation Sources</span>
              </h3>
              <ul className="space-y-2 text-xs font-mono">
                {project.sources.map((src, i) => (
                  <li key={i}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-black hover:text-[#84cc16] underline flex items-center space-x-1"
                    >
                      <span>{src.title}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Related Projects in Same Discipline */}
        {relatedProjects.length > 0 && (
          <div className="pt-6 border-t border-zinc-200">
            <h2 className="text-xl font-black text-black tracking-tight mb-4">
              More Projects in {project.disciplineName}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {relatedProjects.map((rp) => (
                <Link
                  key={rp.id}
                  href={`/projects/${rp.id}`}
                  className="bg-white border border-black rounded-2xl p-4 shadow-brutal-sm hover:shadow-brutal hover:-translate-y-1 transition-all"
                >
                  <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">
                    {rp.difficulty}
                  </span>
                  <h4 className="text-sm font-black text-black hover:text-[#84cc16] transition-colors">
                    {rp.title}
                  </h4>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
