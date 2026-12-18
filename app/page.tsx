"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import DiscoveryCards from "@/components/DiscoveryCards";
import EngineeringDisciplines from "@/components/EngineeringDisciplines";
import FeaturedProjects from "@/components/FeaturedProjects";
import ComponentDiscovery from "@/components/ComponentDiscovery";
import SimulationLabPreview from "@/components/SimulationLabPreview";
import CommunityWorkflow from "@/components/CommunityWorkflow";
import Footer from "@/components/Footer";
import ScrollRevealProvider from "@/components/ScrollRevealProvider";
import GlobalSearchModal from "@/components/GlobalSearchModal";
import ComponentMatcherModal from "@/components/ComponentMatcherModal";
import IdeaMatcherModal from "@/components/IdeaMatcherModal";
import ProjectDetailsModal from "@/components/ProjectDetailsModal";
import { EngineeringProject } from "@/data/types";

// Dynamic import with ssr: false for GSAP multi-cursor intro
const IntroAnimation = dynamic(() => import("@/components/IntroAnimation"), {
  ssr: false,
});

export default function HomePage() {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isComponentMatcherOpen, setIsComponentMatcherOpen] = useState(false);
  const [isIdeaMatcherOpen, setIsIdeaMatcherOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<EngineeringProject | null>(null);
  const [selectedDisciplineFilter, setSelectedDisciplineFilter] = useState<string | null>(null);
  
  // Track intro replay key to allow forced re-runs
  const [introKey, setIntroKey] = useState<number>(1);
  const [playIntro, setPlayIntro] = useState<boolean>(true);

  // Check once per session on mount
  useEffect(() => {
    if (typeof sessionStorage !== "undefined") {
      const shown = sessionStorage.getItem("bb_intro_shown");
      if (shown === "true") {
        setPlayIntro(false);
      }
    }
  }, []);

  // Global search hotkey "/"
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/" && !["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName)) {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleHeroSearch = (query: string) => {
    setIsSearchOpen(true);
  };

  const handleDisciplineSelect = (disciplineId: string | null) => {
    setSelectedDisciplineFilter(disciplineId);
    const projElem = document.getElementById("projects-section");
    if (projElem) {
      projElem.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleReplayIntro = () => {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem("bb_intro_shown");
    }
    setPlayIntro(true);
    setIntroKey((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen bg-[#f8faf7] text-ink-pure flex flex-col font-sans selection:bg-[#ccff00] selection:text-black relative">
      {/* Cinematic Multi-Cursor Intro Animation (Runs once per session as a fixed overlay, non-blocking) */}
      {playIntro && (
        <IntroAnimation
          key={introKey}
          onComplete={() => setPlayIntro(false)}
        />
      )}

      {/* Main Page — 100% visible immediately, enhanced with safe progressive scroll reveals */}
      <ScrollRevealProvider>
        {/* Top Navbar */}
        <Navbar
          onOpenSearch={() => setIsSearchOpen(true)}
          onReplayIntro={handleReplayIntro}
        />

        {/* Main Content Sections */}
        <main className="flex-1 w-full page-fade-in">
          {/* 1. Hero Section with Animated Blueprint Grid & Assembly */}
          <Hero
            onSearchSubmit={handleHeroSearch}
            onStartBuilding={() => setIsIdeaMatcherOpen(true)}
          />

          {/* 2. Four Discovery Cards with Staggered Entrance & Hover Zoom */}
          <DiscoveryCards
            onOpenComponentMatcher={() => setIsComponentMatcherOpen(true)}
            onOpenIdeaMatcher={() => setIsIdeaMatcherOpen(true)}
          />

          {/* 3. Engineering Disciplines (All 10 Cards with Stagger & Hover Movement) */}
          <EngineeringDisciplines
            selectedDisciplineId={selectedDisciplineFilter}
            onSelectDiscipline={handleDisciplineSelect}
          />

          {/* 4. Featured Projects (All 6 Blueprints with Hover Zoom & Badges) */}
          <FeaturedProjects
            filterDisciplineId={selectedDisciplineFilter}
            onClearFilter={() => setSelectedDisciplineFilter(null)}
          />

          {/* 5. Component Library (All 5 Categories + All 13 Component Cards) */}
          <ComponentDiscovery />

          {/* 6. Simulation Lab Preview (4 Modules + Wasm/WebGPU Roadmap) */}
          <SimulationLabPreview />

          {/* 7. Community Workflow Pipeline (6 Stages + Verification Telemetry) */}
          <CommunityWorkflow />
        </main>

        {/* Industrial Footer with Replay Intro capability */}
        <Footer onReplayIntro={handleReplayIntro} />
      </ScrollRevealProvider>

      {/* Global Search Modal with Backdrop Blur & Scale-In Animation */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectProject={(proj) => setSelectedProject(proj)}
      />

      {/* "I Have Components" Inventory Matcher Modal */}
      <ComponentMatcherModal
        isOpen={isComponentMatcherOpen}
        onClose={() => setIsComponentMatcherOpen(false)}
        onSelectProject={(proj) => setSelectedProject(proj)}
      />

      {/* "I Want to Build" Concept Matcher Modal */}
      <IdeaMatcherModal
        isOpen={isIdeaMatcherOpen}
        onClose={() => setIsIdeaMatcherOpen(false)}
        onSelectProject={(proj) => setSelectedProject(proj)}
      />

      {/* Detailed Pinout / BOM Project Modal */}
      <ProjectDetailsModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
