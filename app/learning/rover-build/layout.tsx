import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Rover Build Track",
  description:
    "Ten steps from a flat-pack to a four-wheel rover that drives, looks around and stops before the wall. Tick each action as you finish it — progress is saved in your browser.",
  path: "/learning/rover-build",
});

export default function RoverBuildLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
