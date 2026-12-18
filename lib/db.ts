import { PrismaClient } from "@prisma/client";
import { ALL_COMPONENTS, ALL_PROJECTS, COMPONENT_CATEGORIES, DISCIPLINES } from "@/data/catalogueData";
import { ComponentItem, EngineeringProject } from "@/data/types";

// PrismaClient singleton for Next.js
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/**
 * Normalizes a database component record into the standard ComponentItem interface.
 */
function mapDbComponent(raw: any): ComponentItem {
  let specs: Record<string, string> = {};
  let pinDefinitions: any[] = [];
  let alternativeComponentIds: string[] = [];
  let compatibleComponentIds: string[] = [];

  try {
    specs = raw.specsJson ? JSON.parse(raw.specsJson) : {};
  } catch {}
  try {
    pinDefinitions = raw.pinoutJson ? JSON.parse(raw.pinoutJson) : [];
  } catch {}
  try {
    alternativeComponentIds = raw.alternativesJson ? JSON.parse(raw.alternativesJson) : [];
  } catch {}
  try {
    compatibleComponentIds = raw.compatiblesJson ? JSON.parse(raw.compatiblesJson) : [];
  } catch {}

  const pinout = pinDefinitions.map((p) => (typeof p === "string" ? p : p.pin || p.name));

  return {
    id: raw.id,
    name: raw.name,
    slug: raw.id,
    manufacturer: raw.manufacturer,
    modelNumber: raw.modelNumber,
    categoryId: raw.categoryId,
    categoryName: raw.categoryName,
    subcategory: raw.subcategory,
    shortDescription: raw.shortDescription,
    description: raw.description,
    imageUrl: raw.imageUrl,
    imageAlt: raw.imageAlt,
    attribution: raw.attribution,
    license: raw.license,
    packageType: raw.packageType,
    operatingVoltage: raw.operatingVoltage,
    currentRating: raw.currentRating || undefined,
    powerConsumption: raw.powerConsumption || undefined,
    datasheetUrl: raw.datasheetUrl || undefined,
    specs,
    inStock: raw.inStock,
    verified: raw.verified,
    pinout,
    pinDefinitions,
    alternativeComponentIds,
    compatibleComponentIds,
  };
}

/**
 * Normalizes a database project record into the standard EngineeringProject interface.
 */
function mapDbProject(raw: any): EngineeringProject {
  let requiredTools: string[] = [];
  let tags: string[] = [];
  let assemblySteps: any[] = [];
  let sourceCode: any = undefined;
  let testingInstructions: string[] = [];
  let troubleshooting: any[] = [];
  let safetyNotes: string[] = [];
  let sources: any[] = [];

  try {
    requiredTools = raw.toolsJson ? JSON.parse(raw.toolsJson) : [];
  } catch {}
  try {
    tags = raw.tagsJson ? JSON.parse(raw.tagsJson) : [];
  } catch {}
  try {
    assemblySteps = raw.assemblyStepsJson ? JSON.parse(raw.assemblyStepsJson) : [];
  } catch {}
  try {
    sourceCode = raw.sourceCodeJson ? JSON.parse(raw.sourceCodeJson) : undefined;
  } catch {}
  try {
    testingInstructions = raw.testingJson ? JSON.parse(raw.testingJson) : [];
  } catch {}
  try {
    troubleshooting = raw.troubleshootJson ? JSON.parse(raw.troubleshootJson) : [];
  } catch {}
  try {
    safetyNotes = raw.safetyNotesJson ? JSON.parse(raw.safetyNotesJson) : [];
  } catch {}
  try {
    sources = raw.sourcesJson ? JSON.parse(raw.sourcesJson) : [];
  } catch {}

  const componentsPreview =
    raw.requiredComponents?.map((rc: any) => ({
      name: rc.component?.name || rc.componentId,
      type: rc.notes || rc.component?.categoryName || "Component",
      count: rc.quantity,
      componentId: rc.componentId,
      specifications: rc.specifications || undefined,
    })) || [];

  return {
    id: raw.id,
    title: raw.title,
    slug: raw.slug,
    disciplineId: raw.disciplineId,
    disciplineName: raw.disciplineName,
    difficulty: raw.difficulty as any,
    difficultyBadge: raw.difficultyBadge || undefined,
    subtitle: raw.subtitle || undefined,
    shortDescription: raw.shortDescription,
    description: raw.description,
    estimatedTime: raw.estimatedTime,
    estimatedCost: raw.estimatedCost || undefined,
    imageUrl: raw.imageUrl,
    imageAlt: raw.imageAlt,
    featured: raw.featured,
    verificationStatus: raw.verificationStatus as any,
    componentsPreview,
    requiredTools,
    tags,
    schematicUrl: raw.schematicUrl || undefined,
    circuitDescription: raw.circuitDescription || undefined,
    assemblySteps,
    sourceCode,
    testingInstructions,
    troubleshooting,
    safetyNotes,
    sources,
  };
}

// ─────────────────────────────────────────────────────────────
// REPOSITORY METHODS WITH SAFE FALLBACK
// ─────────────────────────────────────────────────────────────

export async function getAllComponents(): Promise<ComponentItem[]> {
  try {
    const records = await prisma.component.findMany({
      orderBy: { name: "asc" },
    });
    if (records.length > 0) {
      return records.map(mapDbComponent);
    }
  } catch (err) {
    console.warn("Prisma getAllComponents fallback to memory dataset:", err);
  }
  return ALL_COMPONENTS;
}

export async function getComponentById(id: string): Promise<ComponentItem | null> {
  try {
    const record = await prisma.component.findUnique({
      where: { id },
    });
    if (record) return mapDbComponent(record);
  } catch (err) {
    console.warn(`Prisma getComponentById fallback for ${id}:`, err);
  }
  return ALL_COMPONENTS.find((c) => c.id === id) || null;
}

export async function getAllProjects(): Promise<EngineeringProject[]> {
  try {
    const records = await prisma.project.findMany({
      include: {
        requiredComponents: {
          include: { component: true },
        },
      },
      orderBy: { title: "asc" },
    });
    if (records.length > 0) {
      return records.map(mapDbProject);
    }
  } catch (err) {
    console.warn("Prisma getAllProjects fallback to memory dataset:", err);
  }
  return ALL_PROJECTS;
}

export async function getProjectById(idOrSlug: string): Promise<EngineeringProject | null> {
  try {
    const record = await prisma.project.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        requiredComponents: {
          include: { component: true },
        },
      },
    });
    if (record) return mapDbProject(record);
  } catch (err) {
    console.warn(`Prisma getProjectById fallback for ${idOrSlug}:`, err);
  }
  return ALL_PROJECTS.find((p) => p.id === idOrSlug || p.slug === idOrSlug) || null;
}

export async function getProjectsForComponent(componentId: string): Promise<EngineeringProject[]> {
  try {
    const links = await prisma.projectComponent.findMany({
      where: { componentId },
      include: {
        project: {
          include: {
            requiredComponents: {
              include: { component: true },
            },
          },
        },
      },
    });
    if (links.length > 0) {
      return links.map((l) => mapDbProject(l.project));
    }
  } catch (err) {
    console.warn(`Prisma getProjectsForComponent fallback for ${componentId}:`, err);
  }
  return ALL_PROJECTS.filter((p) =>
    p.componentsPreview?.some((c) => c.componentId === componentId)
  );
}

export { COMPONENT_CATEGORIES, DISCIPLINES };
