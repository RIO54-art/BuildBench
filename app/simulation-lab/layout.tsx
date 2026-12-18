import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Virtual Simulation Lab",
  description:
    "Simulation modules for circuits and mechanics, each with its development status, planned features and current research preview.",
  path: "/simulation-lab",
});

export default function SimulationLabLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
