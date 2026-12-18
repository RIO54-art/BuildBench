import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Community & Testing Lab",
  description:
    "Community builds and bench-test reports: what peers built, how it was verified, and which submitted projects graduate to the library.",
  path: "/community",
});

export default function CommunityLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
