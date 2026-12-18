import type { MetadataRoute } from "next";
import { CURRICULUM } from "@/data/curriculum";
import { getAllComponents, getAllProjects } from "@/lib/db";
import { SITE_URL } from "@/lib/site";

/** Static routes, in rough order of importance. /cloud-test is internal. */
const STATIC_ROUTES: Array<{
  path: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
}> = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/projects", priority: 0.9, changeFrequency: "weekly" },
  { path: "/components", priority: 0.9, changeFrequency: "weekly" },
  { path: "/learning", priority: 0.9, changeFrequency: "weekly" },
  { path: "/learning/rover-build", priority: 0.8, changeFrequency: "monthly" },
  { path: "/build-engine", priority: 0.7, changeFrequency: "monthly" },
  { path: "/workshop-3d", priority: 0.7, changeFrequency: "monthly" },
  { path: "/simulation-lab", priority: 0.6, changeFrequency: "monthly" },
  { path: "/circuit-studio", priority: 0.6, changeFrequency: "monthly" },
  { path: "/community", priority: 0.5, changeFrequency: "weekly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, components] = await Promise.all([
    getAllProjects(),
    getAllComponents(),
  ]);

  const lastModified = new Date();

  return [
    ...STATIC_ROUTES.map(({ path, priority, changeFrequency }) => ({
      url: `${SITE_URL}${path}`,
      lastModified,
      changeFrequency,
      priority,
    })),
    ...CURRICULUM.map((course) => ({
      url: `${SITE_URL}/learning/${course.slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...projects.map((project) => ({
      url: `${SITE_URL}/projects/${project.id}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...components.map((component) => ({
      url: `${SITE_URL}/components/${component.id}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
