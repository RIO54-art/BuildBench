import { PrismaClient } from '@prisma/client';
import seedData from './seedData.cjs';

const { ALL_COMPONENTS, ALL_PROJECTS } = seedData;
const prisma = new PrismaClient();

async function main() {
  console.log('--- BUILDBENCH SQLITE DATABASE SEED ---');
  console.log('Resetting existing database tables...');
  await prisma.projectComponent.deleteMany();
  await prisma.project.deleteMany();
  await prisma.component.deleteMany();

  console.log(`Seeding ${ALL_COMPONENTS.length} verified engineering components...`);
  for (const c of ALL_COMPONENTS) {
    await prisma.component.create({
      data: {
        id: c.id,
        name: c.name,
        manufacturer: c.manufacturer,
        modelNumber: c.modelNumber,
        categoryId: c.categoryId,
        categoryName: c.categoryName,
        subcategory: c.subcategory,
        imageUrl: c.imageUrl,
        imageAlt: c.imageAlt,
        shortDescription: c.shortDescription,
        description: c.description || c.shortDescription,
        operatingVoltage: c.operatingVoltage,
        currentRating: c.currentRating || null,
        powerConsumption: c.powerConsumption || null,
        packageType: c.packageType,
        datasheetUrl: c.datasheetUrl || null,
        attribution: c.attribution,
        license: c.license,
        verified: c.verified ?? true,
        inStock: c.inStock ?? true,
        specsJson: JSON.stringify(c.specs || {}),
        pinoutJson: JSON.stringify(c.pinDefinitions || (c.pinout ? c.pinout.map(p => ({ pin: p, name: p, type: 'digital', description: p })) : [])),
        alternativesJson: JSON.stringify(c.alternativeComponentIds || []),
        compatiblesJson: JSON.stringify(c.compatibleComponentIds || []),
      },
    });
  }

  console.log(`Seeding ${ALL_PROJECTS.length} curated demonstration projects...`);
  for (const p of ALL_PROJECTS) {
    const createdProject = await prisma.project.create({
      data: {
        id: p.id,
        title: p.title,
        slug: p.slug,
        disciplineId: p.disciplineId,
        disciplineName: p.disciplineName,
        difficulty: p.difficulty,
        difficultyBadge: p.difficultyBadge || null,
        shortDescription: p.shortDescription,
        description: p.description || p.shortDescription,
        estimatedTime: p.estimatedTime,
        estimatedCost: p.estimatedCost || null,
        imageUrl: p.imageUrl,
        imageAlt: p.imageAlt,
        subtitle: p.subtitle || null,
        featured: p.featured ?? false,
        verificationStatus: p.verificationStatus || 'Physically Bench-Tested',
        toolsJson: JSON.stringify(p.requiredTools || []),
        tagsJson: JSON.stringify(p.tags || []),
        schematicUrl: p.schematicUrl || null,
        circuitDescription: p.circuitDescription || null,
        assemblyStepsJson: JSON.stringify(p.assemblySteps || []),
        sourceCodeJson: JSON.stringify(p.sourceCode || {}),
        testingJson: JSON.stringify(p.testingInstructions || []),
        troubleshootJson: JSON.stringify(p.troubleshooting || []),
        safetyNotesJson: JSON.stringify(p.safetyNotes || []),
        sourcesJson: JSON.stringify(p.sources || []),
      },
    });

    if (p.componentsPreview && p.componentsPreview.length > 0) {
      for (const compRef of p.componentsPreview) {
        if (compRef.componentId) {
          try {
            await prisma.projectComponent.create({
              data: {
                projectId: createdProject.id,
                componentId: compRef.componentId,
                quantity: compRef.count || 1,
                specifications: compRef.specifications || null,
                notes: compRef.type || null,
              },
            });
          } catch (err) {
            console.warn(`Could not link component ${compRef.componentId} to project ${createdProject.id}:`, err.message);
          }
        }
      }
    }
  }

  const compCount = await prisma.component.count();
  const projCount = await prisma.project.count();
  const linkCount = await prisma.projectComponent.count();

  console.log('\n=== SEEDING SUMMARY ===');
  console.log(`✓ Components inserted: ${compCount}`);
  console.log(`✓ Projects inserted: ${projCount}`);
  console.log(`✓ Relational Links created: ${linkCount}`);
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
