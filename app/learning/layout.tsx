import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Engineering Learning Hub",
  description:
    "Self-paced engineering modules with worked lessons, checkable answers and bench links that open the parts in 3D, plus the guided rover build track.",
  path: "/learning",
});

export default function LearningLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
