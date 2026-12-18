export type DifficultyLevel = "Beginner" | "Intermediate" | "Advanced";

export interface EngineeringDiscipline {
  id: string;
  name: string;
  slug: string;
  iconName: string;
  shortDescription: string;
  subcategories: string[];
  projectCount: number;
  componentCount: number;
  disciplineCode: string;
  iconVisual?: string;
}

export interface PinDefinition {
  pin: string;
  name: string;
  type: "power" | "ground" | "digital" | "analog" | "communication" | "pwm" | "control";
  description: string;
}

export interface AssemblyStep {
  stepNumber: number;
  title: string;
  instruction: string;
  tip?: string;
}

export interface TroubleshootingItem {
  issue: string;
  cause: string;
  solution: string;
}

export interface SourceCodeSnippet {
  language: string;
  filename: string;
  code: string;
  libraries: string[];
}

export interface ReferenceSource {
  title: string;
  url: string;
}

export interface ProjectComponentRef {
  name: string;
  type: string;
  count?: number;
  componentId?: string;
  specifications?: string;
  notes?: string;
}

export interface ComponentCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  exampleItems: string[];
  count: number;
  iconName: string;
}

export interface ComponentItem {
  id: string;
  name: string;
  slug: string;
  manufacturer: string;
  modelNumber: string;
  categoryId: string;
  categoryName: string;
  subcategory: string;
  shortDescription: string;
  description?: string;
  imageUrl: string;
  imageAlt: string;
  attribution: string;
  license: string;
  packageType: string;
  operatingVoltage: string;
  currentRating?: string;
  powerConsumption?: string;
  datasheetUrl?: string;
  specs: Record<string, string>;
  inStock?: boolean;
  pinout?: string[];
  pinDefinitions?: PinDefinition[];
  compatibleComponentIds?: string[];
  alternativeComponentIds?: string[];
  relatedProjectIds?: string[];
  verified?: boolean;
}

export interface EngineeringProject {
  id: string;
  title: string;
  slug: string;
  disciplineId: string;
  disciplineName: string;
  difficulty: DifficultyLevel;
  difficultyBadge?: string;
  subtitle?: string;
  shortDescription: string;
  description?: string;
  estimatedTime: string;
  estimatedCost?: string;
  imageUrl: string;
  imageAlt: string;
  componentsPreview: ProjectComponentRef[];
  requiredTools?: string[];
  tags: string[];
  featured?: boolean;
  verificationStatus?: "Physically Bench-Tested" | "Simulated & Verified" | "Community Submitted";
  circuitDescription?: string;
  schematicUrl?: string;
  assemblySteps?: AssemblyStep[];
  sourceCode?: SourceCodeSnippet;
  testingInstructions?: string[];
  troubleshooting?: TroubleshootingItem[];
  safetyNotes?: string[];
  sources?: ReferenceSource[];
}

export interface SimulationModule {
  id: string;
  title: string;
  description: string;
  status: "Under Development" | "Planned" | "Research Preview";
  features: string[];
  iconName: string;
  wireframeUrl?: string;
}

// ─── Phase 3: Matching Engine Types ───────────────────────────────────────────

export interface InventoryItem {
  componentId: string;
  quantity: number;
}

export type MatchStatus = "can-build" | "partial" | "incompatible";

export interface AlternativeComponent {
  componentId: string;
  componentName: string;
  voltageMatch: "compatible" | "incompatible" | "unknown";
  interfaceMatch: "compatible" | "incompatible" | "unknown";
  notes: string;
}

export interface ComponentMatchResult {
  componentId: string;
  componentName: string;
  required: number;
  available: number;
  status: "satisfied" | "insufficient" | "missing";
  alternatives: AlternativeComponent[];
}

export interface CompatibilityWarning {
  type: "voltage" | "current" | "interface" | "logic-level" | "protocol";
  componentIds: string[];
  description: string;
  severity: "error" | "warning" | "info";
}

export interface ProjectMatchResult {
  project: EngineeringProject;
  status: MatchStatus;
  satisfiedComponents: ComponentMatchResult[];
  missingComponents: ComponentMatchResult[];
  insufficientComponents: ComponentMatchResult[];
  compatibilityWarnings: CompatibilityWarning[];
  canBuildWith: string[]; // component names available
  missingNames: string[]; // component names missing
}

export interface IdeaSearchResult {
  project: EngineeringProject;
  relevanceScore: number;
  matchedKeywords: string[];
  matchReason: string;
}
