import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CURRICULUM, formatMinutes, lessonMinutes } from "@/data/curriculum";
import { pageMetadata } from "@/lib/site";

export function generateMetadata({ params }: { params: { module: string } }): Metadata {
  const course = CURRICULUM.find((module) => module.slug === params.module);

  if (!course) {
    return { title: "Module not found", robots: { index: false, follow: false } };
  }

  return pageMetadata({
    title: course.title,
    description: `${course.description} ${course.lessons.length} lessons, ${formatMinutes(
      lessonMinutes(course),
    )} of guided reading, ${course.level.toLowerCase()} level.`,
    path: `/learning/${course.slug}`,
  });
}

export default function ModuleLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
