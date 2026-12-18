import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ArrowLeft, Cpu, GraduationCap } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#f8faf7] text-black flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="w-full max-w-2xl border-2 border-black bg-white rounded-2xl shadow-[6px_6px_0px_0px_#000] p-8 sm:p-12">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-zinc-500">
            <span className="text-[#ccff00] font-black">||</span>
            Error 404
          </div>

          <h1 className="mt-3 text-4xl sm:text-6xl font-black tracking-tight leading-none">
            Off the bench.
          </h1>

          <p className="mt-4 text-sm sm:text-base text-zinc-600 max-w-md leading-relaxed">
            This page isn&apos;t in the library. It may have been renamed, or the link
            was typed by hand.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 border-2 border-black bg-[#ccff00] px-5 py-2.5 rounded-lg font-mono text-xs font-bold uppercase tracking-wider hover:bg-black hover:text-[#ccff00] transition-colors shadow-[3px_3px_0px_0px_#000] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to home
            </Link>

            <Link
              href="/projects"
              className="inline-flex items-center gap-2 border-2 border-black bg-white px-5 py-2.5 rounded-lg font-mono text-xs font-bold uppercase tracking-wider hover:bg-zinc-100 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            >
              <Cpu className="h-4 w-4" aria-hidden="true" />
              Project library
            </Link>

            <Link
              href="/learning"
              className="inline-flex items-center gap-2 border-2 border-black bg-white px-5 py-2.5 rounded-lg font-mono text-xs font-bold uppercase tracking-wider hover:bg-zinc-100 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
            >
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              Learning hub
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
