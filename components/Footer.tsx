import React from "react";
import Link from "next/link";
import { ShieldCheck, ArrowUpRight } from "lucide-react";

interface FooterProps {
  onReplayIntro?: () => void;
}

export default function Footer({ onReplayIntro }: FooterProps) {
  const currentYear = 2026;

  return (
    <footer className="bg-white border-t-2 border-black text-zinc-700 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand & About */}
          <div className="lg:col-span-2 space-y-3">
            <Link href="/" className="flex items-center space-x-2">
              <svg width="28" height="28" viewBox="0 0 36 36" className="w-7 h-7">
                <polygon points="18,3 32,11 18,19 4,11" fill="#ccff00" stroke="#0a0c0a" strokeWidth="2.5" />
                <polygon points="4,11 18,19 18,33 4,25" fill="#0a0c0a" stroke="#0a0c0a" strokeWidth="2.5" />
                <polygon points="18,19 32,11 32,25 18,33" fill="#ffffff" stroke="#0a0c0a" strokeWidth="2.5" />
              </svg>
              <span className="text-lg font-black tracking-tight text-black">
                BuildBench
              </span>
            </Link>

            <p className="text-zinc-600 text-xs leading-relaxed max-w-sm">
              The premier open-access multi-disciplinary engineering workbench.
              Discover projects, verify schematics, simulate 3D kinematics, and turn
              ideas into physical reality.
            </p>

            <div className="flex items-center space-x-2 text-[11px] font-mono text-zinc-500">
              <span className="flex items-center gap-1 font-bold text-black">
                <ShieldCheck className="w-3.5 h-3.5 text-[#84cc16]" />
                Open Hardware Compliant
              </span>
              <span>•</span>
              <span>v0.1 Neo-Industrial</span>
            </div>
          </div>

          {/* Projects */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-mono font-black uppercase tracking-wider text-black">
              PROJECTS
            </h4>
            <ul className="space-y-1.5 font-medium text-xs">
              <li>
                <Link href="/projects" className="hover:text-black hover:underline">
                  All Engineering Projects
                </Link>
              </li>
              <li>
                <Link href="/projects?discipline=robotics" className="hover:text-black hover:underline">
                  Robotics & Automation
                </Link>
              </li>
              <li>
                <Link href="/projects?discipline=iot" className="hover:text-black hover:underline">
                  IoT & Embedded Systems
                </Link>
              </li>
              <li>
                <Link href="/projects?discipline=renewable-energy" className="hover:text-black hover:underline">
                  Renewable Energy
                </Link>
              </li>
            </ul>
          </div>

          {/* Components & Lab */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-mono font-black uppercase tracking-wider text-black">
              COMPONENTS
            </h4>
            <ul className="space-y-1.5 font-medium text-xs">
              <li>
                <Link href="/components" className="hover:text-black hover:underline">
                  Silicon & Parts Library
                </Link>
              </li>
              <li>
                <Link href="/components?category=microcontrollers" className="hover:text-black hover:underline">
                  Microcontrollers (ATmega, ESP32)
                </Link>
              </li>
              <li>
                <Link href="/components?category=sensors" className="hover:text-black hover:underline">
                  Sensors & IMUs
                </Link>
              </li>
              <li>
                <Link href="/simulation-lab" className="hover:text-black hover:underline flex items-center gap-1">
                  <span>Simulation Lab</span>
                  <span className="text-[9px] font-mono px-1 rounded bg-[#ccff00] text-black font-bold">
                    PREVIEW
                  </span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Community & Contact */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-mono font-black uppercase tracking-wider text-black">
              COMMUNITY
            </h4>
            <ul className="space-y-1.5 font-medium text-xs">
              <li>
                <Link href="/learning" className="hover:text-black hover:underline">
                  Learning Modules
                </Link>
              </li>
              <li>
                <Link href="/community" className="hover:text-black hover:underline">
                  Peer Review Council
                </Link>
              </li>
              <li>
                <a
                  href="mailto:contact@buildbench.engineering"
                  className="hover:text-black hover:underline inline-flex items-center gap-1"
                >
                  <span>Contact Engineering</span>
                  <ArrowUpRight className="w-3 h-3 text-zinc-500" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-8 pt-6 border-t border-zinc-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-zinc-500 font-mono">
          <p>© {currentYear} BuildBench Engineering. Light Neo-Brutalist Architecture.</p>
          <div className="flex items-center space-x-3">
            {onReplayIntro && (
              <button
                type="button"
                onClick={onReplayIntro}
                className="hover:text-black hover:underline cursor-pointer flex items-center gap-1 font-bold"
              >
                <span>Replay Intro Animation</span>
                <span>↻</span>
              </button>
            )}
            <span>•</span>
            <span>WHITE + BLACK + ACID LIME</span>
            <span>•</span>
            <span className="text-black font-bold">READY</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
