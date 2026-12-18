"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  X,
  FolderGit2,
  Boxes,
  Compass,
  ArrowRight,
} from "lucide-react";
import { ALL_PROJECTS as FEATURED_PROJECTS, DISCIPLINES, ALL_COMPONENTS as COMPONENT_ITEMS } from "@/data/catalogueData";
import { EngineeringProject } from "@/data/types";

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProject: (project: EngineeringProject) => void;
}

export default function GlobalSearchModal({
  isOpen,
  onClose,
  onSelectProject,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.toLowerCase().trim();

  const matchedProjects = FEATURED_PROJECTS.filter(
    (p) =>
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.shortDescription.toLowerCase().includes(q) ||
      p.disciplineName.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q))
  );

  const matchedDisciplines = DISCIPLINES.filter(
    (d) =>
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.shortDescription.toLowerCase().includes(q) ||
      d.subcategories.some((s) => s.toLowerCase().includes(q))
  );

  const matchedComponents = COMPONENT_ITEMS.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.shortDescription.toLowerCase().includes(q) ||
      c.categoryName.toLowerCase().includes(q)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="relative w-full max-w-2xl bg-white border-2 border-black rounded-2xl shadow-brutal-lg overflow-hidden flex flex-col scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3 border-b-2 border-black bg-[#f8faf7]">
          <Search className="w-5 h-5 text-black mr-2.5 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, components, disciplines..."
            className="w-full bg-transparent text-sm sm:text-base text-black placeholder-zinc-400 focus:outline-none font-medium"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="p-1 rounded text-zinc-500 hover:text-black mr-2"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 rounded bg-zinc-200 text-[10px] font-mono text-zinc-700 hover:text-black border border-zinc-300"
          >
            ESC
          </button>
        </div>

        {/* Results Container */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4 bg-white">
          {/* Projects Results */}
          {matchedProjects.length > 0 && (
            <div>
              <div className="flex items-center space-x-1.5 text-xs font-mono font-bold text-black uppercase mb-2">
                <FolderGit2 className="w-3.5 h-3.5" />
                <span>Projects ({matchedProjects.length})</span>
              </div>
              <div className="space-y-1.5">
                {matchedProjects.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => {
                      onClose();
                      onSelectProject(p);
                    }}
                    className="p-2.5 rounded-xl bg-[#f8faf7] hover:bg-[#f2fce2] border border-zinc-200 hover:border-black cursor-pointer flex items-center justify-between transition-colors group"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-black">
                          {p.title}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-zinc-200 text-zinc-700">
                          {p.difficulty}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 line-clamp-1 mt-0.5">
                        {p.shortDescription}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-black flex-shrink-0 ml-2" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Components Results */}
          {matchedComponents.length > 0 && (
            <div>
              <div className="flex items-center space-x-1.5 text-xs font-mono font-bold text-black uppercase mb-2">
                <Boxes className="w-3.5 h-3.5" />
                <span>Components ({matchedComponents.length})</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {matchedComponents.slice(0, 6).map((c) => (
                  <a
                    key={c.id}
                    href={`/components/${c.id}`}
                    onClick={onClose}
                    className="p-2 rounded-xl bg-[#f8faf7] hover:bg-[#f2fce2] border border-zinc-200 hover:border-black text-left transition-colors flex items-center space-x-2.5"
                  >
                    <div className="w-8 h-8 rounded-lg overflow-hidden bg-white border border-zinc-200 p-0.5 flex-shrink-0">
                      <img src={c.imageUrl} alt={c.name} className="w-full h-full object-contain" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-black truncate">{c.name}</div>
                      <div className="text-[10px] font-mono text-zinc-500 truncate">{c.categoryName}</div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Disciplines Results */}
          {matchedDisciplines.length > 0 && (
            <div>
              <div className="flex items-center space-x-1.5 text-xs font-mono font-bold text-black uppercase mb-2">
                <Compass className="w-3.5 h-3.5" />
                <span>Disciplines ({matchedDisciplines.length})</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {matchedDisciplines.map((d) => (
                  <a
                    key={d.id}
                    href={`/projects?discipline=${d.id}`}
                    onClick={onClose}
                    className="p-2 rounded-xl bg-[#f8faf7] hover:bg-[#f2fce2] border border-zinc-200 hover:border-black text-left transition-colors flex items-center justify-between"
                  >
                    <span className="text-xs font-bold text-black truncate">{d.name}</span>
                    <span className="text-[10px] font-mono text-zinc-500">{d.disciplineCode}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-black/10 bg-[#f8faf7] flex items-center justify-between text-[11px] font-mono text-zinc-500">
          <span>Navigate with mouse or enter</span>
          <span>BUILDBENCH GLOBAL INDEX</span>
        </div>
      </div>
    </div>
  );
}
