import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Component Library",
  description:
    "Verified parts with datasheets, pinouts, operating specs and compatible alternatives, cross-referenced to the projects that use them.",
  path: "/components",
});

export default function ComponentsLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
