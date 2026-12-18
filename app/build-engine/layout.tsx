import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Build Engine",
  description:
    "Inventory-aware project discovery: pick the parts on your workbench and get the projects you can build, with schematic validation and bill-of-materials resolution.",
  path: "/build-engine",
});

export default function BuildEngineLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
