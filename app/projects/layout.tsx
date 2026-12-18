import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Engineering Projects",
  description:
    "Full build guides with schematics, source code, assembly steps and troubleshooting, tagged by discipline, difficulty and verification status.",
  path: "/projects",
});

export default function ProjectsLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
