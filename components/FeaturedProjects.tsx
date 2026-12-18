"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Filter,
  X,
} from "lucide-react";
import { ALL_PROJECTS as FEATURED_PROJECTS, DISCIPLINES } from "@/data/catalogueData";
import { EngineeringProject } from "@/data/types";
import ProjectDetailsModal from "./ProjectDetailsModal";

interface FeaturedProjectsProps {
  filterDisciplineId?: string | null;
  onClearFilter?: () => void;
}

export default function FeaturedProjects({
  filterDisciplineId,
  onClearFilter,
}: FeaturedProjectsProps) {
  const [selectedProject, setSelectedProject] = useState<EngineeringProject | null>(null);
  const [activeTab, setActiveTab] = useState<string>("all");

  // Determine current active filter from prop or internal tab
  const effectiveFilter = filterDisciplineId || (activeTab === "all" ? null : activeTab);

  const matchingProjects = FEATURED_PROJECTS.filter((p) => {
    if (effectiveFilter) {
      return p.disciplineId === effectiveFilter;
    }
    return true;
  });

  // Safe fallback: If user filtered by a discipline with no featured items, show all 6 with a notice
  const displayProjects = matchingProjects.length > 0 ? matchingProjects : FEATURED_PROJECTS;
  const isFilteredEmpty = effectiveFilter && matchingProjects.length === 0;

  const currentDisciplineObj = DISCIPLINES.find((d) => d.id === effectiveFilter);

  // Available filter tabs based on disciplines present in featured projects
  const filterTabs = [
    { id: "all", label: "All (6)" },
    { id: "iot", label: "IoT" },
    { id: "robotics", label: "Robotics" },
    { id: "renewable-energy", label: "Renewable" },
    { id: "mechanical", label: "Mechanical" },
    { id: "instrumentation", label: "Instrumentation" },
    { id: "electrical", label: "Electrical" },
  ];

  return (
    <section id="projects-section" className="py-10 bg-[#f8faf7] border-b border-black/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Bar */}
        <div className="bb-reveal flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-5 border-b border-black/10 gap-3">
          <div className="flex items-center space-x-2">
            <span className="text-[#84cc16] font-black text-lg tracking-tighter">||</span>
            <h2 className="text-sm sm:text-base font-black text-black tracking-tight uppercase">
              FEATURED PROJECTS
            </h2>
            <span className="text-[#a3e635] font-black text-sm tracking-tighter hidden sm:inline">
              {"///////"}
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-zinc-200 text-zinc-700 font-bold ml-2">
              {displayProjects.length} Verified Blueprints
            </span>
          </div>

          <div className="flex items-center space-x-3">
            {effectiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab("all");
                  onClearFilter?.();
                }}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-zinc-100 hover:bg-zinc-200 border border-zinc-300 text-xs font-mono text-zinc-700 transition-colors cursor-pointer"
              >
                <span>Filtered: {currentDisciplineObj?.name || effectiveFilter}</span>
                <X className="w-3 h-3 ml-1" />
              </button>
            )}

            <Link
              href="/projects"
              className="inline-flex items-center space-x-1 text-xs font-bold text-black hover:text-[#84cc16] transition-colors"
            >
              <span>Explore All Projects</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Quick Filter Pills with smooth selection feedback */}
        <div className="bb-reveal bb-delay-1 flex items-center space-x-1.5 overflow-x-auto pb-3 mb-6 scrollbar-none text-xs">
          <span className="text-[11px] font-mono text-zinc-400 uppercase mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Filter:
          </span>
          {filterTabs.map((tab) => {
            const isTabActive =
              (tab.id === "all" && !effectiveFilter) || effectiveFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === "all") {
                    onClearFilter?.();
                  }
                }}
                className={`px-3 py-1 rounded-full font-mono text-xs transition-all flex-shrink-0 cursor-pointer ${
                  isTabActive
                    ? "bg-[#ccff00] text-black border-2 border-black font-bold shadow-[2px_2px_0px_0px_#000]"
                    : "bg-white text-zinc-700 border border-zinc-300 hover:border-black hover:text-black hover:shadow-brutal-sm"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Informational banner if filtered discipline had no dedicated featured project */}
        {isFilteredEmpty && (
          <div className="mb-6 p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-center justify-between animate-in">
            <span>
              <strong>Note:</strong> No featured demonstration project is currently tagged under{" "}
              <em>{currentDisciplineObj?.name}</em>. Showing all 6 core engineering blueprints below.
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveTab("all");
                onClearFilter?.();
              }}
              className="ml-3 font-mono font-bold underline hover:text-black cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        )}

        {/* Project Cards Grid with clean vertical elevation and clip-path */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayProjects.map((project, idx) => {
            const delayClass = `bb-delay-${(idx % 6) + 1}`;
            return (
              <div
                key={project.id}
                onClick={() => setSelectedProject(project)}
                className={`bb-reveal ${delayClass} tech-border-draw group bg-white border border-black rounded-2xl overflow-hidden shadow-brutal-sm hover:shadow-brutal hover:-translate-y-1 transition-all duration-200 cursor-pointer flex flex-col justify-between`}
              >
                <div>
                  {/* Real Project Photograph with Difficulty Badge and subtle zoom */}
                  <div className="relative w-full h-44 sm:h-48 overflow-hidden bg-zinc-100 border-b border-black">
                    <img
                      src={project.imageUrl}
                      alt={project.imageAlt}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-104"
                      loading="lazy"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />

                    {/* Difficulty Tag Overlay */}
                    <div className="absolute top-3 left-3 z-10 flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-sm border border-black text-white text-[10px] font-mono font-bold shadow-sm">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          project.difficulty === "Beginner"
                            ? "bg-[#ccff00]"
                            : project.difficulty === "Intermediate"
                            ? "bg-amber-400"
                            : "bg-rose-400"
                        }`}
                      />
                      <span>{project.difficultyBadge || project.difficulty}</span>
                    </div>

                    {/* Discipline Code */}
                    <div className="absolute top-3 right-3 z-10 px-2 py-0.5 rounded bg-white/90 border border-black text-[10px] font-mono font-bold text-black shadow-sm">
                      {project.disciplineName}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4">
                    <h3 className="text-base font-black text-black group-hover:text-zinc-800 transition-colors">
                      {project.title}
                    </h3>

                    <p className="mt-1 text-xs text-zinc-600 line-clamp-2 leading-relaxed">
                      {project.subtitle || project.shortDescription}
                    </p>

                    {/* Components Tag Preview */}
                    <div className="mt-3 flex flex-wrap gap-1">
                      {project.componentsPreview.slice(0, 3).map((comp, i) => (
                        <span
                          key={i}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200"
                        >
                          {comp.name}
                        </span>
                      ))}
                      {project.componentsPreview.length > 3 && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-500">
                          +{project.componentsPreview.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Card Footer */}
                <div className="p-4 pt-3 border-t border-zinc-200 flex items-center justify-between text-xs">
                  <span className="text-zinc-500 font-mono text-[11px] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-zinc-400" />
                    {project.estimatedTime}
                  </span>

                  <div className="w-7 h-7 rounded-full bg-black group-hover:bg-[#ccff00] text-white group-hover:text-black border border-black flex items-center justify-center transition-colors">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ProjectDetailsModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </section>
  );
}
