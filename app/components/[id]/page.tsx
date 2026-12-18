import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getAllComponents, getComponentById, getProjectsForComponent } from "@/lib/db";
import { pageMetadata } from "@/lib/site";
import {
  ArrowLeft,
  ExternalLink,
  Cpu,
  Layers,
  ShieldCheck,
  Zap,
  Tag,
  CheckCircle2,
  FolderGit2,
  AlertCircle,
  FileText,
} from "lucide-react";

export async function generateStaticParams() {
  const components = await getAllComponents();
  return components.map((c) => ({ id: c.id }));
}

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const component = await getComponentById(params.id);
  if (!component) {
    return { title: "Component not found", robots: { index: false, follow: false } };
  }

  return pageMetadata({
    title: `${component.name} (${component.modelNumber})`,
    description: `${component.shortDescription} ${component.manufacturer}, ${component.packageType}, ${component.operatingVoltage}.`,
    path: `/components/${params.id}`,
    image: component.imageUrl
      ? { url: component.imageUrl, alt: component.imageAlt }
      : undefined,
  });
}

interface ComponentPageProps {
  params: { id: string };
}

export default async function ComponentDetailPage({ params }: ComponentPageProps) {
  const component = await getComponentById(params.id);
  if (!component) {
    notFound();
  }

  const allComponents = await getAllComponents();
  const relatedProjects = await getProjectsForComponent(component.id);

  const compatibleComponents = (component.compatibleComponentIds || [])
    .map((cid) => allComponents.find((c) => c.id === cid))
    .filter(Boolean);

  const alternativeComponents = (component.alternativeComponentIds || [])
    .map((cid) => allComponents.find((c) => c.id === cid))
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-[#f8faf7] text-black flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        {/* Navigation Breadcrumb */}
        <div className="mb-6">
          <Link
            href="/components"
            className="inline-flex items-center space-x-1.5 text-xs font-mono font-bold text-zinc-600 hover:text-black mb-3 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Component Library</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded bg-[#ccff00] border border-black text-black">
              {component.categoryName}
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-200 border border-zinc-400 text-zinc-700">
              {component.subcategory}
            </span>
            {component.verified && (
              <span className="inline-flex items-center space-x-1 text-[10px] font-mono px-2 py-0.5 rounded bg-black text-white">
                <CheckCircle2 className="w-3 h-3 text-[#ccff00]" />
                <span>Verified Spec</span>
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-black tracking-tight">
            {component.name}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
            {component.description || component.shortDescription}
          </p>
        </div>

        {/* Hero Section: Product Photograph & Key Electrical Specs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
          {/* Large Product Photograph */}
          <div className="lg:col-span-6 bg-white border-2 border-black rounded-3xl p-6 shadow-brutal flex flex-col justify-between">
            <div className="relative w-full aspect-square bg-[#fbfcfb] rounded-2xl overflow-hidden border border-zinc-200 p-6 flex items-center justify-center">
              <img
                src={component.imageUrl}
                alt={component.imageAlt}
                className="w-full h-full object-contain"
              />
              <div className="absolute bottom-3 left-3 right-3 bg-white/95 border border-black/20 rounded-lg p-2 text-[10px] font-mono text-zinc-500 flex justify-between items-center shadow-sm">
                <span>Model: <strong>{component.modelNumber}</strong></span>
                <span>{component.attribution}</span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
              <div>
                <span className="text-zinc-500">Manufacturer: </span>
                <strong className="text-black">{component.manufacturer}</strong>
              </div>
              <div>
                <span className="text-zinc-500">Package: </span>
                <strong className="text-black">{component.packageType}</strong>
              </div>
              {component.datasheetUrl && (
                <a
                  href={component.datasheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-full bg-black text-[#ccff00] font-bold text-xs hover:bg-zinc-800 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Official Datasheet PDF</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {/* Technical Specifications Panel */}
          <div className="lg:col-span-6 flex flex-col space-y-6">
            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white border-2 border-black rounded-2xl p-4 shadow-brutal-sm">
                <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-1">
                  Operating Voltage
                </span>
                <span className="text-lg font-black text-black">
                  {component.operatingVoltage}
                </span>
              </div>
              <div className="bg-white border-2 border-black rounded-2xl p-4 shadow-brutal-sm">
                <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-1">
                  Current Rating
                </span>
                <span className="text-lg font-black text-black">
                  {component.currentRating || "Standard I/O"}
                </span>
              </div>
            </div>

            {/* Complete Specifications Table */}
            <div className="bg-white border-2 border-black rounded-2xl p-6 shadow-brutal flex-1">
              <h2 className="text-sm font-mono font-black uppercase tracking-wider text-black mb-4 flex items-center space-x-2">
                <Zap className="w-4 h-4 text-[#84cc16]" />
                <span>Electrical & Physical Specifications</span>
              </h2>

              <div className="divide-y divide-zinc-200 text-xs sm:text-sm font-mono">
                {Object.entries(component.specs).map(([key, val]) => (
                  <div key={key} className="py-2.5 flex justify-between items-start gap-4">
                    <span className="text-zinc-500 shrink-0">{key}</span>
                    <strong className="text-black text-right">{val}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Pin Configuration & Pinout Diagram */}
        {component.pinDefinitions && component.pinDefinitions.length > 0 && (
          <div className="bg-white border-2 border-black rounded-3xl p-6 sm:p-8 shadow-brutal mb-12">
            <div className="flex items-center space-x-2 mb-4">
              <span className="text-[#84cc16] font-black text-lg">||</span>
              <h2 className="text-lg font-black text-black tracking-tight uppercase">
                Pin Configuration & Header Definition
              </h2>
            </div>
            <p className="text-xs text-zinc-600 mb-6 font-mono">
              Verified terminal pin mapping and functional electrical definitions for circuit schematics.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm font-mono">
                <thead>
                  <tr className="border-b-2 border-black bg-zinc-100">
                    <th className="py-2.5 px-3 font-black text-black">PIN / TERMINAL</th>
                    <th className="py-2.5 px-3 font-black text-black">NAME</th>
                    <th className="py-2.5 px-3 font-black text-black">TYPE</th>
                    <th className="py-2.5 px-3 font-black text-black">ELECTRICAL DESCRIPTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {component.pinDefinitions.map((pin: any, idx: number) => (
                    <tr key={idx} className="hover:bg-zinc-50">
                      <td className="py-2.5 px-3 font-bold text-black">{pin.pin}</td>
                      <td className="py-2.5 px-3 font-bold text-[#84cc16]">{pin.name}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-zinc-200 text-zinc-800 uppercase">
                          {pin.type}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-zinc-600">{pin.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Related Projects Using This Component (Genuine Many-to-Many Relationship) */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center space-x-1.5 mb-1">
                <span className="text-[#84cc16] font-black text-lg">||</span>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-black">
                  PROJECT RELATIONSHIPS
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-black tracking-tight">
                Projects Built with {component.name}
              </h2>
            </div>
            <span className="text-xs font-mono px-3 py-1 rounded-full bg-white border border-black font-bold">
              {relatedProjects.length} Associated Projects
            </span>
          </div>

          {relatedProjects.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {relatedProjects.map((p) => (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className="group bg-white border border-black rounded-2xl overflow-hidden shadow-brutal-sm hover:shadow-brutal hover:-translate-y-1 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="relative w-full h-44 overflow-hidden bg-zinc-100 border-b border-black">
                      <img
                        src={p.imageUrl}
                        alt={p.imageAlt}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-3 left-3 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-black/85 text-white">
                        {p.difficulty}
                      </span>
                    </div>

                    <div className="p-4">
                      <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-1">
                        {p.disciplineName}
                      </span>
                      <h3 className="text-base font-black text-black group-hover:text-[#84cc16] transition-colors">
                        {p.title}
                      </h3>
                      <p className="mt-1 text-xs text-zinc-600 line-clamp-2">
                        {p.shortDescription}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 py-3 bg-zinc-50 border-t border-zinc-200 flex justify-between items-center text-xs font-mono font-bold">
                    <span>Est. Time: {p.estimatedTime}</span>
                    <span className="text-[#84cc16] group-hover:underline">View Blueprint →</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="bg-white border-2 border-dashed border-zinc-300 rounded-2xl p-8 text-center text-zinc-500 font-mono text-xs">
              No public demonstration projects currently assigned to this component.
            </div>
          )}
        </div>

        {/* Compatible & Alternative Components Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Compatible Hardware */}
          <div className="bg-white border-2 border-black rounded-3xl p-6 shadow-brutal">
            <h2 className="text-base font-black text-black tracking-tight uppercase mb-4 flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-[#84cc16]" />
              <span>Compatible Hardware & Drivers</span>
            </h2>

            {compatibleComponents.length > 0 ? (
              <div className="space-y-3">
                {compatibleComponents.map((c: any) => (
                  <Link
                    key={c.id}
                    href={`/components/${c.id}`}
                    className="flex items-center space-x-3 p-2.5 rounded-xl border border-zinc-200 hover:border-black hover:bg-zinc-50 transition-all"
                  >
                    <div className="w-12 h-12 bg-white rounded-lg border border-zinc-200 p-1 flex items-center justify-center shrink-0">
                      <img src={c.imageUrl} alt={c.name} className="w-full h-full object-contain" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-black text-black truncate">{c.name}</h4>
                      <span className="text-[10px] font-mono text-zinc-500 block">{c.categoryName}</span>
                    </div>
                    <span className="text-xs text-zinc-400 font-bold">→</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs font-mono text-zinc-500">Universal standard interface compatible.</p>
            )}
          </div>

          {/* Alternative Components */}
          <div className="bg-white border-2 border-black rounded-3xl p-6 shadow-brutal">
            <h2 className="text-base font-black text-black tracking-tight uppercase mb-4 flex items-center space-x-2">
              <Layers className="w-4 h-4 text-zinc-700" />
              <span>Alternative Drop-in & Equivalent Parts</span>
            </h2>

            {alternativeComponents.length > 0 ? (
              <div className="space-y-3">
                {alternativeComponents.map((c: any) => (
                  <Link
                    key={c.id}
                    href={`/components/${c.id}`}
                    className="flex items-center space-x-3 p-2.5 rounded-xl border border-zinc-200 hover:border-black hover:bg-zinc-50 transition-all"
                  >
                    <div className="w-12 h-12 bg-white rounded-lg border border-zinc-200 p-1 flex items-center justify-center shrink-0">
                      <img src={c.imageUrl} alt={c.name} className="w-full h-full object-contain" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-black text-black truncate">{c.name}</h4>
                      <span className="text-[10px] font-mono text-zinc-500 block">{c.categoryName}</span>
                    </div>
                    <span className="text-xs text-zinc-400 font-bold">→</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs font-mono text-zinc-500">No direct pin-for-pin drop-in alternatives listed.</p>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
