import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Cloud Test (Phase A)",
  description:
    "Internal Supabase and Prisma connectivity check used during development. Not part of the public site.",
  path: "/cloud-test",
  noIndex: true,
});

export default function CloudTestLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
