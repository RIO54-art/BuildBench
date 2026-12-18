import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Circuit Studio",
  description:
    "Wire circuits on a canvas: place parts, draw connections with the wire tool, undo mistakes, and read live validation before committing to a schematic.",
  path: "/circuit-studio",
});

export default function CircuitStudioLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
