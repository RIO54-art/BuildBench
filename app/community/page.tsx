"use client";

import React, { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import GlobalSearchModal from "@/components/GlobalSearchModal";
import CommunityWorkflow from "@/components/CommunityWorkflow";
import {
  Users,
  ArrowLeft,
  ShieldCheck,
  GitPullRequest,
  Send,
} from "lucide-react";

export default function CommunityPage() {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [proposalTitle, setProposalTitle] = useState("");
  const [proposalDiscipline, setProposalDiscipline] = useState("Electronics");
  const [proposalDesc, setProposalDesc] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmitProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (proposalTitle.trim() && proposalDesc.trim()) {
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 5000);
      setProposalTitle("");
      setProposalDesc("");
    }
  };

  return (
    <div className="min-h-screen bg-[#f8faf7] text-black flex flex-col font-sans">
      <Navbar onOpenSearch={() => setIsSearchOpen(true)} />

      <main className="flex-1 pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        {/* Breadcrumb */}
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
                  PEER REVIEW COUNCIL
                </span>
                <span className="text-[#a3e635] font-black text-xs">{"///////"}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-black tracking-tight">
                Community & Testing Lab
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-zinc-600 max-w-2xl">
                Collaborative verification standards, project submission gates, and peer-review audits for open hardware.
              </p>
            </div>

            <span className="text-xs font-mono px-3 py-1.5 rounded-full bg-[#ccff00] border border-black text-black font-bold shadow-brutal-sm">
              Standards v1.0
            </span>
          </div>
        </div>

        {/* Workflow Component */}
        <div className="mb-10">
          <CommunityWorkflow />
        </div>

        {/* Submission Standards & Proposal Box */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Submission Guidelines */}
          <div className="lg:col-span-6 rounded-2xl bg-white border-2 border-black p-6 shadow-brutal space-y-4">
            <div className="flex items-center space-x-2 text-black">
              <ShieldCheck className="w-5 h-5 text-[#84cc16]" />
              <h3 className="text-lg font-black uppercase">Hardware Submission Gates</h3>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-zinc-800 leading-relaxed">
              <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-300 space-y-1">
                <span className="font-bold text-black">1. Electrical DRC Verification:</span>
                <p className="text-zinc-600 text-xs">
                  All KiCad / Eagle schematics must pass Design Rule Checks with zero unconnected net errors or short circuits.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-300 space-y-1">
                <span className="font-bold text-black">2. Open & Sourced Bill of Materials:</span>
                <p className="text-zinc-600 text-xs">
                  All components must have clear manufacturer part numbers (MPNs) and available distributor datasheets.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-300 space-y-1">
                <span className="font-bold text-black">3. Reproducible Firmware:</span>
                <p className="text-zinc-600 text-xs">
                  Firmware must compile in open toolchains (PlatformIO, GCC, ESP-IDF) without requiring proprietary closed binary blobs.
                </p>
              </div>
            </div>
          </div>

          {/* Submit a Project Proposal Form */}
          <div className="lg:col-span-6 rounded-2xl bg-white border-2 border-black p-6 shadow-brutal">
            <div className="flex items-center space-x-2 text-black mb-1.5">
              <GitPullRequest className="w-5 h-5 text-black" />
              <h3 className="text-lg font-black uppercase">Draft Project Proposal</h3>
            </div>
            <p className="text-xs text-zinc-600 mb-4">
              Have an engineering design you want reviewed and added to BuildBench? Submit a draft proposal.
            </p>

            {submitted ? (
              <div className="p-6 rounded-xl bg-[#f2fce2] border-2 border-black text-center space-y-2">
                <div className="w-9 h-9 rounded-full bg-[#ccff00] border border-black text-black font-bold flex items-center justify-center mx-auto">
                  ✓
                </div>
                <h4 className="text-base font-black text-black">Proposal Received!</h4>
                <p className="text-xs text-zinc-700">
                  Your project proposal has been queued for the BuildBench demonstration log.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitProposal} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-mono font-bold text-black mb-1">
                    Project Name
                  </label>
                  <input
                    type="text"
                    required
                    value={proposalTitle}
                    onChange={(e) => setProposalTitle(e.target.value)}
                    placeholder="e.g., Closed-Loop Micro Robotic Gripper"
                    className="w-full px-3 py-2 bg-white border-2 border-black rounded-xl text-xs sm:text-sm text-black placeholder-zinc-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-black mb-1">
                    Engineering Discipline
                  </label>
                  <select
                    value={proposalDiscipline}
                    onChange={(e) => setProposalDiscipline(e.target.value)}
                    className="w-full px-3 py-2 bg-white border-2 border-black rounded-xl text-xs sm:text-sm text-black focus:outline-none"
                  >
                    <option value="Electronics">Electronics</option>
                    <option value="Robotics and Automation">Robotics and Automation</option>
                    <option value="Mechanical Engineering">Mechanical Engineering</option>
                    <option value="IoT and Communication">IoT and Communication</option>
                    <option value="Renewable Energy">Renewable Energy</option>
                    <option value="Computer Science">Computer Science</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-black mb-1">
                    Technical Summary & Components
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={proposalDesc}
                    onChange={(e) => setProposalDesc(e.target.value)}
                    placeholder="Describe kinematics, circuit topology, and microcontrollers used..."
                    className="w-full px-3 py-2 bg-white border-2 border-black rounded-xl text-xs sm:text-sm text-black placeholder-zinc-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-full bg-black text-[#ccff00] hover:bg-zinc-800 font-bold text-xs sm:text-sm transition-all shadow-brutal-sm flex items-center justify-center space-x-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit for Technical Review</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <Footer />

      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectProject={() => {}}
      />
    </div>
  );
}
