"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  ChevronDown,
  Search,
  User,
  Menu,
  X,
  Compass,
  Plus,
  Layers,
  Sparkles,
  Cpu,
  Zap,
  Cog,
  Binary,
  Bot,
  Building2,
  Radio,
  SunMedium,
  Gauge,
  Box,
  Wrench,
} from "lucide-react";
import { DISCIPLINES } from "@/data/mockData";

interface NavbarProps {
  onOpenSearch?: () => void;
  onReplayIntro?: () => void;
}

// Component category data for the Components dropdown
const componentCategories = [
  { name: "Microcontrollers", href: "/components?cat=microcontrollers", icon: Cpu },
  { name: "Sensors", href: "/components?cat=sensors", icon: Sparkles },
  { name: "Motors & Actuators", href: "/components?cat=motors", icon: Cog },
  { name: "Communication", href: "/components?cat=communication", icon: Radio },
  { name: "Passive Components", href: "/components?cat=passive", icon: Layers },
  { name: "Prototyping", href: "/components?cat=prototyping", icon: Box },
];

// Discipline icons for the mega-menu
const disciplineIcons: Record<string, React.ElementType> = {
  electronics: Cpu,
  electrical: Zap,
  mechanical: Cog,
  "computer-science": Binary,
  robotics: Bot,
  civil: Building2,
  iot: Radio,
  "renewable-energy": SunMedium,
  instrumentation: Gauge,
  materials: Layers,
};

export default function Navbar({ onOpenSearch, onReplayIntro }: NavbarProps) {
  const pathname = usePathname();
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleDropdown = (name: string) => {
    setActiveDropdown(activeDropdown === name ? null : name);
  };

  const navLinks = [
    { name: "Home", href: "/", icon: Home },
    { name: "Projects", href: "/projects", hasDropdown: true },
    { name: "Components", href: "/components", hasDropdown: true },
    { name: "Build Engine", href: "/build-engine", isSpecial: true },
    { name: "Simulation Lab", href: "/simulation-lab", hasDropdown: true },
    { name: "Learning", href: "/learning", hasDropdown: true },
    { name: "Community", href: "/community" },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
        scrolled
          ? "bg-white/95 backdrop-blur-md border-b border-black/15 shadow-[0_2px_10px_rgba(0,0,0,0.06)]"
          : "bg-white/90 backdrop-blur-sm border-b border-black/10"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18">
          {/* Logo & Tagline */}
          <Link href="/" className="flex items-center space-x-2.5 group">
            {/* 3D Wireframe Isometric Hexagon / Cube Logo */}
            <div className="relative w-9 h-9 flex items-center justify-center">
              <svg width="32" height="32" viewBox="0 0 36 36" className="w-8 h-8">
                {/* Cube faces */}
                <polygon points="18,3 32,11 18,19 4,11" fill="#ccff00" stroke="#0a0c0a" strokeWidth="2.5" />
                <polygon points="4,11 18,19 18,33 4,25" fill="#0a0c0a" stroke="#0a0c0a" strokeWidth="2.5" />
                <polygon points="18,19 32,11 32,25 18,33" fill="#ffffff" stroke="#0a0c0a" strokeWidth="2.5" />
                {/* Wireframe internal accent */}
                <circle cx="18" cy="19" r="2.5" fill="#ccff00" />
              </svg>
            </div>

            <div className="flex flex-col">
              <span className="text-xl font-black tracking-tight text-ink-pure leading-none">
                BuildBench
              </span>
              <span className="text-[11px] font-mono text-zinc-500 font-semibold tracking-tight mt-0.5">
                From Idea to Reality.
              </span>
            </div>
          </Link>

          {/* Center Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-1.5" ref={menuRef}>
            {navLinks.map((link) => {
              const isActive = pathname === link.href;

              if (link.name === "Home") {
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      isActive
                        ? "bg-[#ccff00] text-black border border-black shadow-[1.5px_1.5px_0px_0px_#0a0c0a]"
                        : "text-zinc-700 hover:text-black hover:bg-zinc-100"
                    }`}
                  >
                    <Home className="w-3.5 h-3.5 fill-current" />
                    <span>Home</span>
                  </Link>
                );
              }

              if (link.hasDropdown && link.name === "Projects") {
                return (
                  <div key={link.name} className="relative">
                    <button
                      type="button"
                      onClick={() => toggleDropdown("projects")}
                      className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        pathname.startsWith("/projects") || activeDropdown === "projects"
                          ? "text-black bg-zinc-100"
                          : "text-zinc-700 hover:text-black hover:bg-zinc-100"
                      }`}
                    >
                      <span>Projects</span>
                      <ChevronDown className={`w-3 h-3 text-zinc-600 transition-transform ${activeDropdown === "projects" ? "rotate-180" : ""}`} />
                    </button>

                    {/* Disciplines mega dropdown */}
                    {activeDropdown === "projects" && (
                      <div className="absolute left-0 mt-2 w-[520px] bg-white border-2 border-black rounded-xl p-4 shadow-brutal z-50 animate-in fade-in duration-150">
                        <div className="flex items-center justify-between pb-2 mb-3 border-b border-zinc-200">
                          <span className="text-xs font-mono font-bold uppercase tracking-wider text-black flex items-center gap-1.5">
                            <span className="text-[#a3e635]">||</span> Engineering Disciplines
                          </span>
                          <Link
                            href="/projects"
                            onClick={() => setActiveDropdown(null)}
                            className="text-xs font-mono text-zinc-600 hover:text-black hover:underline"
                          >
                            All Projects →
                          </Link>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 max-h-[320px] overflow-y-auto">
                          {DISCIPLINES.map((d) => {
                            const DIcon = disciplineIcons[d.id] || Cpu;
                            return (
                              <Link
                                key={d.id}
                                href={`/projects?discipline=${d.id}`}
                                onClick={() => setActiveDropdown(null)}
                                className="p-2.5 rounded-lg hover:bg-[#f4f6f0] border border-transparent hover:border-zinc-300 text-left transition-colors flex items-center space-x-2.5"
                              >
                                <div className="w-8 h-8 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center flex-shrink-0">
                                  <DIcon className="w-4 h-4 text-zinc-700" />
                                </div>
                                <div className="min-w-0">
                                  <span className="text-xs font-bold text-zinc-900 block truncate">
                                    {d.name}
                                  </span>
                                  <span className="text-[10px] font-mono text-zinc-500">
                                    {d.disciplineCode}
                                  </span>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              if (link.hasDropdown && link.name === "Components") {
                return (
                  <div key={link.name} className="relative">
                    <button
                      type="button"
                      onClick={() => toggleDropdown("components")}
                      className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        pathname.startsWith("/components") || activeDropdown === "components"
                          ? "text-black bg-zinc-100"
                          : "text-zinc-700 hover:text-black hover:bg-zinc-100"
                      }`}
                    >
                      <span>Components</span>
                      <ChevronDown className={`w-3 h-3 text-zinc-600 transition-transform ${activeDropdown === "components" ? "rotate-180" : ""}`} />
                    </button>

                    {/* Components dropdown */}
                    {activeDropdown === "components" && (
                      <div className="absolute left-0 mt-2 w-[320px] bg-white border-2 border-black rounded-xl p-4 shadow-brutal z-50 animate-in fade-in duration-150">
                        <div className="flex items-center justify-between pb-2 mb-3 border-b border-zinc-200">
                          <span className="text-xs font-mono font-bold uppercase tracking-wider text-black flex items-center gap-1.5">
                            <span className="text-[#a3e635]">||</span> Component Categories
                          </span>
                          <Link
                            href="/components"
                            onClick={() => setActiveDropdown(null)}
                            className="text-xs font-mono text-zinc-600 hover:text-black hover:underline"
                          >
                            All →
                          </Link>
                        </div>
                        <div className="space-y-1">
                          {componentCategories.map((cat) => {
                            const CIcon = cat.icon;
                            return (
                              <Link
                                key={cat.name}
                                href={cat.href}
                                onClick={() => setActiveDropdown(null)}
                                className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-[#f4f6f0] border border-transparent hover:border-zinc-300 transition-colors"
                              >
                                <div className="w-7 h-7 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center flex-shrink-0">
                                  <CIcon className="w-3.5 h-3.5 text-zinc-700" />
                                </div>
                                <span className="text-xs font-bold text-zinc-900">
                                  {cat.name}
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              if (link.hasDropdown && link.name === "Learning") {
                return (
                  <div key={link.name} className="relative">
                    <button
                      type="button"
                      onClick={() => toggleDropdown("learning")}
                      className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        pathname.startsWith("/learning") || activeDropdown === "learning"
                          ? "text-black bg-zinc-100"
                          : "text-zinc-700 hover:text-black hover:bg-zinc-100"
                      }`}
                    >
                      <span>Learning</span>
                      <ChevronDown className={`w-3 h-3 text-zinc-600 transition-transform ${activeDropdown === "learning" ? "rotate-180" : ""}`} />
                    </button>

                    {/* Learning dropdown */}
                    {activeDropdown === "learning" && (
                      <div className="absolute left-0 mt-2 w-[280px] bg-white border-2 border-black rounded-xl p-4 shadow-brutal z-50 animate-in fade-in duration-150">
                        <div className="flex items-center justify-between pb-2 mb-3 border-b border-zinc-200">
                          <span className="text-xs font-mono font-bold uppercase tracking-wider text-black flex items-center gap-1.5">
                            <span className="text-[#a3e635]">||</span> Learning Hub
                          </span>
                        </div>
                        <div className="space-y-1">
                          <Link
                            href="/learning"
                            onClick={() => setActiveDropdown(null)}
                            className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-[#f4f6f0] border border-transparent hover:border-zinc-300 transition-colors"
                          >
                            <span className="text-xs font-bold text-zinc-900">Getting Started Guides</span>
                          </Link>
                          <Link
                            href="/learning"
                            onClick={() => setActiveDropdown(null)}
                            className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-[#f4f6f0] border border-transparent hover:border-zinc-300 transition-colors"
                          >
                            <span className="text-xs font-bold text-zinc-900">Component Tutorials</span>
                          </Link>
                          <Link
                            href="/learning"
                            onClick={() => setActiveDropdown(null)}
                            className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-[#f4f6f0] border border-transparent hover:border-zinc-300 transition-colors"
                          >
                            <span className="text-xs font-bold text-zinc-900">Project Walkthroughs</span>
                          </Link>
                          <Link
                            href="/learning/rover-build"
                            onClick={() => setActiveDropdown(null)}
                            className="flex items-center justify-between space-x-2.5 p-2 rounded-lg hover:bg-[#f4f6f0] border border-transparent hover:border-zinc-300 transition-colors"
                          >
                            <span className="text-xs font-bold text-zinc-900">Rover Build Track</span>
                            <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-black text-[#ccff00]">
                              10 STEPS
                            </span>
                          </Link>
                          <div className="pt-2 mt-1 border-t border-zinc-200">
                            <span className="text-[10px] font-mono text-zinc-500 block px-2">
                              More learning content coming soon
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              if (link.hasDropdown && link.name === "Simulation Lab") {
                return (
                  <div key={link.name} className="relative">
                    <button
                      type="button"
                      onClick={() => toggleDropdown("simulation")}
                      className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        pathname.startsWith("/simulation-lab") ||
                        pathname.startsWith("/circuit-studio") ||
                        pathname.startsWith("/workshop-3d") ||
                        activeDropdown === "simulation"
                          ? "text-black bg-zinc-100"
                          : "text-zinc-700 hover:text-black hover:bg-zinc-100"
                      }`}
                    >
                      <span>Simulation Lab</span>
                      <ChevronDown
                        className={`w-3 h-3 text-zinc-600 transition-transform ${
                          activeDropdown === "simulation" ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {activeDropdown === "simulation" && (
                      <div className="absolute left-0 mt-2 w-[280px] bg-white border-2 border-black rounded-xl p-3 shadow-brutal z-50 animate-in fade-in duration-150 space-y-1">
                        <Link
                          href="/simulation-lab"
                          onClick={() => setActiveDropdown(null)}
                          className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-[#f4f6f0] border border-transparent hover:border-zinc-300 transition-colors"
                        >
                          <div className="w-7 h-7 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center flex-shrink-0">
                            <Zap className="w-3.5 h-3.5 text-black" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-zinc-900 block">Simulation Lab</span>
                            <span className="text-[10px] text-zinc-500 font-mono">Calculations & physics demos</span>
                          </div>
                        </Link>

                        <Link
                          href="/circuit-studio"
                          onClick={() => setActiveDropdown(null)}
                          className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-[#f4f6f0] border border-transparent hover:border-zinc-300 transition-colors"
                        >
                          <div className="w-7 h-7 rounded-lg bg-[#ccff00] border border-black flex items-center justify-center flex-shrink-0">
                            <Layers className="w-3.5 h-3.5 text-black" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-zinc-900 block">Circuit Studio</span>
                            <span className="text-[10px] text-zinc-500 font-mono">Schematic wiring canvas</span>
                          </div>
                        </Link>

                        <Link
                          href="/workshop-3d"
                          onClick={() => setActiveDropdown(null)}
                          className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-[#f4f6f0] border border-transparent hover:border-zinc-300 transition-colors"
                        >
                          <div className="w-7 h-7 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center flex-shrink-0">
                            <Box className="w-3.5 h-3.5 text-black" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-zinc-900 block">3D Workshop</span>
                            <span className="text-[10px] text-zinc-500 font-mono">Three.js assembly viewport</span>
                          </div>
                        </Link>
                      </div>
                    )}
                  </div>
                );
              }

              if (link.name === "Build Engine") {
                const isEngineActive = pathname === "/build-engine";
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all border ${
                      isEngineActive
                        ? "bg-[#ccff00] text-black border-black shadow-[2px_2px_0px_0px_#000]"
                        : "bg-white text-black border-black/40 hover:border-black hover:bg-[#ccff00]/30"
                    }`}
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Build Engine</span>
                    <span className="text-[9px] px-1 py-0.2 rounded bg-black text-[#ccff00] font-bold">
                      NEW
                    </span>
                  </Link>
                );
              }

              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    isActive
                      ? "text-black bg-zinc-100"
                      : "text-zinc-700 hover:text-black hover:bg-zinc-100"
                  }`}
                >
                  <span>{link.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Action Bar: Search input, Add button, Profile */}
          <div className="flex items-center space-x-2.5">
            {/* Search Pill Input */}
            <div
              onClick={onOpenSearch}
              className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200/80 border border-zinc-300 cursor-pointer transition-colors w-40 md:w-56"
            >
              <Search className="w-3.5 h-3.5 text-zinc-500" />
              <span className="text-xs text-zinc-500 font-sans truncate">
                Search...
              </span>
              <kbd className="hidden md:inline-block ml-auto text-[10px] font-mono px-1.5 py-0.2 rounded bg-white border border-zinc-300 text-zinc-500">
                /
              </kbd>
            </div>

            {/* Replay Intro Button */}
            {onReplayIntro && (
              <button
                type="button"
                onClick={onReplayIntro}
                className="hidden xl:flex items-center space-x-1 px-2.5 py-1 rounded-full border border-zinc-300 hover:border-black text-[11px] font-mono font-bold hover:bg-[#ccff00] text-zinc-700 hover:text-black transition-colors"
                title="Replay Cinematic Intro Animation"
              >
                <Sparkles className="w-3 h-3" />
                <span>Intro</span>
              </button>
            )}

            {/* Quick Add Pill */}
            <button
              type="button"
              onClick={onOpenSearch}
              className="w-8 h-8 rounded-full border border-zinc-300 hover:border-black flex items-center justify-center text-zinc-700 hover:text-black transition-colors"
              title="Quick Add Blueprint"
            >
              <Plus className="w-4 h-4" />
            </button>

            {/* Profile Avatar Icon */}
            <Link
              href="/community"
              className="w-8 h-8 rounded-full bg-black flex items-center justify-center text-white hover:bg-zinc-800 transition-colors shadow-sm"
              title="Engineer Profile"
            >
              <User className="w-4 h-4" />
            </Link>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-1.5 rounded-lg border border-zinc-300 text-zinc-800 hover:bg-zinc-100"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-white border-b-2 border-black px-4 pt-3 pb-6 space-y-3">
          <div className="space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-bold ${
                  pathname === link.href
                    ? "bg-[#ccff00] text-black border border-black shadow-[2px_2px_0px_0px_#000]"
                    : "text-zinc-800 hover:bg-zinc-100"
                }`}
              >
                {link.name}
              </Link>
            ))}

            {/* Mobile Workspace Shortcuts */}
            <div className="grid grid-cols-2 gap-2 pt-1 pb-1">
              <Link
                href="/circuit-studio"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 rounded-lg bg-[#ccff00] text-black border border-black font-bold text-xs flex items-center justify-center space-x-1"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Circuit Studio</span>
              </Link>
              <Link
                href="/workshop-3d"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 rounded-lg bg-zinc-100 text-black border border-black font-bold text-xs flex items-center justify-center space-x-1"
              >
                <Box className="w-3.5 h-3.5" />
                <span>3D Workshop</span>
              </Link>
            </div>
          </div>

          {/* Mobile: Discipline shortcuts */}
          <div className="pt-2 border-t border-zinc-200">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-bold block mb-2">
              Browse Disciplines
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {DISCIPLINES.slice(0, 6).map((disc) => (
                <Link
                  key={disc.id}
                  href={`/projects?discipline=${disc.id}`}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="px-2 py-1.5 text-xs font-mono font-medium rounded bg-zinc-100 text-zinc-800 truncate"
                >
                  {disc.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Mobile: Component category shortcuts */}
          <div className="pt-2 border-t border-zinc-200">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-bold block mb-2">
              Component Categories
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {componentCategories.map((cat) => (
                <Link
                  key={cat.name}
                  href={cat.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="px-2 py-1.5 text-xs font-mono font-medium rounded bg-zinc-100 text-zinc-800 truncate"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Mobile: Search bar */}
          <div className="pt-2 border-t border-zinc-200">
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                onOpenSearch?.();
              }}
              className="w-full flex items-center space-x-2 px-3 py-2.5 rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-600 text-sm"
            >
              <Search className="w-4 h-4" />
              <span>Search projects, components...</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
