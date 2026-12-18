"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ImageOff, Info } from "lucide-react";

interface ComponentImageProps {
  src: string;
  alt: string;
  attribution?: string;
  className?: string;
  aspectRatio?: "square" | "video" | "wide";
  showAttribution?: boolean;
}

export default function ComponentImage({
  src,
  alt,
  attribution,
  className = "",
  aspectRatio = "square",
  showAttribution = false,
}: ComponentImageProps) {
  const [error, setError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const aspectClasses = {
    square: "aspect-square",
    video: "aspect-[4/3]",
    wide: "aspect-[16/9]",
  };

  if (error || !src) {
    return (
      <div
        className={`relative w-full ${aspectClasses[aspectRatio]} bg-slate-100 border border-dashed border-zinc-400 rounded-lg flex flex-col items-center justify-center p-3 text-center ${className}`}
      >
        <ImageOff className="w-5 h-5 text-zinc-400 mb-1" />
        <span className="text-[10px] font-mono text-zinc-500 font-medium leading-tight">
          Photograph Unavailable
        </span>
        <span className="text-[9px] font-mono text-zinc-400 truncate max-w-[120px] mt-0.5">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${aspectClasses[aspectRatio]} bg-white border border-zinc-200 rounded-lg overflow-hidden flex items-center justify-center group ${className}`}
    >
      {/* Background blueprint subtle matrix */}
      <div className="absolute inset-0 blueprint-grid opacity-30 pointer-events-none" />

      {/* Loading placeholder skeleton */}
      {!loaded && (
        <div className="absolute inset-0 bg-zinc-100 animate-pulse flex items-center justify-center">
          <span className="text-[10px] font-mono text-zinc-400">Loading specs...</span>
        </div>
      )}

      {/* Real product photograph */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
        className={`w-full h-full object-contain p-2.5 transition-transform duration-300 group-hover:scale-105 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Optional Attribution Badge */}
      {showAttribution && attribution && (
        <div className="absolute bottom-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/80 backdrop-blur-sm text-[9px] font-mono text-zinc-200 px-1.5 py-0.5 rounded pointer-events-none">
          {attribution}
        </div>
      )}
    </div>
  );
}
