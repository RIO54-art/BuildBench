"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ALL_COMPONENTS, ALL_PROJECTS, COMPONENT_CATEGORIES } from "@/data/catalogueData";
import {
  EngineeringProject,
  ComponentItem,
  InventoryItem,
  ProjectMatchResult,
  AlternativeComponent,
  CompatibilityWarning,
} from "@/data/types";
import {
  getInventory,
  setInventory,
  addToInventory as storeAdd,
  removeFromInventory as storeRemove,
  updateQuantity as storeUpdate,
  clearInventory as storeClear,
} from "@/lib/inventoryStore";
import {
  matchInventoryToProjects,
  matchInventoryToProject,
  searchProjectsByIdea,
  runCompatibilityChecks,
  findAlternatives,
} from "@/lib/buildEngine";
import {
  Search,
  Wrench,
  Cpu,
  Layers,
  Sparkles,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  ArrowRight,
  ArrowLeft,
  Lightbulb,
  ShieldCheck,
  ShieldAlert,
  Clock,
  DollarSign,
  Code2,
  Copy,
  Check,
  Tag,
  SlidersHorizontal,
  ExternalLink,
  RotateCcw,
  Zap,
  Box,
} from "lucide-react";

type ActiveTab = "inventory" | "projects" | "ideas" | "planner";

export default function BuildEnginePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("inventory");
  const [inventory, setLocalInventory] = useState<InventoryItem[]>([]);
  const [mounted, setMounted] = useState(false);

  // Inventory Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Idea Matcher state
  const [ideaQuery, setIdeaQuery] = useState("");

  // Build Planner state
  const [selectedProject, setSelectedProject] = useState<EngineeringProject | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [expandedStep, setExpandedStep] = useState<number | null>(1);

  // Initialize inventory from localStorage safely
  useEffect(() => {
    setMounted(true);
    const stored = getInventory();
    setLocalInventory(stored);
  }, []);

  // Update inventory helper
  const handleUpdateQty = (componentId: string, qty: number) => {
    storeUpdate(componentId, qty);
    setLocalInventory(getInventory());
  };

  const handleAddOne = (componentId: string) => {
    storeAdd(componentId, 1);
    setLocalInventory(getInventory());
  };

  const handleRemove = (componentId: string) => {
    storeRemove(componentId);
    setLocalInventory(getInventory());
  };

  const handleClear = () => {
    if (window.confirm("Clear all components from your workbench inventory?")) {
      storeClear();
      setLocalInventory([]);
    }
  };

  // Lookup map for inventory items
  const inventoryMap = useMemo(() => {
    const map = new Map<string, number>();
    inventory.forEach((i) => map.set(i.componentId, i.quantity));
    return map;
  }, [inventory]);

  const totalWorkbenchUnits = useMemo(() => {
    return inventory.reduce((sum, item) => sum + item.quantity, 0);
  }, [inventory]);

  // Filtered components for inventory builder
  const filteredComponents = useMemo(() => {
    return ALL_COMPONENTS.filter((comp) => {
      const matchCat = selectedCategory === "all" || comp.categoryId === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        comp.name.toLowerCase().includes(q) ||
        comp.manufacturer.toLowerCase().includes(q) ||
        comp.modelNumber.toLowerCase().includes(q) ||
        comp.subcategory.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [searchQuery, selectedCategory]);

  // Project matching calculations
  const matchResults = useMemo(() => {
    return matchInventoryToProjects(inventory);
  }, [inventory]);

  const canBuildProjects = useMemo(
    () => matchResults.filter((r) => r.status === "can-build"),
    [matchResults]
  );
  const partialProjects = useMemo(
    () => matchResults.filter((r) => r.status === "partial"),
    [matchResults]
  );
  const incompatibleProjects = useMemo(
    () => matchResults.filter((r) => r.status === "incompatible"),
    [matchResults]
  );

  // Idea search results
  const ideaResults = useMemo(() => {
    return searchProjectsByIdea(ideaQuery);
  }, [ideaQuery]);

  // Active project match details for Build Planner
  const activeProjectMatch = useMemo(() => {
    if (!selectedProject) return null;
    return matchInventoryToProject(inventory, selectedProject);
  }, [selectedProject, inventory]);

  const handleOpenPlanner = (project: EngineeringProject) => {
    setSelectedProject(project);
    setActiveTab("planner");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#f8faf7] text-black flex flex-col font-sans selection:bg-[#ccff00] selection:text-black">
      <Navbar />

      <main className="flex-1 pb-20">
        {/* Header Hero Banner */}
        <section className="bg-black text-white pt-24 pb-10 px-4 sm:px-6 lg:px-8 border-b-4 border-[#ccff00]">
          <div className="max-w-7xl mx-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2 text-xs font-mono font-bold uppercase text-[#ccff00]">
                  <span>{"// SYSTEM CORE"}</span>
                  <span>•</span>
                  <span>DETERMINISTIC BUILD ENGINE</span>
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white">
                  Engineering Build Engine
                </h1>
                <p className="text-sm sm:text-base text-zinc-300 max-w-3xl">
                  Inventory-aware project discovery, schematic validation, and bill-of-materials resolution.
                  Select your workbench components to deterministically discover what you can build.
                </p>
              </div>

              {/* Quick Workbench Badge */}
              <div className="bg-zinc-900 border-2 border-white/20 rounded-2xl p-4 flex items-center space-x-4 shadow-[4px_4px_0px_0px_#ccff00]">
                <div className="w-12 h-12 rounded-xl bg-[#ccff00] text-black flex items-center justify-center font-black">
                  <Wrench className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-bold">
                    My Workbench
                  </div>
                  <div className="text-xl font-black text-white">
                    {inventory.length} <span className="text-xs font-normal text-zinc-300">items</span> ({totalWorkbenchUnits} <span className="text-xs font-normal text-zinc-300">units</span>)
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Tabs Bar */}
            <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setActiveTab("inventory")}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-mono font-bold transition-all flex items-center space-x-2 border-2 ${
                  activeTab === "inventory"
                    ? "bg-[#ccff00] text-black border-black shadow-[3px_3px_0px_0px_#fff]"
                    : "bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-zinc-500 hover:text-white"
                }`}
              >
                <Cpu className="w-4 h-4" />
                <span>1. My Inventory ({inventory.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("projects")}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-mono font-bold transition-all flex items-center space-x-2 border-2 ${
                  activeTab === "projects"
                    ? "bg-[#ccff00] text-black border-black shadow-[3px_3px_0px_0px_#fff]"
                    : "bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-zinc-500 hover:text-white"
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>2. Match Projects ({canBuildProjects.length} ready)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("ideas")}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-mono font-bold transition-all flex items-center space-x-2 border-2 ${
                  activeTab === "ideas"
                    ? "bg-[#ccff00] text-black border-black shadow-[3px_3px_0px_0px_#fff]"
                    : "bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-zinc-500 hover:text-white"
                }`}
              >
                <Lightbulb className="w-4 h-4" />
                <span>3. Idea Search</span>
              </button>

              {selectedProject && (
                <button
                  type="button"
                  onClick={() => setActiveTab("planner")}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-mono font-bold transition-all flex items-center space-x-2 border-2 ${
                    activeTab === "planner"
                      ? "bg-[#ccff00] text-black border-black shadow-[3px_3px_0px_0px_#fff]"
                      : "bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-zinc-500 hover:text-white"
                  }`}
                >
                  <Wrench className="w-4 h-4" />
                  <span>4. Build Planner ({selectedProject.title.slice(0, 18)}...)</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* TAB 1: INVENTORY BUILDER */}
        {activeTab === "inventory" && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Component Catalog Selector */}
              <div className="lg:col-span-8 space-y-6">
                {/* Search & Filter Header */}
                <div className="bg-white border-2 border-black rounded-2xl p-5 shadow-brutal space-y-4">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by component name, manufacturer (Microchip, Espressif), or model..."
                        className="w-full pl-10 pr-4 py-2.5 bg-[#f8faf7] border border-black rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#ccff00]"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery("")}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-zinc-500 hover:text-black"
                        >
                          CLEAR
                        </button>
                      )}
                    </div>

                    <div className="text-xs font-mono text-zinc-500 self-center">
                      Showing <span className="font-bold text-black">{filteredComponents.length}</span> of {ALL_COMPONENTS.length}
                    </div>
                  </div>

                  {/* Category Filter Pills */}
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-black/10">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory("all")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all border ${
                        selectedCategory === "all"
                          ? "bg-black text-[#ccff00] border-black shadow-[2px_2px_0px_0px_#000]"
                          : "bg-white text-zinc-700 border-zinc-300 hover:border-black"
                      }`}
                    >
                      ALL ({ALL_COMPONENTS.length})
                    </button>
                    {COMPONENT_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all border ${
                          selectedCategory === cat.id
                            ? "bg-black text-[#ccff00] border-black shadow-[2px_2px_0px_0px_#000]"
                            : "bg-white text-zinc-700 border-zinc-300 hover:border-black"
                        }`}
                      >
                        {cat.name.split("&")[0].trim().toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Component Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredComponents.map((comp) => {
                    const ownedQty = inventoryMap.get(comp.id) || 0;
                    return (
                      <div
                        key={comp.id}
                        className={`bg-white border-2 border-black rounded-2xl p-4 transition-all flex flex-col justify-between ${
                          ownedQty > 0
                            ? "shadow-brutal ring-2 ring-[#ccff00]"
                            : "shadow-sm hover:shadow-brutal"
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start gap-3">
                            {/* Image Thumbnail */}
                            <div className="w-16 h-16 rounded-xl border border-black bg-zinc-100 overflow-hidden relative flex-shrink-0">
                              <Image
                                src={comp.imageUrl}
                                alt={comp.imageAlt || comp.name}
                                fill
                                sizes="64px"
                                className="object-cover"
                                onError={(e) => {
                                  // Fallback placeholder
                                  (e.target as HTMLImageElement).src = "/assets/components/solderless_breadboard.jpg";
                                }}
                              />
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-1.5">
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 border border-zinc-300 text-zinc-700 font-bold uppercase">
                                  {comp.categoryName.split("&")[0]}
                                </span>
                                {comp.verified && (
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#ccff00] text-black font-bold flex items-center space-x-0.5">
                                    <ShieldCheck className="w-3 h-3" />
                                    <span>Verified</span>
                                  </span>
                                )}
                              </div>
                              <h3 className="text-sm font-bold text-black truncate mt-1">
                                {comp.name}
                              </h3>
                              <p className="text-[11px] font-mono text-zinc-500 truncate">
                                {comp.manufacturer} • {comp.modelNumber}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[11px] font-mono bg-[#f8faf7] p-2 rounded-lg border border-black/10">
                            <div>
                              <span className="text-zinc-500">Voltage:</span>{" "}
                              <span className="font-bold text-black">{comp.operatingVoltage.split("(")[0]}</span>
                            </div>
                            <div>
                              <span className="text-zinc-500">Package:</span>{" "}
                              <span className="font-bold text-black">{comp.packageType.split("/")[0]}</span>
                            </div>
                          </div>
                        </div>

                        {/* Inventory Controls */}
                        <div className="pt-3 mt-3 border-t border-black/10 flex items-center justify-between">
                          <Link
                            href={`/components/${comp.id}`}
                            className="text-[11px] font-mono text-zinc-600 hover:text-black hover:underline flex items-center space-x-1"
                          >
                            <span>Specs</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </Link>

                          {ownedQty > 0 ? (
                            <div className="flex items-center space-x-2">
                              <button
                                type="button"
                                onClick={() => handleUpdateQty(comp.id, ownedQty - 1)}
                                className="w-7 h-7 rounded-lg border border-black bg-white hover:bg-zinc-100 flex items-center justify-center font-bold text-sm"
                                title="Decrease quantity"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-8 text-center text-xs font-mono font-bold bg-[#ccff00] py-1 border border-black rounded">
                                {ownedQty}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleUpdateQty(comp.id, ownedQty + 1)}
                                className="w-7 h-7 rounded-lg border border-black bg-white hover:bg-zinc-100 flex items-center justify-center font-bold text-sm"
                                title="Increase quantity"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAddOne(comp.id)}
                              className="px-3 py-1.5 rounded-lg border border-black bg-white hover:bg-[#ccff00] text-black font-mono font-bold text-xs flex items-center space-x-1.5 transition-colors shadow-[1.5px_1.5px_0px_0px_#000]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add to Bench</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Sticky Workbench Drawer */}
              <div className="lg:col-span-4 sticky top-6 space-y-4">
                <div className="bg-white border-2 border-black rounded-2xl p-5 shadow-brutal space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b-2 border-black">
                    <div className="flex items-center space-x-2">
                      <Wrench className="w-5 h-5 text-black" />
                      <h2 className="text-base font-black text-black uppercase tracking-tight">
                        My Workbench Drawer
                      </h2>
                    </div>
                    <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-[#ccff00] text-black border border-black font-bold">
                      {inventory.length} parts
                    </span>
                  </div>

                  {inventory.length === 0 ? (
                    <div className="py-8 text-center space-y-3">
                      <div className="w-12 h-12 rounded-full border-2 border-dashed border-zinc-400 mx-auto flex items-center justify-center text-zinc-400">
                        <Cpu className="w-6 h-6" />
                      </div>
                      <p className="text-xs font-mono text-zinc-500 max-w-xs mx-auto">
                        Your workbench is empty. Browse the catalogue on the left and add microcontrollers, sensors, motors, or passives you physically possess.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          // Quick starter kit
                          ["arduino-uno", "hc-sr04", "relay-module", "breadboard", "resistor"].forEach((id) =>
                            storeAdd(id, 1)
                          );
                          setLocalInventory(getInventory());
                        }}
                        className="text-xs font-mono underline text-black hover:text-[#84cc16] font-bold"
                      >
                        + Load standard Arduino prototyping kit
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                      {inventory.map((item) => {
                        const comp = ALL_COMPONENTS.find((c) => c.id === item.componentId);
                        if (!comp) return null;
                        return (
                          <div
                            key={item.componentId}
                            className="p-2.5 rounded-xl border border-black bg-[#f8faf7] flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-black truncate">{comp.name}</div>
                              <div className="text-[10px] font-mono text-zinc-500 truncate">
                                {comp.operatingVoltage.split("(")[0]}
                              </div>
                            </div>

                            <div className="flex items-center space-x-1.5 flex-shrink-0">
                              <button
                                type="button"
                                onClick={() => handleUpdateQty(comp.id, item.quantity - 1)}
                                className="w-6 h-6 rounded border border-black bg-white hover:bg-zinc-200 flex items-center justify-center font-bold text-xs"
                              >
                                -
                              </button>
                              <span className="w-6 text-center font-mono font-bold">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleUpdateQty(comp.id, item.quantity + 1)}
                                className="w-6 h-6 rounded border border-black bg-white hover:bg-zinc-200 flex items-center justify-center font-bold text-xs"
                              >
                                +
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemove(comp.id)}
                                className="p-1 rounded text-zinc-400 hover:text-red-600 transition-colors ml-1"
                                title="Remove item"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Summary & Match Trigger */}
                  {inventory.length > 0 && (
                    <div className="pt-3 border-t border-black/15 space-y-3">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-zinc-600">Total Components:</span>
                        <span className="font-bold text-black">{totalWorkbenchUnits} units</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTab("projects")}
                        className="w-full py-3 px-4 rounded-xl bg-[#ccff00] hover:bg-[#b8e600] text-black border-2 border-black font-mono font-black text-sm flex items-center justify-center space-x-2 transition-transform active:translate-y-0.5 shadow-brutal cursor-pointer"
                      >
                        <span>Match Against Projects</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={handleClear}
                        className="w-full text-center text-[11px] font-mono text-zinc-500 hover:text-red-600 underline"
                      >
                        Clear workbench inventory
                      </button>
                    </div>
                  )}
                </div>

                {/* Helpful Tip */}
                <div className="bg-zinc-900 text-white border-2 border-black rounded-2xl p-4 text-xs font-mono space-y-2">
                  <div className="flex items-center space-x-1.5 text-[#ccff00] font-bold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>DETERMINISTIC COMPATIBILITY</span>
                  </div>
                  <p className="text-zinc-300 text-[11px] leading-relaxed">
                    BuildBench evaluates pin logic levels (5V vs 3.3V), continuous current, and peripheral interfaces. No random percentages or synthetic data.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: FIND PROJECTS (MATCHING ENGINE) */}
        {activeTab === "projects" && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
            {/* Status Overview Banner */}
            <div className="bg-white border-2 border-black rounded-2xl p-6 shadow-brutal flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-mono uppercase text-zinc-500 font-bold">
                  MATCHING ENGINE REPORT
                </div>
                <h2 className="text-2xl font-black text-black">
                  Workbench Project Compatibility
                </h2>
                <p className="text-xs text-zinc-600">
                  Evaluated across all {ALL_PROJECTS.length} verified engineering blueprints using your {inventory.length} workbench components.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="px-3 py-2 rounded-xl border border-black bg-[#ccff00] text-black font-mono text-xs font-bold shadow-[2px_2px_0px_0px_#000]">
                  ✓ {canBuildProjects.length} Can Build
                </div>
                <div className="px-3 py-2 rounded-xl border border-black bg-amber-100 text-amber-950 font-mono text-xs font-bold">
                  ◑ {partialProjects.length} Missing Parts
                </div>
                <div className="px-3 py-2 rounded-xl border border-black bg-zinc-100 text-zinc-700 font-mono text-xs font-bold">
                  ✗ {incompatibleProjects.length} Unmatched
                </div>
              </div>
            </div>

            {/* A. CAN BUILD SECTION */}
            <div className="space-y-4">
              <div className="flex items-center space-x-3 pb-2 border-b-2 border-black">
                <span className="w-3 h-3 rounded-full bg-[#84cc16]"></span>
                <h3 className="text-xl font-black text-black uppercase tracking-tight">
                  A. Ready to Build — 100% Bill-of-Materials Satisfied ({canBuildProjects.length})
                </h3>
              </div>

              {canBuildProjects.length === 0 ? (
                <div className="bg-white border-2 border-black rounded-2xl p-8 text-center space-y-3 shadow-brutal">
                  <div className="w-12 h-12 rounded-full bg-zinc-100 border border-black mx-auto flex items-center justify-center text-zinc-500">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <h4 className="text-base font-bold text-black">No 100% Ready Projects Yet</h4>
                  <p className="text-xs font-mono text-zinc-600 max-w-md mx-auto">
                    You do not yet have all required parts for a complete build. Check the Partial Matches below to see which single component you need to complete a project!
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("inventory")}
                    className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-black text-[#ccff00] text-xs font-mono font-bold"
                  >
                    <span>Add components to Workbench</span>
                    <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {canBuildProjects.map(({ project, satisfiedComponents, compatibilityWarnings }) => (
                    <div
                      key={project.id}
                      className="bg-white border-2 border-black rounded-2xl overflow-hidden shadow-brutal flex flex-col justify-between hover:translate-y-[-2px] transition-transform"
                    >
                      <div>
                        {/* Project Photo */}
                        <div className="h-44 bg-zinc-100 relative border-b-2 border-black">
                          <Image
                            src={project.imageUrl}
                            alt={project.imageAlt || project.title}
                            fill
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/assets/projects/smart_irrigation.jpg";
                            }}
                          />
                          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#ccff00] text-black border border-black shadow-[1.5px_1.5px_0px_0px_#000]">
                              CAN BUILD
                            </span>
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-white text-black border border-black">
                              {project.difficulty}
                            </span>
                          </div>
                        </div>

                        <div className="p-5 space-y-3">
                          <div className="text-[11px] font-mono text-zinc-500 font-bold uppercase">
                            {project.disciplineName}
                          </div>
                          <h4 className="text-lg font-black text-black leading-snug">
                            {project.title}
                          </h4>
                          <p className="text-xs text-zinc-600 line-clamp-2">
                            {project.shortDescription}
                          </p>

                          {/* BOM Satisfied Checklist */}
                          <div className="space-y-1 pt-2">
                            <div className="text-[10px] font-mono uppercase text-zinc-500 font-bold">
                              All {satisfiedComponents.length} Parts in Workbench:
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {satisfiedComponents.map((c) => (
                                <span
                                  key={c.componentId}
                                  className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-300 flex items-center space-x-1"
                                >
                                  <Check className="w-2.5 h-2.5" />
                                  <span>{c.componentName} (x{c.required})</span>
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Warnings preview */}
                          {compatibilityWarnings.length > 0 && (
                            <div className="p-2 rounded-lg bg-amber-50 border border-amber-300 text-[11px] font-mono text-amber-900 flex items-start space-x-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-amber-700" />
                              <span className="line-clamp-2">{compatibilityWarnings[0].description}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="p-5 pt-0">
                        <button
                          type="button"
                          onClick={() => handleOpenPlanner(project)}
                          className="w-full py-2.5 px-4 rounded-xl bg-black text-[#ccff00] hover:bg-zinc-800 font-mono font-bold text-xs flex items-center justify-center space-x-2 transition-colors cursor-pointer"
                        >
                          <span>Open Step-by-Step Build Plan</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* B. PARTIAL MATCHES SECTION */}
            <div className="space-y-4 pt-6">
              <div className="flex items-center space-x-3 pb-2 border-b-2 border-black">
                <span className="w-3 h-3 rounded-full bg-amber-500"></span>
                <h3 className="text-xl font-black text-black uppercase tracking-tight">
                  B. Partial Matches — Missing Components or Insufficient Quantities ({partialProjects.length})
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {partialProjects.map(({ project, satisfiedComponents, missingComponents, insufficientComponents }) => {
                  const totalBom = project.componentsPreview.length;
                  const satisfiedCount = satisfiedComponents.length;
                  return (
                    <div
                      key={project.id}
                      className="bg-white border-2 border-black rounded-2xl overflow-hidden shadow-brutal flex flex-col justify-between"
                    >
                      <div>
                        {/* Project Photo */}
                        <div className="h-40 bg-zinc-100 relative border-b-2 border-black">
                          <Image
                            src={project.imageUrl}
                            alt={project.imageAlt || project.title}
                            fill
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/assets/projects/smart_irrigation.jpg";
                            }}
                          />
                          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 border border-black">
                              {satisfiedCount}/{totalBom} COMPONENTS OWNED
                            </span>
                          </div>
                        </div>

                        <div className="p-5 space-y-3">
                          <div className="text-[11px] font-mono text-zinc-500 font-bold uppercase">
                            {project.disciplineName}
                          </div>
                          <h4 className="text-base font-black text-black leading-snug">
                            {project.title}
                          </h4>

                          {/* Missing Components List */}
                          <div className="space-y-1.5 pt-1">
                            <div className="text-[10px] font-mono uppercase text-red-600 font-bold">
                              Missing from your bench:
                            </div>
                            <div className="space-y-1">
                              {missingComponents.map((c) => (
                                <div
                                  key={c.componentId}
                                  className="text-[11px] font-mono p-1.5 rounded bg-red-50 text-red-900 border border-red-200 flex items-center justify-between"
                                >
                                  <span className="truncate">{c.componentName}</span>
                                  <span className="font-bold text-red-700">Need {c.required}</span>
                                </div>
                              ))}
                              {insufficientComponents.map((c) => (
                                <div
                                  key={c.componentId}
                                  className="text-[11px] font-mono p-1.5 rounded bg-amber-50 text-amber-900 border border-amber-200 flex items-center justify-between"
                                >
                                  <span className="truncate">{c.componentName}</span>
                                  <span className="font-bold text-amber-800">
                                    Have {c.available} / Need {c.required}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Check if any alternatives exist */}
                          {missingComponents.some((m) => m.alternatives.length > 0) && (
                            <div className="text-[10px] font-mono text-zinc-600 bg-zinc-50 p-2 rounded border border-zinc-200">
                              <span className="font-bold text-black">Alternative options: </span>
                              {missingComponents
                                .filter((m) => m.alternatives.length > 0)
                                .map((m) => m.alternatives.map((a) => a.componentName).join(", "))
                                .slice(0, 2)
                                .join("; ")}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="p-5 pt-0 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenPlanner(project)}
                          className="flex-1 py-2 px-3 rounded-xl border border-black bg-white hover:bg-[#ccff00] text-black font-mono font-bold text-xs flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                        >
                          <span>Review Plan</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        <Link
                          href={`/projects/${project.id}`}
                          className="p-2 rounded-xl border border-black hover:bg-zinc-100 text-black"
                          title="Full Project Page"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* C. INCOMPATIBLE OR NO MATCH */}
            {incompatibleProjects.length > 0 && (
              <div className="space-y-4 pt-6 opacity-75">
                <div className="flex items-center space-x-3 pb-2 border-b-2 border-zinc-300">
                  <span className="w-3 h-3 rounded-full bg-zinc-400"></span>
                  <h3 className="text-xl font-black text-zinc-600 uppercase tracking-tight">
                    C. Unmatched Blueprints — 0 Components in Workbench ({incompatibleProjects.length})
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {incompatibleProjects.map(({ project }) => (
                    <div
                      key={project.id}
                      className="bg-white border border-zinc-300 rounded-xl p-3 space-y-2"
                    >
                      <div className="text-[10px] font-mono uppercase text-zinc-400 font-bold">
                        {project.disciplineName}
                      </div>
                      <h5 className="text-xs font-bold text-black truncate">{project.title}</h5>
                      <div className="text-[10px] font-mono text-zinc-500">
                        Requires {project.componentsPreview.length} specific components
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenPlanner(project)}
                        className="text-[11px] font-mono underline text-zinc-700 hover:text-black font-bold block pt-1"
                      >
                        Inspect blueprint requirements →
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* TAB 3: IDEA SEARCH ("I WANT TO BUILD...") */}
        {activeTab === "ideas" && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
            <div className="bg-white border-2 border-black rounded-2xl p-6 sm:p-8 shadow-brutal space-y-6">
              <div className="space-y-2">
                <div className="flex items-center space-x-2 text-xs font-mono font-bold uppercase text-[#84cc16]">
                  <Lightbulb className="w-4 h-4 text-black" />
                  <span>DETERMINISTIC IDEA MATCHER</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-black tracking-tight">
                  I Want to Build...
                </h2>
                <p className="text-xs sm:text-sm text-zinc-600">
                  Describe what you want to create in natural engineering terminology.
                  Our deterministic parser scans project objectives, sensor transducers, actuators, and discipline domains.
                </p>
              </div>

              {/* Large Search Input */}
              <div className="relative">
                <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={ideaQuery}
                  onChange={(e) => setIdeaQuery(e.target.value)}
                  placeholder="e.g. Build an automatic irrigation system with soil moisture sensor..."
                  className="w-full pl-12 pr-4 py-3.5 bg-[#f8faf7] border-2 border-black rounded-xl text-base font-mono focus:outline-none focus:ring-2 focus:ring-[#ccff00]"
                />
              </div>

              {/* Suggested Query Chips */}
              <div className="space-y-2">
                <span className="text-xs font-mono uppercase text-zinc-500 font-bold block">
                  Suggested Engineering Queries:
                </span>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Automatic plant watering with moisture telemetry",
                    "Autonomous differential drive line tracker with PID",
                    "Dual-axis solar heliostat tracking system",
                    "Desktop mini CNC 2.5D plotter with steppers",
                    "Wireless meteorological weather telemetry station",
                    "Non-contact ultrasonic liquid reservoir controller",
                    "4-DOF articulated robotic manipulator arm",
                    "BLE wireless mechanical macropad keypad",
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setIdeaQuery(chip)}
                      className="px-3 py-1.5 rounded-lg border border-black bg-white hover:bg-[#ccff00] text-black font-mono text-xs transition-colors text-left"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Results Grid */}
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b-2 border-black">
                <h3 className="text-lg font-black text-black uppercase tracking-tight">
                  Relevant Blueprints Found ({ideaResults.length})
                </h3>
                {ideaQuery && (
                  <span className="text-xs font-mono text-zinc-500">
                    Query: <span className="font-bold text-black">&quot;{ideaQuery}&quot;</span>
                  </span>
                )}
              </div>

              {ideaResults.length === 0 ? (
                <div className="bg-white border-2 border-black rounded-2xl p-8 text-center space-y-3 shadow-brutal">
                  <div className="w-12 h-12 rounded-full bg-zinc-100 border border-black mx-auto flex items-center justify-center text-zinc-400">
                    <Search className="w-6 h-6" />
                  </div>
                  <h4 className="text-base font-bold text-black">No matching project found in catalogue</h4>
                  <p className="text-xs font-mono text-zinc-600 max-w-md mx-auto">
                    No engineering blueprint directly matched your query. Try terms like &quot;robot&quot;, &quot;solar&quot;, &quot;sensor&quot;, &quot;stepper&quot;, or &quot;weather&quot;.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {ideaResults.map(({ project, matchedKeywords, matchReason }) => (
                    <div
                      key={project.id}
                      className="bg-white border-2 border-black rounded-2xl p-5 shadow-brutal flex flex-col justify-between space-y-4 hover:translate-y-[-2px] transition-transform"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 border border-zinc-300 font-bold uppercase text-zinc-700">
                              {project.disciplineName}
                            </span>
                            <h4 className="text-lg font-black text-black leading-snug">
                              {project.title}
                            </h4>
                          </div>
                          <span className="text-xs font-mono font-bold px-2 py-1 rounded bg-[#ccff00] text-black border border-black flex-shrink-0">
                            {project.difficulty}
                          </span>
                        </div>

                        <p className="text-xs text-zinc-600 leading-relaxed">
                          {project.shortDescription}
                        </p>

                        {/* Match Reason explanation */}
                        <div className="p-2.5 rounded-xl bg-[#f8faf7] border border-black/15 space-y-1 text-xs font-mono">
                          <div className="flex items-center space-x-1.5 text-black font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#84cc16]" />
                            <span>Why This Matches:</span>
                          </div>
                          <p className="text-[11px] text-zinc-600">{matchReason}</p>
                          <div className="flex flex-wrap gap-1 pt-1">
                            {matchedKeywords.map((kw) => (
                              <span
                                key={kw}
                                className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black text-[#ccff00] font-bold"
                              >
                                #{kw}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenPlanner(project)}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-black text-[#ccff00] hover:bg-zinc-800 font-mono font-bold text-xs flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                        >
                          <span>Open Build Plan</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <Link
                          href={`/projects/${project.id}`}
                          className="p-2.5 rounded-xl border border-black hover:bg-zinc-100 text-black"
                          title="Full Project Page"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 4: BUILD PLANNER */}
        {activeTab === "planner" && selectedProject && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
            {/* Top Return Bar */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setActiveTab("projects")}
                className="inline-flex items-center space-x-2 text-xs font-mono font-bold text-zinc-600 hover:text-black"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to Project Matcher</span>
              </button>

              <Link
                href={`/projects/${selectedProject.id}`}
                className="text-xs font-mono font-bold text-black hover:text-[#84cc16] flex items-center space-x-1"
              >
                <span>View Standalone Project Page</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>

            {/* Project Overview Card */}
            <div className="bg-white border-2 border-black rounded-2xl p-6 sm:p-8 shadow-brutal space-y-6">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono px-2.5 py-1 rounded bg-[#ccff00] text-black border border-black font-bold uppercase">
                      {selectedProject.disciplineName}
                    </span>
                    <span className="text-xs font-mono px-2.5 py-1 rounded bg-zinc-100 text-black border border-black font-bold">
                      {selectedProject.difficulty}
                    </span>
                    {selectedProject.verificationStatus && (
                      <span className="text-xs font-mono px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold flex items-center space-x-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{selectedProject.verificationStatus}</span>
                      </span>
                    )}
                  </div>

                  <h2 className="text-3xl sm:text-4xl font-black text-black tracking-tight">
                    {selectedProject.title}
                  </h2>
                  <p className="text-sm text-zinc-700 leading-relaxed max-w-3xl">
                    {selectedProject.description || selectedProject.shortDescription}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row md:flex-col gap-3 min-w-[220px]">
                  <div className="p-3 bg-[#f8faf7] border border-black rounded-xl text-xs font-mono space-y-1">
                    <div className="text-zinc-500 flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Estimated Build Time:</span>
                    </div>
                    <div className="font-bold text-black">{selectedProject.estimatedTime}</div>
                  </div>

                  {selectedProject.estimatedCost && (
                    <div className="p-3 bg-[#f8faf7] border border-black rounded-xl text-xs font-mono space-y-1">
                      <div className="text-zinc-500 flex items-center space-x-1">
                        <DollarSign className="w-3.5 h-3.5" />
                        <span>Estimated Cost:</span>
                      </div>
                      <div className="font-bold text-black">{selectedProject.estimatedCost}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Circuit & Engineering Architecture Description */}
              {selectedProject.circuitDescription && (
                <div className="p-4 rounded-xl bg-zinc-50 border border-black/15 space-y-2">
                  <div className="text-xs font-mono font-bold text-black uppercase flex items-center space-x-1.5">
                    <Cpu className="w-4 h-4 text-[#84cc16]" />
                    <span>Circuit & Hardware Architecture:</span>
                  </div>
                  <p className="text-xs text-zinc-700 leading-relaxed font-mono">
                    {selectedProject.circuitDescription}
                  </p>
                </div>
              )}

              {/* Phase 4 Virtual Workspace Launchers */}
              <div className="pt-3 border-t border-black/10 flex flex-wrap gap-2">
                <Link
                  href={`/circuit-studio?project=${selectedProject.id}`}
                  className="px-3.5 py-2 rounded-xl border border-black bg-[#ccff00] hover:bg-[#b8e600] text-black font-mono font-bold text-xs flex items-center space-x-1.5 shadow-[1.5px_1.5px_0px_0px_#000] transition-colors"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Open Schematic in Circuit Studio</span>
                </Link>
                <Link
                  href={`/workshop-3d?project=${selectedProject.id}`}
                  className="px-3.5 py-2 rounded-xl border border-black bg-white hover:bg-zinc-100 text-black font-mono font-bold text-xs flex items-center space-x-1.5 shadow-[1.5px_1.5px_0px_0px_#000] transition-colors"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>Open Assembly in 3D Workshop</span>
                </Link>
              </div>
            </div>

            {/* 1. BILL OF MATERIALS (BOM) & WORKBENCH COMPARISON */}
            <div className="bg-white border-2 border-black rounded-2xl p-6 sm:p-8 shadow-brutal space-y-6">
              <div className="flex items-center justify-between pb-3 border-b-2 border-black">
                <div className="flex items-center space-x-2">
                  <Layers className="w-5 h-5 text-black" />
                  <h3 className="text-xl font-black text-black uppercase tracking-tight">
                    Bill of Materials (BOM) Checklist
                  </h3>
                </div>
                <span className="text-xs font-mono text-zinc-500">
                  Compared against your workbench
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono border border-black rounded-xl overflow-hidden">
                  <thead className="bg-black text-white text-[11px] uppercase">
                    <tr>
                      <th className="p-3">Required Component</th>
                      <th className="p-3 text-center">Required Qty</th>
                      <th className="p-3 text-center">Your Bench</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3">Alternative / Compatibility Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/10 bg-white">
                    {activeProjectMatch?.satisfiedComponents.map((c) => (
                      <tr key={c.componentId} className="hover:bg-emerald-50/50">
                        <td className="p-3 font-bold text-black">
                          <Link
                            href={`/components/${c.componentId}`}
                            className="hover:underline flex items-center space-x-1"
                          >
                            <span>{c.componentName}</span>
                            <ExternalLink className="w-2.5 h-2.5 text-zinc-400" />
                          </Link>
                        </td>
                        <td className="p-3 text-center font-bold">{c.required}</td>
                        <td className="p-3 text-center font-bold text-emerald-700">{c.available}</td>
                        <td className="p-3 text-center">
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold text-[10px]">
                            <Check className="w-3 h-3" />
                            <span>READY</span>
                          </span>
                        </td>
                        <td className="p-3 text-zinc-500 text-[11px]">
                          Component verified in your workbench.
                        </td>
                      </tr>
                    ))}

                    {activeProjectMatch?.insufficientComponents.map((c) => (
                      <tr key={c.componentId} className="hover:bg-amber-50/50 bg-amber-50/20">
                        <td className="p-3 font-bold text-black">
                          <Link
                            href={`/components/${c.componentId}`}
                            className="hover:underline flex items-center space-x-1"
                          >
                            <span>{c.componentName}</span>
                            <ExternalLink className="w-2.5 h-2.5 text-zinc-400" />
                          </Link>
                        </td>
                        <td className="p-3 text-center font-bold">{c.required}</td>
                        <td className="p-3 text-center font-bold text-amber-700">{c.available}</td>
                        <td className="p-3 text-center">
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">
                            <AlertTriangle className="w-3 h-3" />
                            <span>INSUFFICIENT</span>
                          </span>
                        </td>
                        <td className="p-3 text-amber-800 text-[11px]">
                          Need {c.required - c.available} more unit(s).
                        </td>
                      </tr>
                    ))}

                    {activeProjectMatch?.missingComponents.map((c) => (
                      <tr key={c.componentId} className="hover:bg-red-50/50 bg-red-50/20">
                        <td className="p-3 font-bold text-black">
                          <Link
                            href={`/components/${c.componentId}`}
                            className="hover:underline flex items-center space-x-1 text-red-950"
                          >
                            <span>{c.componentName}</span>
                            <ExternalLink className="w-2.5 h-2.5 text-zinc-400" />
                          </Link>
                        </td>
                        <td className="p-3 text-center font-bold">{c.required}</td>
                        <td className="p-3 text-center font-bold text-red-600">0</td>
                        <td className="p-3 text-center">
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-red-100 text-red-900 font-bold text-[10px]">
                            <XCircle className="w-3 h-3" />
                            <span>MISSING</span>
                          </span>
                        </td>
                        <td className="p-3 text-zinc-700 text-[11px]">
                          {c.alternatives.length > 0 ? (
                            <div className="space-y-1">
                              <span className="font-bold text-black">Alternatives: </span>
                              {c.alternatives.map((a) => (
                                <span
                                  key={a.componentId}
                                  className="inline-block mr-2 text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 border border-zinc-300"
                                >
                                  {a.componentName} ({a.voltageMatch})
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-zinc-500">No catalogue alternative listed.</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 2. ENGINEERING COMPATIBILITY & DIAGNOSTICS */}
            <div className="bg-white border-2 border-black rounded-2xl p-6 sm:p-8 shadow-brutal space-y-4">
              <div className="flex items-center justify-between pb-3 border-b-2 border-black">
                <div className="flex items-center space-x-2">
                  <ShieldAlert className="w-5 h-5 text-black" />
                  <h3 className="text-xl font-black text-black uppercase tracking-tight">
                    Engineering Compatibility Diagnostics
                  </h3>
                </div>
                <span className="text-xs font-mono text-zinc-500">
                  Automated electrical rules inspection
                </span>
              </div>

              {activeProjectMatch?.compatibilityWarnings.length === 0 ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-xs font-mono text-emerald-900 flex items-center space-x-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0" />
                  <div>
                    <span className="font-bold">All Technical Specifications Verified: </span>
                    Operating voltages, logic-level tolerances, and power requirements are compatible with standard bench guidelines.
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {activeProjectMatch?.compatibilityWarnings.map((warn, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl border text-xs font-mono space-y-1.5 ${
                        warn.severity === "error"
                          ? "bg-red-50 border-red-300 text-red-950"
                          : warn.severity === "warning"
                          ? "bg-amber-50 border-amber-300 text-amber-950"
                          : "bg-blue-50 border-blue-300 text-blue-950"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-bold flex items-center space-x-2 uppercase">
                          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                          <span>{warn.type.toUpperCase()} COMPATIBILITY NOTICE</span>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded border border-black uppercase bg-white">
                          {warn.severity}
                        </span>
                      </div>
                      <p className="text-[12px] leading-relaxed pl-6">{warn.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 3. STEP-BY-STEP ASSEMBLY INSTRUCTIONS */}
            {selectedProject.assemblySteps && selectedProject.assemblySteps.length > 0 && (
              <div className="bg-white border-2 border-black rounded-2xl p-6 sm:p-8 shadow-brutal space-y-6">
                <div className="flex items-center justify-between pb-3 border-b-2 border-black">
                  <div className="flex items-center space-x-2">
                    <Wrench className="w-5 h-5 text-black" />
                    <h3 className="text-xl font-black text-black uppercase tracking-tight">
                      Assembly & Build Instructions ({selectedProject.assemblySteps.length} Steps)
                    </h3>
                  </div>
                </div>

                <div className="space-y-3">
                  {selectedProject.assemblySteps.map((step) => {
                    const isExpanded = expandedStep === step.stepNumber;
                    return (
                      <div
                        key={step.stepNumber}
                        className="border-2 border-black rounded-xl overflow-hidden bg-[#f8faf7]"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedStep(isExpanded ? null : step.stepNumber)}
                          className="w-full p-4 flex items-center justify-between text-left hover:bg-zinc-100 transition-colors"
                        >
                          <div className="flex items-center space-x-3">
                            <span className="w-7 h-7 rounded-full bg-black text-[#ccff00] font-mono font-bold text-xs flex items-center justify-center">
                              {step.stepNumber}
                            </span>
                            <span className="text-sm font-bold text-black">{step.title}</span>
                          </div>
                          <span className="text-xs font-mono text-zinc-500 font-bold">
                            {isExpanded ? "COLLAPSE" : "EXPAND"}
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="p-4 pt-0 border-t border-black/10 bg-white space-y-2 text-xs font-mono">
                            <p className="text-zinc-700 leading-relaxed pt-3">{step.instruction}</p>
                            {step.tip && (
                              <div className="p-2.5 rounded-lg bg-[#ccff00]/20 border border-black/20 text-zinc-800 flex items-start space-x-2">
                                <Sparkles className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-black" />
                                <span><strong className="text-black">Engineering Tip:</strong> {step.tip}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. SOURCE CODE & EMBEDDED SNIPPET */}
            {selectedProject.sourceCode && (
              <div className="bg-black text-white border-2 border-black rounded-2xl p-6 sm:p-8 shadow-brutal space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                  <div className="flex items-center space-x-2 text-[#ccff00]">
                    <Code2 className="w-5 h-5" />
                    <h3 className="text-lg font-black tracking-tight text-white uppercase font-mono">
                      Source Code: {selectedProject.sourceCode.filename}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyCode(selectedProject.sourceCode!.code)}
                    className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[#ccff00] border border-zinc-700 text-xs font-mono flex items-center space-x-1.5 transition-colors"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#ccff00]" />
                        <span>COPIED</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>COPY CODE</span>
                      </>
                    )}
                  </button>
                </div>

                {selectedProject.sourceCode.libraries && selectedProject.sourceCode.libraries.length > 0 && (
                  <div className="text-xs font-mono text-zinc-400 flex items-center space-x-2">
                    <span>Required Libraries:</span>
                    <div className="flex flex-wrap gap-1">
                      {selectedProject.sourceCode.libraries.map((lib) => (
                        <span key={lib} className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-200 border border-zinc-700">
                          {lib}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="relative rounded-xl overflow-hidden border border-zinc-800 bg-[#0c0d0e]">
                  <pre className="p-4 overflow-x-auto text-xs font-mono text-zinc-200 leading-relaxed max-h-[400px]">
                    <code>{selectedProject.sourceCode.code}</code>
                  </pre>
                </div>
              </div>
            )}

            {/* 5. TESTING, TROUBLESHOOTING & SAFETY */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Troubleshooting Diagnostics */}
              {selectedProject.troubleshooting && selectedProject.troubleshooting.length > 0 && (
                <div className="bg-white border-2 border-black rounded-2xl p-6 shadow-brutal space-y-4">
                  <div className="flex items-center space-x-2 pb-2 border-b-2 border-black">
                    <HelpCircle className="w-5 h-5 text-black" />
                    <h4 className="text-base font-black text-black uppercase tracking-tight">
                      Troubleshooting Matrix
                    </h4>
                  </div>

                  <div className="space-y-3">
                    {selectedProject.troubleshooting.map((t, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-[#f8faf7] border border-black/10 text-xs font-mono space-y-1">
                        <div className="font-bold text-red-900">Issue: {t.issue}</div>
                        <div className="text-zinc-600">Cause: {t.cause}</div>
                        <div className="text-emerald-900 font-bold">Fix: {t.solution}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Safety Notes */}
              {selectedProject.safetyNotes && selectedProject.safetyNotes.length > 0 && (
                <div className="bg-amber-50 border-2 border-black rounded-2xl p-6 shadow-brutal space-y-4">
                  <div className="flex items-center space-x-2 pb-2 border-b-2 border-black">
                    <ShieldAlert className="w-5 h-5 text-amber-900" />
                    <h4 className="text-base font-black text-amber-950 uppercase tracking-tight">
                      Safety Warnings & Guidelines
                    </h4>
                  </div>

                  <ul className="space-y-2 text-xs font-mono text-amber-950 list-disc list-inside">
                    {selectedProject.safetyNotes.map((note, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
