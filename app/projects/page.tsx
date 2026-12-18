"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProjectDetailsModal from "@/components/ProjectDetailsModal";
import GlobalSearchModal from "@/components/GlobalSearchModal";
import { ALL_PROJECTS as FEATURED_PROJECTS, DISCIPLINES } from "@/data/catalogueData";
import { EngineeringProject } from "@/data/types";
import {
  FolderGit2,
  Clock,
  ArrowRight,
  Search,
  ArrowLeft,
  X,
  SlidersHorizontal,
  CheckCircle2,
  DollarSign,
} from "lucide-react";

function ProjectsContent() {
  const searchParams = useSearchParams();
  const initialDiscipline = searchParams.get("discipline") || "all";

  const [selectedDiscipline, setSelectedDiscipline] = useState<string>(initialDiscipline);
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"title" | "difficulty" | "time" | "components">("title");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [selectedProject, setSelectedProject] = useState<EngineeringProject | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const difficultyWeight: Record<string, number> = {
    Beginner: 1,
    Intermediate: 2,
    Advanced: 3,
  };

  const filteredProjects = FEATURED_PROJECTS.filter((p) => {
    if (selectedDiscipline !== "all" && p.disciplineId !== selectedDiscipline) {
      return false;
    }
    if (selectedDifficulty !== "all" && p.difficulty !== selectedDifficulty) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const inTitle = p.title.toLowerCase().includes(q);
      const inDesc = (p.description || p.shortDescription).toLowerCase().includes(q);
      const inDiscipline = p.disciplineName.toLowerCase().includes(q);
      const inTags = p.tags.some((t) => t.toLowerCase().includes(q));
      const inComponents = p.componentsPreview?.some((c) => c.name.toLowerCase().includes(q));

      return inTitle || inDesc || inDiscipline || inTags || inComponents;
    }
    return true;
  }).sort((a, b) => {
    let comparison = 0;
    if (sortBy === "title") {
      comparison = a.title.localeCompare(b.title);
    } else if (sortBy === "difficulty") {
      comparison = (difficultyWeight[a.difficulty] || 0) - (difficultyWeight[b.difficulty] || 0);
    } else if (sortBy === "time") {
      comparison = a.estimatedTime.localeCompare(b.estimatedTime);
    } else if (sortBy === "components") {
      comparison = (a.componentsPreview?.length || 0) - (b.componentsPreview?.length || 0);
    }
    return sortOrder === "asc" ? comparison : -comparison;
  });

  const resetFilters = () => {
    setSelectedDiscipline("all");
    setSelectedDifficulty("all");
    setSearchQuery("");
    setSortBy("title");
    setSortOrder("asc");
  };

  return (
    <div className="min-h-screen bg-[#f8faf7] text-black flex flex-col font-sans">
      <Navbar onOpenSearch={() => setIsSearchOpen(true)} />

      <main className="flex-1 pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        {/* Breadcrumb & Header */}
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center space-x-1.5 text-xs font-mono font-bold text-zinc-600 hover:text-black mb-3 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Workspace</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-black/15">
            <div>
              <div className="flex items-center space-x-1.5 mb-1">
                <span className="text-[#84cc16] font-black text-lg tracking-tighter">||</span>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-black">
                  PROJECT REPOSITORY & BLUEPRINTS
                </span>
                <span className="text-[#a3e635] font-black text-xs">{"///////"}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-black tracking-tight">
                Engineering Projects
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-zinc-600 max-w-2xl">
                Browse schematics, firmware code, bills of materials, and assembly guides across all engineering disciplines.
              </p>
            </div>

            <span className="text-xs font-mono px-3 py-1.5 rounded-full bg-white border border-black text-black font-bold shadow-brutal-sm">
              {filteredProjects.length} of {FEATURED_PROJECTS.length} Demonstration Projects
            </span>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 mb-6">
          {/* Search Box */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by project name, sensor, tool, or keyword..."
              className="w-full pl-10 pr-9 py-2.5 bg-white border-2 border-black rounded-xl text-xs sm:text-sm text-black placeholder-zinc-400 focus:outline-none shadow-brutal-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-black"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Discipline Dropdown */}
          <div className="md:col-span-3">
            <select
              value={selectedDiscipline}
              onChange={(e) => setSelectedDiscipline(e.target.value)}
              className="w-full py-2.5 px-3 bg-white border-2 border-black rounded-xl text-xs sm:text-sm text-black focus:outline-none shadow-brutal-sm font-mono cursor-pointer"
            >
              <option value="all">All Disciplines ({DISCIPLINES.length})</option>
              {DISCIPLINES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty Dropdown */}
          <div className="md:col-span-2">
            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              className="w-full py-2.5 px-3 bg-white border-2 border-black rounded-xl text-xs sm:text-sm text-black focus:outline-none shadow-brutal-sm font-mono cursor-pointer"
            >
              <option value="all">All Levels</option>
              <option value="Beginner">Beginner (Easy)</option>
              <option value="Intermediate">Intermediate (Medium)</option>
              <option value="Advanced">Advanced (Hard)</option>
            </select>
          </div>

          {/* Sort Dropdown */}
          <div className="md:col-span-2 flex space-x-1.5">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="flex-1 py-2.5 px-2.5 bg-white border-2 border-black rounded-xl text-xs text-black focus:outline-none shadow-brutal-sm font-mono cursor-pointer"
            >
              <option value="title">Title</option>
              <option value="difficulty">Difficulty</option>
              <option value="time">Time</option>
              <option value="components">BOM Count</option>
            </select>

            <button
              type="button"
              onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
              className="px-2.5 py-2.5 bg-white border-2 border-black rounded-xl text-xs font-mono font-bold hover:bg-[#ccff00] transition-colors shadow-brutal-sm"
              title="Toggle Ascending / Descending"
            >
              {sortOrder === "asc" ? "↑" : "↓"}
            </button>
          </div>
        </div>

        {/* Quick Discipline Filter Pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          <button
            type="button"
            onClick={() => setSelectedDiscipline("all")}
            className={`px-3 py-1 rounded-full text-xs font-mono font-bold transition-all border ${
              selectedDiscipline === "all"
                ? "bg-black text-[#ccff00] border-black shadow-brutal-sm"
                : "bg-white text-zinc-700 border-zinc-300 hover:border-black"
            }`}
          >
            All Projects ({FEATURED_PROJECTS.length})
          </button>
          {DISCIPLINES.filter((d) => FEATURED_PROJECTS.some((p) => p.disciplineId === d.id)).map((disc) => {
            const count = FEATURED_PROJECTS.filter((p) => p.disciplineId === disc.id).length;
            const isSelected = selectedDiscipline === disc.id;

            return (
              <button
                key={disc.id}
                type="button"
                onClick={() => setSelectedDiscipline(disc.id)}
                className={`px-3 py-1 rounded-full text-xs font-mono font-bold transition-all border ${
                  isSelected
                    ? "bg-[#ccff00] text-black border-black shadow-brutal-sm"
                    : "bg-white text-zinc-700 border-zinc-300 hover:border-black"
                }`}
              >
                {disc.name.split(" ")[0]} ({count})
              </button>
            );
          })}
        </div>

        {/* Projects Grid */}
        {filteredProjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <div
                key={project.id}
                className="group bg-white border border-black rounded-2xl overflow-hidden shadow-brutal-sm hover:shadow-brutal hover:-translate-y-1 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="relative w-full h-48 overflow-hidden bg-zinc-100 border-b border-black">
                    <img
                      src={project.imageUrl}
                      alt={project.imageAlt}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />

                    <div className="absolute top-3 left-3 z-10 flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-black/85 text-white text-[10px] font-mono font-bold">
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

                    <div className="absolute top-3 right-3 z-10 px-2 py-0.5 rounded bg-white/95 border border-black text-[10px] font-mono font-bold text-black shadow-sm">
                      {project.disciplineName}
                    </div>
                  </div>

                  <div className="p-5">
                    <Link
                      href={`/projects/${project.id}`}
                      className="text-lg font-black text-black group-hover:text-[#84cc16] transition-colors block mb-1"
                    >
                      {project.title}
                    </Link>
                    <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed mb-3">
                      {project.shortDescription}
                    </p>

                    {/* Component Requirements Preview */}
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {project.componentsPreview.slice(0, 3).map((comp, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-800 border border-zinc-200"
                        >
                          {comp.name}
                        </span>
                      ))}
                      {project.componentsPreview.length > 3 && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-200 text-zinc-700">
                          +{project.componentsPreview.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Card Actions */}
                <div className="p-4 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center space-x-3 text-zinc-600 text-[11px]">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-zinc-400" />
                      {project.estimatedTime}
                    </span>
                    {project.estimatedCost && (
                      <span className="text-black font-bold">
                        {project.estimatedCost}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="text-[11px] font-bold text-zinc-600 hover:text-black underline cursor-pointer"
                    >
                      Quick View
                    </button>

                    <Link
                      href={`/projects/${project.id}`}
                      className="px-3 py-1 rounded-full bg-black text-[#ccff00] text-[11px] font-bold hover:bg-zinc-800 transition-colors flex items-center space-x-1"
                    >
                      <span>Blueprint</span>
                      <span>→</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Empty Search Results State */
          <div className="bg-white border-2 border-black rounded-3xl p-12 text-center shadow-brutal">
            <FolderGit2 className="w-12 h-12 text-zinc-400 mx-auto mb-4" />
            <h3 className="text-xl font-black text-black mb-2">No Projects Match Selected Filters</h3>
            <p className="text-xs sm:text-sm text-zinc-600 max-w-md mx-auto mb-6 font-mono">
              No engineering projects match &ldquo;{searchQuery}&rdquo; in {selectedDiscipline} ({selectedDifficulty}).
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 rounded-full bg-black text-[#ccff00] text-xs font-mono font-bold shadow-brutal-sm hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        )}
      </main>

      <Footer />

      <ProjectDetailsModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectProject={(p) => setSelectedProject(p)}
      />
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8faf7] text-black p-8 font-mono">Loading Projects...</div>}>
      <ProjectsContent />
    </Suspense>
  );
}
