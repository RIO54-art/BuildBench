import { ALL_COMPONENTS, ALL_PROJECTS } from "@/data/catalogueData";
import {
  ComponentItem,
  EngineeringProject,
  InventoryItem,
  MatchStatus,
  ComponentMatchResult,
  AlternativeComponent,
  CompatibilityWarning,
  ProjectMatchResult,
  IdeaSearchResult,
} from "@/data/types";

/**
 * Finds a component by its ID from the canonical catalogue.
 */
export function getComponentDefinition(id: string): ComponentItem | undefined {
  return ALL_COMPONENTS.find((c) => c.id === id);
}

/**
 * Extracts the primary native logic voltage (5V, 3.3V, etc.) for a component.
 */
export function getPrimaryLogicVoltage(comp: ComponentItem): string {
  if (comp.id === "arduino-uno") return "5v";
  if (comp.id === "esp32") return "3.3v";
  if (comp.id === "raspberry-pi-4") return "3.3v";
  if (comp.id === "raspberry-pi-pico") return "3.3v";
  if (comp.id === "stm32-blue-pill") return "3.3v";
  if (comp.id === "hc-sr04") return "5v";
  if (comp.id === "lcd-1602") return "5v";
  if (comp.id === "relay-module") return "5v";

  const v = (comp.operatingVoltage || "").toLowerCase();
  if (v.startsWith("3.3v") || v.includes("3.3v dc")) return "3.3v";
  if (v.startsWith("5v") || v.includes("5.0v dc") || v.includes("5v dc")) return "5v";
  if (v.includes("3.3v") && !v.includes("5v")) return "3.3v";
  if (v.includes("5v") && !v.includes("3.3v")) return "5v";
  return "variable";
}

/**
 * Checks voltage and interface compatibility between a required component
 * and an alternative component.
 */
export function evaluateAlternativeCompatibility(
  originalId: string,
  alternativeId: string
): AlternativeComponent {
  const orig = getComponentDefinition(originalId);
  const alt = getComponentDefinition(alternativeId);

  if (!alt) {
    return {
      componentId: alternativeId,
      componentName: alternativeId,
      voltageMatch: "unknown",
      interfaceMatch: "unknown",
      notes: "Alternative component specifications not found in catalogue.",
    };
  }

  if (!orig) {
    return {
      componentId: alt.id,
      componentName: alt.name,
      voltageMatch: "unknown",
      interfaceMatch: "unknown",
      notes: "Original component specifications not found.",
    };
  }

  // Voltage comparison using primary logic levels
  let voltageMatch: "compatible" | "incompatible" | "unknown" = "unknown";
  const origVolt = getPrimaryLogicVoltage(orig);
  const altVolt = getPrimaryLogicVoltage(alt);

  if (origVolt === "variable" || altVolt === "variable") {
    voltageMatch = "compatible";
  } else if (origVolt === altVolt) {
    voltageMatch = "compatible";
  } else if (origVolt !== "unknown" && altVolt !== "unknown") {
    voltageMatch = "incompatible";
  } else {
    voltageMatch = "unknown";
  }

  // Interface comparison based on subcategory and specs
  let interfaceMatch: "compatible" | "incompatible" | "unknown" = "unknown";
  if (orig.categoryId === alt.categoryId) {
    if (
      (orig.specs["Serial Interfaces"] && alt.specs["Serial Interfaces"]) ||
      (orig.specs["Interface"] && alt.specs["Interface"])
    ) {
      const origInt = (orig.specs["Serial Interfaces"] || orig.specs["Interface"] || "").toLowerCase();
      const altInt = (alt.specs["Serial Interfaces"] || alt.specs["Interface"] || "").toLowerCase();
      if (
        (origInt.includes("i2c") && altInt.includes("i2c")) ||
        (origInt.includes("spi") && altInt.includes("spi")) ||
        (origInt.includes("uart") && altInt.includes("uart"))
      ) {
        interfaceMatch = "compatible";
      } else {
        interfaceMatch = "incompatible";
      }
    } else {
      interfaceMatch = "compatible";
    }
  } else {
    interfaceMatch = "incompatible";
  }

  const notes =
    voltageMatch === "incompatible"
      ? `Voltage mismatch: ${orig.name} operates at ${orig.operatingVoltage}, while ${alt.name} requires ${alt.operatingVoltage}. Level shifting or regulator adaptation required.`
      : interfaceMatch === "incompatible"
      ? `Protocol difference: verify pins and interface drivers between ${orig.name} and ${alt.name}.`
      : `Drop-in alternative: ${alt.name} (${alt.manufacturer} ${alt.modelNumber}) satisfies functional requirements.`;

  return {
    componentId: alt.id,
    componentName: alt.name,
    voltageMatch,
    interfaceMatch,
    notes,
  };
}

/**
 * Searches for viable alternatives for a missing component.
 */
export function findAlternatives(
  missingComponentId: string,
  inventory: InventoryItem[] = []
): AlternativeComponent[] {
  const orig = getComponentDefinition(missingComponentId);
  if (!orig || !orig.alternativeComponentIds || orig.alternativeComponentIds.length === 0) {
    return [];
  }

  return orig.alternativeComponentIds.map((altId) => {
    const evalResult = evaluateAlternativeCompatibility(missingComponentId, altId);
    const inInv = inventory.find((i) => i.componentId === altId && i.quantity > 0);
    if (inInv) {
      evalResult.notes += ` (Available in your workbench: ${inInv.quantity} units).`;
    }
    return evalResult;
  });
}

/**
 * Deterministic rule-based engineering compatibility checker.
 */
export function runCompatibilityChecks(
  inventory: InventoryItem[],
  project: EngineeringProject
): CompatibilityWarning[] {
  const warnings: CompatibilityWarning[] = [];
  const projectComponents = project.componentsPreview.map((ref) => {
    const id = ref.componentId || "";
    const comp = getComponentDefinition(id);
    return { ref, comp };
  });

  // Extract controllers, sensors, motors, drivers in project
  const mcu = projectComponents.find(
    (item) => item.comp?.categoryId === "microcontrollers"
  );
  const sensors = projectComponents.filter(
    (item) => item.comp?.categoryId === "sensors"
  );
  const motors = projectComponents.filter(
    (item) => item.comp?.categoryId === "motors"
  );
  const drivers = projectComponents.filter(
    (item) => item.comp?.categoryId === "motor-drivers"
  );
  const power = projectComponents.filter(
    (item) => item.comp?.categoryId === "power"
  );

  // 1. Controller logic level vs Sensor logic level
  if (mcu && mcu.comp) {
    const mcuVolt = mcu.comp.operatingVoltage.toLowerCase();
    const is3V3Mcu = mcuVolt.includes("3.3v") && !mcuVolt.includes("5v dc");

    sensors.forEach(({ comp: sensor }) => {
      if (!sensor) return;
      const sensorVolt = (sensor.operatingVoltage || "").toLowerCase();

      // HC-SR04 5V Echo pin warning on 3.3V MCU
      if (sensor.id === "hc-sr04" && is3V3Mcu) {
        warnings.push({
          type: "voltage",
          componentIds: [mcu.comp!.id, sensor.id],
          severity: "warning",
          description: `Logic Level Hazard: ${sensor.name} outputs a 5V TTL Echo pulse, which exceeds the 3.3V GPIO tolerance of the ${mcu.comp!.name}. A resistive voltage divider (1kΩ/2kΩ) or bi-directional level shifter is strictly required to prevent GPIO breakdown.`,
        });
      }

      // 5V Arduino powering 3.3V-only sensor without regulator
      if (
        mcu.comp!.id === "arduino-uno" &&
        sensorVolt.includes("3.3v") &&
        !sensorVolt.includes("5.0v") &&
        !sensorVolt.includes("breakout includes 3.3v regulator")
      ) {
        warnings.push({
          type: "voltage",
          componentIds: [mcu.comp!.id, sensor.id],
          severity: "warning",
          description: `Overvoltage Risk: ${sensor.name} is a 3.3V sensor. Ensure VCC is tapped strictly from the Uno's 3.3V header (50mA limit) and utilize I2C level shifting if the board lacks 5V-tolerant pull-ups.`,
        });
      }
    });

    // HC-05 Bluetooth module RX pin warning with 5V MCU
    const bluetooth = projectComponents.find((item) => item.comp?.id === "hc05-bluetooth");
    if (bluetooth && mcu.comp.id === "arduino-uno") {
      warnings.push({
        type: "logic-level",
        componentIds: [mcu.comp.id, "hc05-bluetooth"],
        severity: "warning",
        description: `UART RX Voltage Warning: HC-05 Bluetooth RX pin expects 3.3V logic. The Arduino Uno TX pin outputs 5V TTL. A 1kΩ / 2kΩ resistive divider must be placed between Arduino TX and HC-05 RX.`,
      });
    }

    // NRF24L01+ power rail warning
    const nrf = projectComponents.find((item) => item.comp?.id === "nrf24l01");
    if (nrf && mcu.comp.id === "arduino-uno") {
      warnings.push({
        type: "current",
        componentIds: [mcu.comp.id, "nrf24l01"],
        severity: "info",
        description: `Transient Current Note: NRF24L01+ draws high burst currents during RF transmission (~115mA peak). The Arduino Uno onboard 3.3V rail can sag, causing transmission aborts. Solder a 10µF to 100µF capacitor directly across NRF24L01 VCC and GND.`,
      });
    }
  }

  // 2. High Current Actuators vs Controller Power Rail
  if (motors.length > 0 && mcu && mcu.comp) {
    const hasExternalDriverOrBuck =
      drivers.length > 0 ||
      power.some((p) => p.comp?.id === "lm2596-buck" || p.comp?.id === "relay-module");

    const totalMotorUnits = motors.reduce((sum, m) => sum + (m.ref.count || 1), 0);
    if (totalMotorUnits >= 2 && !hasExternalDriverOrBuck) {
      warnings.push({
        type: "current",
        componentIds: [mcu.comp.id, ...motors.map((m) => m.comp?.id || m.ref.name)],
        severity: "error",
        description: `Inductive Inrush Hazard: ${totalMotorUnits} motors cannot be driven directly from microcontroller GPIO or 5V rail (limited to 500mA USB / 200mA total chip). Requires dedicated H-bridge driver, transistors, or buck converter with external power supply.`,
      });
    }
  }

  // 3. Stepper Driver to Stepper Motor Matching
  const nema17 = motors.find((m) => m.comp?.id === "nema17-stepper");
  const a4988 = drivers.find((d) => d.comp?.id === "a4988-driver");
  const l298n = drivers.find((d) => d.comp?.id === "l298n-driver");

  if (nema17 && l298n && !a4988) {
    warnings.push({
      type: "interface",
      componentIds: ["nema17-stepper", "l298n-driver"],
      severity: "warning",
      description: `Efficiency & Thermal Warning: L298N is an outdated bipolar Darlington driver that lacks chopper current limiting and drops ~2V internally. For NEMA 17 steppers, an A4988 or TMC2209 current-chopping driver is strongly recommended.`,
    });
  }

  // 4. Missing specifications check (Unknown status)
  projectComponents.forEach(({ ref, comp }) => {
    if (!comp) {
      warnings.push({
        type: "interface",
        componentIds: [ref.name],
        severity: "info",
        description: `Unknown Technical Specs: "${ref.name}" is listed in project BOM but lacks an authenticated datasheet in the catalogue. Verify physical pins and operating voltage before assembly.`,
      });
    } else if (!comp.operatingVoltage || comp.operatingVoltage === "Unknown") {
      warnings.push({
        type: "voltage",
        componentIds: [comp.id],
        severity: "info",
        description: `Unknown Voltage Rating: Operating voltage for ${comp.name} is unverified. Consult manufacturer specifications.`,
      });
    }
  });

  return warnings;
}

/**
 * Deterministically evaluates whether a single project can be built with
 * the provided user inventory.
 */
export function matchInventoryToProject(
  inventory: InventoryItem[],
  projectIdOrProject: string | EngineeringProject
): ProjectMatchResult | null {
  const project =
    typeof projectIdOrProject === "string"
      ? ALL_PROJECTS.find((p) => p.id === projectIdOrProject || p.slug === projectIdOrProject)
      : projectIdOrProject;

  if (!project) return null;

  const satisfiedComponents: ComponentMatchResult[] = [];
  const missingComponents: ComponentMatchResult[] = [];
  const insufficientComponents: ComponentMatchResult[] = [];
  const canBuildWith: string[] = [];
  const missingNames: string[] = [];

  // Map inventory for fast lookup
  const invMap = new Map<string, number>();
  inventory.forEach((item) => {
    invMap.set(item.componentId, (invMap.get(item.componentId) || 0) + item.quantity);
  });

  project.componentsPreview.forEach((bomItem) => {
    const compId = bomItem.componentId;
    const requiredQty = bomItem.count && bomItem.count > 0 ? bomItem.count : 1;
    const availableQty = compId ? invMap.get(compId) || 0 : 0;
    const compDef = compId ? getComponentDefinition(compId) : undefined;
    const name = compDef?.name || bomItem.name;

    const alternatives = compId ? findAlternatives(compId, inventory) : [];

    const matchItem: ComponentMatchResult = {
      componentId: compId || bomItem.name,
      componentName: name,
      required: requiredQty,
      available: availableQty,
      status: "missing",
      alternatives,
    };

    if (availableQty >= requiredQty) {
      matchItem.status = "satisfied";
      satisfiedComponents.push(matchItem);
      canBuildWith.push(`${name} (${availableQty}/${requiredQty})`);
    } else if (availableQty > 0 && availableQty < requiredQty) {
      matchItem.status = "insufficient";
      insufficientComponents.push(matchItem);
      missingNames.push(`${name} (need ${requiredQty - availableQty} more)`);
    } else {
      matchItem.status = "missing";
      missingComponents.push(matchItem);
      missingNames.push(`${name} (need ${requiredQty})`);
    }
  });

  const compatibilityWarnings = runCompatibilityChecks(inventory, project);

  // Status classification:
  // A. Can Build: zero missing, zero insufficient, no fatal error compatibility warnings
  // B. Missing Components: some missing or insufficient, but at least 1 component owned OR alternatives owned
  // C. Incompatible: critical severity errors OR zero components match
  const hasFatalError = compatibilityWarnings.some((w) => w.severity === "error");
  let status: MatchStatus = "partial";

  if (missingComponents.length === 0 && insufficientComponents.length === 0) {
    status = hasFatalError ? "incompatible" : "can-build";
  } else if (satisfiedComponents.length === 0 && insufficientComponents.length === 0) {
    status = "incompatible";
  } else {
    status = hasFatalError ? "incompatible" : "partial";
  }

  return {
    project,
    status,
    satisfiedComponents,
    missingComponents,
    insufficientComponents,
    compatibilityWarnings,
    canBuildWith,
    missingNames,
  };
}

/**
 * Matches the user inventory against all projects in the catalogue.
 * Results are deterministically categorized and sorted:
 * 1. Can Build (100% satisfied, sorted by required count desc)
 * 2. Partial (sorted by satisfied count / total required desc)
 * 3. Incompatible / No match
 */
export function matchInventoryToProjects(
  inventory: InventoryItem[]
): ProjectMatchResult[] {
  if (!inventory || inventory.length === 0) {
    return ALL_PROJECTS.map((project) => matchInventoryToProject([], project)!);
  }

  const results: ProjectMatchResult[] = [];
  for (const project of ALL_PROJECTS) {
    const match = matchInventoryToProject(inventory, project);
    if (match) results.push(match);
  }

  // Sort deterministically:
  results.sort((a, b) => {
    const statusOrder: Record<MatchStatus, number> = {
      "can-build": 1,
      partial: 2,
      incompatible: 3,
    };
    if (statusOrder[a.status] !== statusOrder[b.status]) {
      return statusOrder[a.status] - statusOrder[b.status];
    }

    // Secondary sort: ratio of satisfied components
    const aTotal = a.project.componentsPreview.length || 1;
    const bTotal = b.project.componentsPreview.length || 1;
    const aRatio = a.satisfiedComponents.length / aTotal;
    const bRatio = b.satisfiedComponents.length / bTotal;

    if (bRatio !== aRatio) {
      return bRatio - aRatio;
    }

    return a.project.title.localeCompare(b.project.title);
  });

  return results;
}

/**
 * Deterministic keyword search across projects without external AI dependencies.
 */
export function searchProjectsByIdea(query: string): IdeaSearchResult[] {
  if (!query || !query.trim()) {
    return ALL_PROJECTS.slice(0, 6).map((project) => ({
      project,
      relevanceScore: 10,
      matchedKeywords: ["catalogue sample"],
      matchReason: "Browse standard project blueprint from the catalogue.",
    }));
  }

  const stopWords = new Set([
    "a", "about", "above", "after", "again", "all", "am", "an", "and", "any", "are",
    "as", "at", "be", "because", "been", "before", "being", "below", "between",
    "both", "build", "but", "by", "can", "could", "create", "did", "do", "does",
    "doing", "down", "during", "each", "few", "for", "from", "further", "had",
    "has", "have", "having", "he", "her", "here", "hers", "herself", "him",
    "himself", "his", "how", "i", "if", "in", "into", "is", "it", "its",
    "itself", "just", "make", "me", "more", "most", "my", "myself", "no", "nor",
    "not", "of", "off", "on", "once", "only", "or", "other", "our", "ours",
    "ourselves", "out", "over", "own", "project", "same", "she", "should", "so",
    "some", "such", "system", "than", "that", "the", "their", "theirs", "them",
    "themselves", "then", "there", "these", "they", "this", "those", "through",
    "to", "too", "under", "until", "up", "very", "want", "was", "we", "were",
    "what", "when", "where", "which", "while", "who", "whom", "why", "will",
    "with", "would", "you", "your", "yours", "yourself", "yourselves"
  ]);

  const cleanTokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !stopWords.has(w));

  if (cleanTokens.length === 0) {
    return [];
  }

  const results: IdeaSearchResult[] = [];

  for (const project of ALL_PROJECTS) {
    let score = 0;
    const matchedTokens: string[] = [];

    const titleLower = project.title.toLowerCase();
    const shortDescLower = (project.shortDescription || "").toLowerCase();
    const descLower = (project.description || "").toLowerCase();
    const disciplineLower = project.disciplineName.toLowerCase();
    const tagsLower = project.tags.map((t) => t.toLowerCase()).join(" ");
    const bomNamesLower = project.componentsPreview.map((c) => c.name.toLowerCase()).join(" ");

    for (const token of cleanTokens) {
      let tokenHit = false;

      // Exact title match weight 5
      if (titleLower.includes(token)) {
        score += 5;
        tokenHit = true;
      }
      // Tag match weight 4
      if (tagsLower.includes(token)) {
        score += 4;
        tokenHit = true;
      }
      // Discipline match weight 3
      if (disciplineLower.includes(token)) {
        score += 3;
        tokenHit = true;
      }
      // BOM component match weight 3
      if (bomNamesLower.includes(token)) {
        score += 3;
        tokenHit = true;
      }
      // Short description match weight 2
      if (shortDescLower.includes(token)) {
        score += 2;
        tokenHit = true;
      }
      // Full description match weight 1
      if (descLower.includes(token)) {
        score += 1;
        tokenHit = true;
      }

      if (tokenHit) {
        matchedTokens.push(token);
      }
    }

    if (score > 0) {
      const uniqueMatched = Array.from(new Set(matchedTokens));
      results.push({
        project,
        relevanceScore: score,
        matchedKeywords: uniqueMatched,
        matchReason: `Matches engineering keywords: ${uniqueMatched.join(", ")} in ${project.disciplineName}`,
      });
    }
  }

  // Sort by relevance score descending
  results.sort((a, b) => b.relevanceScore - a.relevanceScore);

  return results.slice(0, 10);
}
