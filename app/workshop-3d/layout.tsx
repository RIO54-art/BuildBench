import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "3D Workbench",
  description:
    "Place a kit's parts on a 3D bench, orbit the camera, and open build presets straight from a lesson or a build-track step.",
  path: "/workshop-3d",
});

export default function Workshop3DLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
