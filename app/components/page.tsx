"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import GlobalSearchModal from "@/components/GlobalSearchModal";
import { ALL_COMPONENTS as COMPONENT_ITEMS, COMPONENT_CATEGORIES } from "@/data/catalogueData";
import { ComponentItem } from "@/data/types";
import {
  Boxes,
  ArrowLeft,
  Search,
  Filter,
  Check,
  ExternalLink,
  Info,
  SlidersHorizontal,
  CheckCircle2,
  X,
  FileText,
} from "lucide-react";

function ComponentsContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "all";

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "category" | "voltage">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [selectedComponent, setSelectedComponent] = useState<ComponentItem | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const filteredItems = COMPONENT_ITEMS.filter((item) => {
    if (selectedCategory !== "all" && item.categoryId !== selectedCategory) {
      return false;
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const inName = item.name.toLowerCase().includes(q);
      const inDesc = (item.description || item.shortDescription).toLowerCase().includes(q);
      const inCat = item.categoryName.toLowerCase().includes(q) || item.subcategory.toLowerCase().includes(q);
      const inModel = item.modelNumber.toLowerCase().includes(q);
      const inMfg = item.manufacturer.toLowerCase().includes(q);
      const inSpecs = Object.entries(item.specs).some(
        ([k, v]) => k.toLowerCase().includes(q) || v.toLowerCase().includes(q)
      );

      return inName || inDesc || inCat || inModel || inMfg || inSpecs;
    }
    return true;
  }).sort((a, b) => {
    let comparison = 0;
    if (sortBy === "name") {
      comparison = a.name.localeCompare(b.name);
    } else if (sortBy === "category") {
      comparison = a.categoryName.localeCompare(b.categoryName);
    } else if (sortBy === "voltage") {
      comparison = a.operatingVoltage.localeCompare(b.operatingVoltage);
    }
    return sortOrder === "asc" ? comparison : -comparison;
  });

  const resetFilters = () => {
    setSelectedCategory("all");
    setSearchTerm("");
    setSortBy("name");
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
            className="inline-flex items-center space-x-1.5 text-xs font-mono text-zinc-600 hover:text-black mb-3 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Workspace</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-black/15">
            <div>
              <div className="flex items-center space-x-1.5 mb-1">
                <span className="text-[#84cc16] font-black text-lg tracking-tighter">||</span>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-black">
                  HARDWARE & SILICON CATALOGUE
                </span>
                <span className="text-[#a3e635] font-black text-xs">{"///////"}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-black tracking-tight">
                Component Library
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-zinc-600 max-w-2xl">
                Every component catalogued with authentic high-resolution product photography,
                electrical specifications, pinout diagrams, and linked projects.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs font-mono px-3 py-1.5 rounded-full bg-white border border-black text-black font-bold shadow-brutal-sm">
                {filteredItems.length} of {COMPONENT_ITEMS.length} Verified Components
              </span>
            </div>
          </div>
        </div>

        {/* Filter Controls & Search Bar */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 mb-6">
          {/* Search Input */}
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search components by name, model, MCU, or spec (e.g. ESP32, Servo, BME280)..."
              className="w-full pl-10 pr-9 py-2.5 bg-white border-2 border-black rounded-xl text-xs sm:text-sm text-black placeholder-zinc-400 focus:outline-none shadow-brutal-sm"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-black"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Category Dropdown */}
          <div className="md:col-span-3">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full py-2.5 px-3 bg-white border-2 border-black rounded-xl text-xs sm:text-sm text-black focus:outline-none shadow-brutal-sm font-mono cursor-pointer"
            >
              <option value="all">All Categories ({COMPONENT_CATEGORIES.length})</option>
              {COMPONENT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By Dropdown */}
          <div className="md:col-span-3 flex space-x-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="flex-1 py-2.5 px-3 bg-white border-2 border-black rounded-xl text-xs sm:text-sm text-black focus:outline-none shadow-brutal-sm font-mono cursor-pointer"
            >
              <option value="name">Sort: Name</option>
              <option value="category">Sort: Category</option>
              <option value="voltage">Sort: Voltage</option>
            </select>

            <button
              type="button"
              onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
              className="px-3 py-2.5 bg-white border-2 border-black rounded-xl text-xs font-mono font-bold hover:bg-[#ccff00] transition-colors shadow-brutal-sm"
              title="Toggle Ascending / Descending"
            >
              {sortOrder === "asc" ? "↑ A-Z" : "↓ Z-A"}
            </button>
          </div>
        </div>

        {/* Quick Category Filter Pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`px-3 py-1 rounded-full text-xs font-mono font-bold transition-all border ${
              selectedCategory === "all"
                ? "bg-black text-[#ccff00] border-black shadow-brutal-sm"
                : "bg-white text-zinc-700 border-zinc-300 hover:border-black"
            }`}
          >
            All Components ({COMPONENT_ITEMS.length})
          </button>
          {COMPONENT_CATEGORIES.map((cat) => {
            const count = COMPONENT_ITEMS.filter((c) => c.categoryId === cat.id).length;
            const isSelected = selectedCategory === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1 rounded-full text-xs font-mono font-bold transition-all border ${
                  isSelected
                    ? "bg-[#ccff00] text-black border-black shadow-brutal-sm"
                    : "bg-white text-zinc-700 border-zinc-300 hover:border-black"
                }`}
              >
                {cat.name.split("&")[0].trim()} ({count})
              </button>
            );
          })}
        </div>

        {/* Component Photographic Cards Grid */}
        {filteredItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredItems.map((comp) => (
              <div
                key={comp.id}
                className="group bg-white border border-black rounded-2xl p-4 shadow-brutal-sm hover:shadow-brutal hover:-translate-y-1 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Real Component Photograph with Object-fit contain */}
                  <div
                    onClick={() => setSelectedComponent(comp)}
                    className="relative w-full aspect-square rounded-xl overflow-hidden bg-white border border-zinc-200 p-2 flex items-center justify-center mb-3 cursor-pointer"
                  >
                    <img
                      src={comp.imageUrl}
                      alt={comp.imageAlt}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-2 left-2 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-300">
                      {comp.categoryName.split("&")[0].trim()}
                    </span>
                    {comp.verified && (
                      <span className="absolute top-2 right-2 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-black text-[#ccff00] flex items-center space-x-1">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>Verified</span>
                      </span>
                    )}
                  </div>

                  {/* Name & Model Number */}
                  <div className="mb-1">
                    <span className="text-[10px] font-mono text-zinc-500 block truncate">
                      {comp.manufacturer} • {comp.modelNumber}
                    </span>
                    <Link
                      href={`/components/${comp.id}`}
                      className="text-sm font-black text-black group-hover:text-[#84cc16] transition-colors block"
                    >
                      {comp.name}
                    </Link>
                  </div>

                  <p className="mt-1 text-xs text-zinc-600 line-clamp-2 leading-relaxed">
                    {comp.shortDescription}
                  </p>

                  {/* Specs Pill List */}
                  <div className="mt-3 pt-2.5 border-t border-zinc-100 space-y-1 text-[11px] font-mono">
                    <div className="flex justify-between text-zinc-600">
                      <span>Voltage:</span>
                      <strong className="text-black truncate max-w-[130px]">{comp.operatingVoltage}</strong>
                    </div>
                    <div className="flex justify-between text-zinc-600">
                      <span>Package:</span>
                      <span className="text-black font-semibold truncate max-w-[130px]">
                        {comp.packageType}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Card Action */}
                <div className="mt-4 pt-3 border-t border-zinc-200 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedComponent(comp)}
                    className="text-[11px] font-mono font-bold text-zinc-600 hover:text-black underline"
                  >
                    Quick Spec
                  </button>

                  <Link
                    href={`/components/${comp.id}`}
                    className="px-3 py-1 rounded-full bg-black text-[#ccff00] text-[11px] font-bold hover:bg-zinc-800 transition-colors inline-flex items-center space-x-1"
                  >
                    <span>Full Blueprint</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Empty Search Results State */
          <div className="bg-white border-2 border-black rounded-3xl p-12 text-center shadow-brutal">
            <Boxes className="w-12 h-12 text-zinc-400 mx-auto mb-4" />
            <h3 className="text-xl font-black text-black mb-2">No Matching Components Found</h3>
            <p className="text-xs sm:text-sm text-zinc-600 max-w-md mx-auto mb-6 font-mono">
              No hardware matched your search criteria for &ldquo;{searchTerm}&rdquo; in category &ldquo;{selectedCategory}&rdquo;.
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

      {/* Component Detail Inspection Modal */}
      {selectedComponent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-white border-2 border-black rounded-3xl p-6 sm:p-8 shadow-brutal max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 mb-4 border-b border-black/15">
              <div>
                <span className="text-xs font-mono font-bold text-[#84cc16]">
                  {selectedComponent.categoryName} • QUICK SPEC
                </span>
                <h3 className="text-2xl font-black text-black">
                  {selectedComponent.name}
                </h3>
                <span className="text-xs font-mono text-zinc-500">
                  {selectedComponent.manufacturer} &mdash; Model: {selectedComponent.modelNumber}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComponent(null)}
                className="w-8 h-8 rounded-full border border-black flex items-center justify-center hover:bg-zinc-100 text-black font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Photo & Technical Details */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 mb-5 items-center">
              <div className="sm:col-span-5 aspect-square rounded-2xl bg-white border-2 border-black p-4 flex items-center justify-center">
                <img
                  src={selectedComponent.imageUrl}
                  alt={selectedComponent.imageAlt}
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="sm:col-span-7 space-y-2">
                <p className="text-xs text-zinc-700 leading-relaxed font-medium">
                  {selectedComponent.description || selectedComponent.shortDescription}
                </p>
                <div className="p-3 rounded-xl bg-[#f8faf7] border border-zinc-300 font-mono text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Operating Voltage:</span>
                    <strong className="text-black">{selectedComponent.operatingVoltage}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Package Type:</span>
                    <strong className="text-black">{selectedComponent.packageType}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Current Rating:</span>
                    <strong className="text-black">{selectedComponent.currentRating || "Standard I/O"}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Detailed Technical Specs Matrix */}
            <div className="space-y-2 mb-5">
              <span className="text-xs font-mono font-bold text-black uppercase">
                Parametric Specifications
              </span>
              <div className="rounded-xl border border-black overflow-hidden font-mono text-xs">
                <table className="w-full text-left">
                  <thead className="bg-[#f4f6f0] text-black border-b border-black font-bold">
                    <tr>
                      <th className="py-2 px-3">Parameter</th>
                      <th className="py-2 px-3">Rated Specification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 bg-white">
                    {Object.entries(selectedComponent.specs).map(([k, v]) => (
                      <tr key={k}>
                        <td className="py-2 px-3 text-zinc-600">{k}</td>
                        <td className="py-2 px-3 font-bold text-black">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pt-4 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
              <span className="text-zinc-500 text-[10px]">
                {selectedComponent.attribution}
              </span>
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => setSelectedComponent(null)}
                  className="px-4 py-1.5 rounded-full border border-black bg-white hover:bg-zinc-100 font-bold"
                >
                  Close
                </button>
                <Link
                  href={`/components/${selectedComponent.id}`}
                  className="px-4 py-1.5 rounded-full bg-black text-[#ccff00] hover:bg-zinc-800 font-bold flex items-center space-x-1"
                >
                  <span>Open Full Component Page</span>
                  <span>→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />

      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectProject={() => {}}
      />
    </div>
  );
}

export default function ComponentsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8faf7] text-black p-8 font-mono">Loading Catalogue...</div>}>
      <ComponentsContent />
    </Suspense>
  );
}
