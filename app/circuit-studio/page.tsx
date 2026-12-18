"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ALL_PROJECTS } from "@/data/catalogueData";
import {
  CircuitComponent,
  CircuitWire,
  CircuitPin,
  CircuitValidationAlert,
  COMPONENT_TEMPLATES,
  validateCircuit,
  getProjectCircuitData,
} from "@/lib/circuitEngine";
import { getAdapted2DProject } from "@/lib/adapters/circuit2dAdapter";
import {
  Search,
  Plus,
  Trash2,
  Undo2,
  Redo2,
  Download,
  Upload,
  ZoomIn,
  ZoomOut,
  Maximize2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Zap,
  RotateCcw,
  Layers,
  Sparkles,
  ArrowLeft,
  Share2,
  FileCode,
  ShieldAlert,
  Save,
  FolderOpen,
} from "lucide-react";

interface CanvasHistoryState {
  components: CircuitComponent[];
  wires: CircuitWire[];
}

export default function CircuitStudioPage() {
  const [components, setComponents] = useState<CircuitComponent[]>([]);
  const [wires, setWires] = useState<CircuitWire[]>([]);
  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);

  // Wire creation state
  const [wiringStart, setWiringStart] = useState<{ compId: string; pinId: string } | null>(null);
  const [mouseCanvasPos, setMouseCanvasPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [wireColor, setWireColor] = useState<string>("#3b82f6"); // default blue

  // Canvas Viewport Pan & Zoom
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 80, y: 60 });
  const [zoom, setZoom] = useState<number>(1);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // History stack for Undo / Redo
  const [history, setHistory] = useState<CanvasHistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Search & Filter Component Palette
  const [paletteSearch, setPaletteSearch] = useState("");
  const [selectedPaletteCat, setSelectedPaletteCat] = useState("All");

  // Dragging Component state
  const [draggingCompId, setDraggingCompId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Alerts & UI Drawers
  const [showValidationDrawer, setShowValidationDrawer] = useState(false);
  const [projectName, setProjectName] = useState("Prototyping Schematic");
  const [notification, setNotification] = useState<string | null>(null);

  const canvasRef = useRef<SVGSVGElement>(null);

  // Show notification toast
  const notify = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  // Push to history
  const recordHistory = useCallback(
    (newComps: CircuitComponent[], newWires: CircuitWire[]) => {
      const state: CanvasHistoryState = {
        components: JSON.parse(JSON.stringify(newComps)),
        wires: JSON.parse(JSON.stringify(newWires)),
      };
      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push(state);
      // Keep up to 25 steps
      if (newHistory.length > 25) newHistory.shift();
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    },
    [history, historyIndex]
  );

  // Undo
  const handleUndo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setComponents(JSON.parse(JSON.stringify(prev.components)));
      setWires(JSON.parse(JSON.stringify(prev.wires)));
      setHistoryIndex(historyIndex - 1);
      notify("Undo action");
    }
  };

  // Redo
  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setComponents(JSON.parse(JSON.stringify(next.components)));
      setWires(JSON.parse(JSON.stringify(next.wires)));
      setHistoryIndex(historyIndex + 1);
      notify("Redo action");
    }
  };

  // Load starter kit or project from URL query param
  useEffect(() => {
    if (typeof window === "undefined") return;

    let lastLoadedProject: string | null = null;

    const checkAndLoadProject = () => {
      const params = new URLSearchParams(window.location.search);
      const projectParam = params.get("project") || "";
      if (projectParam === lastLoadedProject) return;
      lastLoadedProject = projectParam;

      if (projectParam) {
        // 1. Check if user has saved edits for this specific project
        const projectStorageKey = `bb_circuit_studio_${projectParam}`;
        const savedProject = localStorage.getItem(projectStorageKey);
        if (savedProject) {
          try {
            const parsed = JSON.parse(savedProject);
            if (parsed.components && parsed.components.length > 0) {
              setComponents(parsed.components);
              setWires(parsed.wires || []);
              setProjectName(parsed.name || projectParam);
              if (parsed.pan) setPan(parsed.pan);
              if (parsed.zoom) setZoom(parsed.zoom);
              recordHistory(parsed.components, parsed.wires || []);
              return;
            }
          } catch {}
        }

        // 2. Load canonical project using getAdapted2DProject
        const canonicalCircuit = getAdapted2DProject(projectParam);
        if (canonicalCircuit) {
          setComponents(canonicalCircuit.components);
          setWires(canonicalCircuit.wires);
          setProjectName(canonicalCircuit.name);
          recordHistory(canonicalCircuit.components, canonicalCircuit.wires);
          return;
        }

        // 3. Fallback to legacy project netlist if no canonical definition exists
        const projectCircuit = getProjectCircuitData(projectParam);
        if (projectCircuit) {
          setComponents(projectCircuit.components);
          setWires(projectCircuit.wires);
          setProjectName(projectCircuit.name);
          recordHistory(projectCircuit.components, projectCircuit.wires);
          return;
        }
        // 4. If projectParam was invalid/not found, fall through safely to default starter kit
      } else {
        // Direct visit without ?project=: check for generic saved workspace
        const saved = localStorage.getItem("bb_saved_circuit_studio");
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            // Ensure a named-project payload cannot be restored as the default starter workspace
            const isNamedProject =
              Boolean(parsed.id) &&
              (Boolean(getAdapted2DProject(parsed.id)) ||
                Boolean(getProjectCircuitData(parsed.id)) ||
                ALL_PROJECTS.some((p) => p.id === parsed.id));

            if (!isNamedProject && parsed.components && parsed.components.length > 0) {
              setComponents(parsed.components);
              setWires(parsed.wires || []);
              setProjectName(parsed.name || "Loaded Circuit");
              if (parsed.pan) setPan(parsed.pan);
              if (parsed.zoom) setZoom(parsed.zoom);
              recordHistory(parsed.components, parsed.wires || []);
              return;
            }
          } catch {}
        }
      }

      // Default: Starter Arduino Uno + LED + Resistor
      const uno = COMPONENT_TEMPLATES.find((t) => t.catalogueId === "arduino-uno");
      const led = COMPONENT_TEMPLATES.find((t) => t.designator === "LED1");
      const res = COMPONENT_TEMPLATES.find((t) => t.designator === "R1");

      if (uno && led && res) {
        const initialComps: CircuitComponent[] = [
          {
            ...uno,
            instanceId: "comp-uno-1",
            x: 100,
            y: 120,
          },
          {
            ...res,
            instanceId: "comp-res-1",
            x: 420,
            y: 150,
          },
          {
            ...led,
            instanceId: "comp-led-1",
            x: 620,
            y: 150,
          },
        ];

        const initialWires: CircuitWire[] = [
          {
            id: "wire-1",
            fromComponentId: "comp-uno-1",
            fromPinId: "d9_pwm",
            toComponentId: "comp-res-1",
            toPinId: "p1",
            color: "#3b82f6",
          },
          {
            id: "wire-2",
            fromComponentId: "comp-res-1",
            fromPinId: "p2",
            toComponentId: "comp-led-1",
            toPinId: "anode",
            color: "#ef4444",
          },
          {
            id: "wire-3",
            fromComponentId: "comp-led-1",
            fromPinId: "cathode",
            toComponentId: "comp-uno-1",
            toPinId: "gnd1",
            color: "#000000",
          },
        ];

        setComponents(initialComps);
        setWires(initialWires);
        recordHistory(initialComps, initialWires);
      }
    };

    checkAndLoadProject();
    const interval = setInterval(checkAndLoadProject, 250);
    return () => clearInterval(interval);
    // Run only once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Validation rules engine
  const validationAlerts = useMemo(() => {
    return validateCircuit(components, wires);
  }, [components, wires]);

  const errorCount = validationAlerts.filter((a) => a.severity === "error").length;
  const warningCount = validationAlerts.filter((a) => a.severity === "warning").length;

  // Add component template to canvas
  const handleAddComponent = (template: typeof COMPONENT_TEMPLATES[0]) => {
    const nextDesignatorNumber = components.filter((c) => c.name === template.name).length + 1;
    const instanceId = `comp-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    // Center in visible viewport (inverse pan/zoom)
    const placeX = Math.round((-pan.x + 350) / 20) * 20;
    const placeY = Math.round((-pan.y + 200) / 20) * 20;

    const newComp: CircuitComponent = {
      ...template,
      instanceId,
      designator: `${template.designator.replace(/[0-9]/g, "")}${nextDesignatorNumber}`,
      x: Math.max(20, placeX),
      y: Math.max(20, placeY),
    };

    const nextComps = [...components, newComp];
    setComponents(nextComps);
    setSelectedCompId(instanceId);
    recordHistory(nextComps, wires);
    notify(`Placed ${newComp.name} (${newComp.designator})`);
  };

  // Remove selected component
  const handleDeleteSelected = () => {
    if (selectedCompId) {
      const nextComps = components.filter((c) => c.instanceId !== selectedCompId);
      const nextWires = wires.filter(
        (w) => w.fromComponentId !== selectedCompId && w.toComponentId !== selectedCompId
      );
      setComponents(nextComps);
      setWires(nextWires);
      setSelectedCompId(null);
      recordHistory(nextComps, nextWires);
      notify("Component removed");
    } else if (selectedWireId) {
      const nextWires = wires.filter((w) => w.id !== selectedWireId);
      setWires(nextWires);
      setSelectedWireId(null);
      recordHistory(components, nextWires);
      notify("Wire disconnected");
    }
  };

  // Clear workspace
  const handleClearWorkspace = () => {
    if (window.confirm("Clear all components and wiring from Circuit Studio canvas?")) {
      setComponents([]);
      setWires([]);
      setSelectedCompId(null);
      setSelectedWireId(null);
      setWiringStart(null);
      recordHistory([], []);
      notify("Workspace cleared");
    }
  };

  // Save Project
  const handleSaveProject = () => {
    const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const projectParam = params?.get("project");
    const projectData = {
      id: projectParam || `circuit-${Date.now()}`,
      name: projectName,
      updatedAt: new Date().toISOString(),
      components,
      wires,
      pan,
      zoom,
    };
    if (projectParam) {
      localStorage.setItem(`bb_circuit_studio_${projectParam}`, JSON.stringify(projectData));
    } else {
      localStorage.setItem("bb_saved_circuit_studio", JSON.stringify(projectData));
    }
    notify("Circuit state saved to browser storage");
  };

  // Export as JSON
  const handleExportJSON = () => {
    const data = {
      name: projectName,
      timestamp: new Date().toISOString(),
      components,
      wires,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectName.toLowerCase().replace(/\s+/g, "_")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported circuit JSON");
  };

  // Import JSON
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed.components) && Array.isArray(parsed.wires)) {
          setComponents(parsed.components);
          setWires(parsed.wires);
          if (parsed.name) setProjectName(parsed.name);
          recordHistory(parsed.components, parsed.wires);
          notify("Imported circuit successfully");
        }
      } catch {
        alert("Invalid circuit JSON format.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  // Export as SVG
  const handleExportSVG = () => {
    if (!canvasRef.current) return;
    const svgData = new XMLSerializer().serializeToString(canvasRef.current);
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectName.toLowerCase().replace(/\s+/g, "_")}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported SVG schematic");
  };

  // Pin click handler for wiring
  const handlePinClick = (e: React.MouseEvent, compId: string, pinId: string) => {
    e.stopPropagation();

    if (!wiringStart) {
      // Start wire
      setWiringStart({ compId, pinId });
      setSelectedCompId(null);
      setSelectedWireId(null);
    } else {
      // Finish wire
      if (wiringStart.compId === compId && wiringStart.pinId === pinId) {
        // Clicked same pin — cancel
        setWiringStart(null);
        return;
      }

      // Check if wire already exists
      const exists = wires.some(
        (w) =>
          (w.fromComponentId === wiringStart.compId &&
            w.fromPinId === wiringStart.pinId &&
            w.toComponentId === compId &&
            w.toPinId === pinId) ||
          (w.fromComponentId === compId &&
            w.fromPinId === pinId &&
            w.toComponentId === wiringStart.compId &&
            w.toPinId === wiringStart.pinId)
      );

      if (!exists) {
        // Auto-assign color based on pin type
        const startComp = components.find((c) => c.instanceId === wiringStart.compId);
        const startPin = startComp?.pins.find((p) => p.id === wiringStart.pinId);
        let assignedColor = wireColor;
        if (startPin?.type === "power") assignedColor = "#ef4444"; // red
        else if (startPin?.type === "ground") assignedColor = "#000000"; // black

        const newWire: CircuitWire = {
          id: `wire-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          fromComponentId: wiringStart.compId,
          fromPinId: wiringStart.pinId,
          toComponentId: compId,
          toPinId: pinId,
          color: assignedColor,
        };

        const nextWires = [...wires, newWire];
        setWires(nextWires);
        recordHistory(components, nextWires);
        notify("Wire connected");
      }

      setWiringStart(null);
    }
  };

  // Mouse move over canvas
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const rawX = e.clientX - rect.left;
    const rawY = e.clientY - rect.top;
    const canvasX = (rawX - pan.x) / zoom;
    const canvasY = (rawY - pan.y) / zoom;

    setMouseCanvasPos({ x: canvasX, y: canvasY });

    // Handle Component Dragging (with 20px grid snapping)
    if (draggingCompId) {
      const snapX = Math.round((canvasX - dragOffset.x) / 20) * 20;
      const snapY = Math.round((canvasY - dragOffset.y) / 20) * 20;

      setComponents((prev) =>
        prev.map((c) => (c.instanceId === draggingCompId ? { ...c, x: snapX, y: snapY } : c))
      );
    }

    // Handle Canvas Pan Dragging
    if (isPanning) {
      setPan({
        x: panStart.x + (e.clientX - rect.left),
        y: panStart.y + (e.clientY - rect.top),
      });
    }
  };

  // Canvas Mouse Down
  const handleCanvasMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    // If clicked middle button or spacebar held, start panning
    if (e.button === 1 || e.shiftKey) {
      setIsPanning(true);
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        setPanStart({ x: pan.x - (e.clientX - rect.left), y: pan.y - (e.clientY - rect.top) });
      }
      return;
    }

    // Deselect if clicked empty canvas
    setSelectedCompId(null);
    setSelectedWireId(null);
    if (wiringStart) {
      setWiringStart(null);
    }
  };

  const handleCanvasMouseUp = () => {
    if (draggingCompId) {
      setDraggingCompId(null);
      recordHistory(components, wires);
    }
    if (isPanning) {
      setIsPanning(false);
    }
  };

  // Calculate coordinates of pin on canvas
  const getPinCanvasPos = (compId: string, pinId: string): { x: number; y: number } | null => {
    const comp = components.find((c) => c.instanceId === compId);
    if (!comp) return null;
    const pin = comp.pins.find((p) => p.id === pinId);
    if (!pin) return null;
    return {
      x: comp.x + pin.x,
      y: comp.y + pin.y,
    };
  };

  // Filter component palette
  const categories = useMemo(() => {
    const cats = new Set(COMPONENT_TEMPLATES.map((t) => t.category));
    return ["All", ...Array.from(cats)];
  }, []);

  const filteredPalette = useMemo(() => {
    return COMPONENT_TEMPLATES.filter((t) => {
      const matchCat = selectedPaletteCat === "All" || t.category === selectedPaletteCat;
      const q = paletteSearch.toLowerCase();
      const matchSearch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.valueOrModel.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [paletteSearch, selectedPaletteCat]);

  return (
    <div className="min-h-screen bg-[#f8faf7] text-black flex flex-col font-sans select-none">
      <Navbar />

      <main className="flex-1 flex flex-col pt-16 h-[calc(100vh-64px)] overflow-hidden">
        {/* Studio Top Control Ribbon */}
        <header className="bg-white border-b-2 border-black px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-sm z-30 flex-shrink-0">
          {/* Left: Project title & Status */}
          <div className="flex items-center space-x-3">
            <Link
              href="/simulation-lab"
              className="p-1.5 rounded-lg border border-black hover:bg-zinc-100 text-black font-bold flex items-center"
              title="Return to Simulation Lab"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>

            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-mono font-bold uppercase text-[#84cc16]">
                  CIRCUIT STUDIO
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-black text-[#ccff00] font-bold">
                  SCHEMATIC v1.0
                </span>
              </div>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="text-sm font-black text-black bg-transparent border-b border-dashed border-zinc-400 focus:border-black focus:outline-none"
              />
            </div>
          </div>

          {/* Center: Editing Tools */}
          <div className="flex items-center space-x-1.5 bg-[#f8faf7] p-1 rounded-xl border border-black/20">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              className="p-1.5 rounded-lg hover:bg-white text-black disabled:opacity-30 disabled:hover:bg-transparent font-bold text-xs flex items-center space-x-1"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              className="p-1.5 rounded-lg hover:bg-white text-black disabled:opacity-30 disabled:hover:bg-transparent font-bold text-xs flex items-center space-x-1"
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="w-4 h-4" />
            </button>

            <div className="w-[1px] h-4 bg-zinc-300 mx-1" />

            {/* Wire Color Chooser */}
            <div className="flex items-center space-x-1 px-1">
              {[
                { color: "#3b82f6", name: "Signal Blue" },
                { color: "#ef4444", name: "Power +5V (Red)" },
                { color: "#000000", name: "Ground GND (Black)" },
                { color: "#10b981", name: "Digital Green" },
                { color: "#eab308", name: "Clock Yellow" },
              ].map((c) => (
                <button
                  key={c.color}
                  type="button"
                  onClick={() => setWireColor(c.color)}
                  style={{ backgroundColor: c.color }}
                  className={`w-4 h-4 rounded-full border ${
                    wireColor === c.color ? "border-black ring-2 ring-[#ccff00] scale-110" : "border-zinc-400"
                  }`}
                  title={c.name}
                />
              ))}
            </div>

            <div className="w-[1px] h-4 bg-zinc-300 mx-1" />

            {/* Delete element */}
            <button
              type="button"
              onClick={handleDeleteSelected}
              disabled={!selectedCompId && !selectedWireId}
              className="px-2.5 py-1 rounded-lg bg-white hover:bg-red-50 text-red-700 border border-red-200 disabled:opacity-30 font-mono text-xs flex items-center space-x-1"
              title="Delete Selected Component or Wire"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>

            {/* Clear all */}
            <button
              type="button"
              onClick={handleClearWorkspace}
              className="px-2.5 py-1 rounded-lg hover:bg-zinc-200 text-zinc-700 font-mono text-xs"
              title="Clear entire canvas"
            >
              Clear
            </button>
          </div>

          {/* Right: Zoom, Validation & Actions */}
          <div className="flex items-center space-x-2">
            {/* Zoom Controls */}
            <div className="flex items-center space-x-1 bg-zinc-100 border border-black/15 rounded-xl p-0.5 text-xs font-mono">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.1) * 10) / 10))}
                className="p-1 hover:bg-white rounded"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="w-10 text-center font-bold">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.0, Math.round((z + 0.1) * 10) / 10))}
                className="p-1 hover:bg-white rounded"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 80, y: 60 });
                }}
                className="p-1 hover:bg-white rounded"
                title="Reset Viewport"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Circuit Validation Badge */}
            <button
              type="button"
              onClick={() => setShowValidationDrawer(!showValidationDrawer)}
              className={`px-3 py-1.5 rounded-xl border border-black font-mono font-bold text-xs flex items-center space-x-1.5 transition-all shadow-[1.5px_1.5px_0px_0px_#000] ${
                errorCount > 0
                  ? "bg-red-500 text-white animate-pulse"
                  : warningCount > 0
                  ? "bg-amber-300 text-black"
                  : "bg-[#ccff00] text-black"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>
                {errorCount > 0
                  ? `${errorCount} Errors`
                  : warningCount > 0
                  ? `${warningCount} Warnings`
                  : "Circuit Valid"}
              </span>
            </button>

            {/* Export & Save Dropdown / Buttons */}
            <button
              type="button"
              onClick={handleSaveProject}
              className="p-2 rounded-xl border border-black bg-white hover:bg-zinc-100 text-black"
              title="Save Circuit to Storage"
            >
              <Save className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleExportSVG}
              className="px-3 py-1.5 rounded-xl bg-black text-[#ccff00] hover:bg-zinc-800 font-mono font-bold text-xs flex items-center space-x-1 cursor-pointer"
              title="Export Vector SVG Schematic"
            >
              <Download className="w-3.5 h-3.5" />
              <span>SVG</span>
            </button>

            <button
              type="button"
              onClick={handleExportJSON}
              className="p-2 rounded-xl border border-black bg-white hover:bg-zinc-100 text-black text-xs font-mono font-bold"
              title="Export Circuit JSON"
            >
              JSON
            </button>

            <label className="p-2 rounded-xl border border-black bg-white hover:bg-zinc-100 text-black cursor-pointer">
              <Upload className="w-4 h-4" />
              <input
                type="file"
                accept=".json"
                onChange={handleImportJSON}
                className="hidden"
              />
            </label>
          </div>
        </header>

        {/* Studio Workspace Main: Left Sidebar + Canvas */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* Left Component Drawer / Palette */}
          <aside className="w-72 bg-white border-r-2 border-black flex flex-col z-20 flex-shrink-0 shadow-sm">
            <div className="p-3 border-b border-black/15 space-y-2 bg-[#f8faf7]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-black text-black uppercase tracking-tight flex items-center space-x-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Component Library</span>
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-200 text-zinc-700 font-bold">
                  {filteredPalette.length}
                </span>
              </div>

              {/* Search input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={paletteSearch}
                  onChange={(e) => setPaletteSearch(e.target.value)}
                  placeholder="Search parts, ICs..."
                  className="w-full pl-8 pr-2 py-1.5 bg-white border border-black rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-[#ccff00]"
                />
              </div>

              {/* Categories horizontal scroll */}
              <div className="flex space-x-1 overflow-x-auto pb-1 scrollbar-none">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedPaletteCat(cat)}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold whitespace-nowrap border ${
                      selectedPaletteCat === cat
                        ? "bg-black text-[#ccff00] border-black"
                        : "bg-white text-zinc-700 border-zinc-200 hover:border-black"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Component Cards List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {filteredPalette.map((template) => (
                <button
                  key={template.name}
                  type="button"
                  onClick={() => handleAddComponent(template)}
                  className="w-full text-left p-2.5 rounded-xl border border-black bg-[#fbfbf9] hover:bg-[#ccff00]/20 hover:border-black hover:shadow-brutal-sm cursor-pointer transition-all flex items-center justify-between group"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center space-x-1.5">
                      <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-zinc-100 text-zinc-600 font-bold uppercase">
                        {template.category}
                      </span>
                      {template.operatingVoltage && (
                        <span className="text-[9px] font-mono text-zinc-500 font-bold">
                          {template.operatingVoltage.split(" ")[0]}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-black group-hover:text-black truncate mt-0.5">
                      {template.name}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500 truncate">
                      {template.valueOrModel} • {template.pins.length} Pins
                    </div>
                  </div>

                  <div className="w-6 h-6 rounded-lg border border-black bg-white group-hover:bg-[#ccff00] flex items-center justify-center flex-shrink-0 transition-colors">
                    <Plus className="w-3.5 h-3.5 text-black" />
                  </div>
                </button>
              ))}
            </div>

            {/* Quick Wiring Instructions Tip */}
            <div className="p-3 border-t border-black/15 bg-zinc-900 text-white text-[11px] font-mono space-y-1">
              <div className="text-[#ccff00] font-bold flex items-center space-x-1">
                <Sparkles className="w-3 h-3" />
                <span>WIRING GUIDE</span>
              </div>
              <p className="text-zinc-400 text-[10px] leading-tight">
                Click pin A, then click pin B to connect with wire. Click wire to select & delete. Hold Shift to drag canvas pan.
              </p>
            </div>
          </aside>

          {/* Interactive SVG Canvas */}
          <div className="flex-1 relative bg-[#f4f6f0] overflow-hidden">
            <svg
              ref={canvasRef}
              className="w-full h-full cursor-crosshair"
              onMouseMove={handleMouseMove}
              onMouseDown={handleCanvasMouseDown}
              onMouseUp={handleCanvasMouseUp}
            >
              <defs>
                {/* 20px Grid Pattern */}
                <pattern
                  id="circuit-grid"
                  width={20 * zoom}
                  height={20 * zoom}
                  patternUnits="userSpaceOnUse"
                  patternTransform={`translate(${pan.x}, ${pan.y})`}
                >
                  <circle cx="1" cy="1" r={1 * zoom} fill="#cbd5e1" />
                </pattern>
                {/* 100px Major Grid */}
                <pattern
                  id="circuit-major-grid"
                  width={100 * zoom}
                  height={100 * zoom}
                  patternUnits="userSpaceOnUse"
                  patternTransform={`translate(${pan.x}, ${pan.y})`}
                >
                  <path
                    d={`M ${100 * zoom} 0 L 0 0 0 ${100 * zoom}`}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="0.75"
                    strokeOpacity="0.4"
                  />
                </pattern>
              </defs>

              {/* Background Grids */}
              <rect width="100%" height="100%" fill="url(#circuit-grid)" />
              <rect width="100%" height="100%" fill="url(#circuit-major-grid)" />

              {/* Zoomed & Panned Canvas Layer */}
              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* Wires Layer */}
                {wires.map((wire) => {
                  const p1 = getPinCanvasPos(wire.fromComponentId, wire.fromPinId);
                  const p2 = getPinCanvasPos(wire.toComponentId, wire.toPinId);
                  if (!p1 || !p2) return null;

                  const isSelected = selectedWireId === wire.id;
                  const dx = p2.x - p1.x;
                  const dy = p2.y - p1.y;

                  // Intelligent Wire Routing:
                  // 1. Forward wires (p1 to the left of p2 with clearance): gentle S-curve
                  // 2. Reverse / return wires (dx <= 40, e.g. LED ground return back to Arduino):
                  //    graceful downward loop arching cleanly below intermediate components!
                  let pathD = "";
                  if (dx > 40) {
                    const handleDist = Math.min(130, Math.max(35, dx * 0.45));
                    pathD = `M ${p1.x} ${p1.y} C ${p1.x + handleDist} ${p1.y}, ${p2.x - handleDist} ${p2.y}, ${p2.x} ${p2.y}`;
                  } else {
                    const loopDepth = Math.max(75, Math.abs(dy) * 0.35 + 60);
                    const bottomY = Math.max(p1.y, p2.y) + loopDepth;
                    const cx1 = p1.x + (dx < 0 ? -15 : 20);
                    const cx2 = p2.x + (dx < 0 ? 15 : -20);
                    pathD = `M ${p1.x} ${p1.y} C ${cx1} ${bottomY}, ${cx2} ${bottomY}, ${p2.x} ${p2.y}`;
                  }

                  // Electrical type styling: Power (red/bold), Ground (black/bold), Signal (colored)
                  const isPower = wire.color === "#ef4444" || wire.fromPinId === "5v" || wire.fromPinId === "3v3" || wire.fromPinId === "vin" || wire.fromPinId === "vcc";
                  const isGround = wire.color === "#000000" || wire.fromPinId.includes("gnd") || wire.toPinId.includes("gnd");
                  const wireStroke = isPower ? "#ef4444" : isGround ? "#0f172a" : wire.color;
                  const wireWidth = isSelected ? 4 : isPower || isGround ? 3.0 : 2.4;

                  return (
                    <g
                      key={wire.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedWireId(wire.id);
                        setSelectedCompId(null);
                      }}
                      className="cursor-pointer group"
                    >
                      {/* Fat transparent hit-box for easy clicking */}
                      <path d={pathD} fill="none" stroke="transparent" strokeWidth="16" />

                      {/* Drop-shadow for depth */}
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#000000"
                        strokeWidth={wireWidth + 1.5}
                        strokeOpacity="0.12"
                        strokeLinecap="round"
                        transform="translate(1.5, 2)"
                      />

                      {/* Selection Neon Halo */}
                      {isSelected && (
                        <path
                          d={pathD}
                          fill="none"
                          stroke="#ccff00"
                          strokeWidth={wireWidth + 5}
                          strokeLinecap="round"
                          strokeOpacity="0.8"
                        />
                      )}

                      {/* Core Wire Line */}
                      <path
                        d={pathD}
                        fill="none"
                        stroke={wireStroke}
                        strokeWidth={wireWidth}
                        strokeLinecap="round"
                        className="transition-all group-hover:brightness-110"
                      />

                      {/* Terminal Connection Eyelets at Endpoints */}
                      <circle cx={p1.x} cy={p1.y} r="5.5" fill="#ffffff" stroke="#334155" strokeWidth="1.5" />
                      <circle cx={p1.x} cy={p1.y} r="3.2" fill={wireStroke} />
                      <circle cx={p1.x - 1} cy={p1.y - 1} r="1" fill="#ffffff" opacity="0.8" />

                      <circle cx={p2.x} cy={p2.y} r="5.5" fill="#ffffff" stroke="#334155" strokeWidth="1.5" />
                      <circle cx={p2.x} cy={p2.y} r="3.2" fill={wireStroke} />
                      <circle cx={p2.x - 1} cy={p2.y - 1} r="1" fill="#ffffff" opacity="0.8" />
                    </g>
                  );
                })}

                {/* In-Progress Wire Rubberband */}
                {wiringStart && (
                  (() => {
                    const p1 = getPinCanvasPos(wiringStart.compId, wiringStart.pinId);
                    if (!p1) return null;
                    const p2 = mouseCanvasPos;
                    const dx = p2.x - p1.x;
                    const dy = p2.y - p1.y;

                    let pathD = "";
                    if (dx > 40) {
                      const handleDist = Math.min(130, Math.max(35, dx * 0.45));
                      pathD = `M ${p1.x} ${p1.y} C ${p1.x + handleDist} ${p1.y}, ${p2.x - handleDist} ${p2.y}, ${p2.x} ${p2.y}`;
                    } else {
                      const loopDepth = Math.max(75, Math.abs(dy) * 0.35 + 60);
                      const bottomY = Math.max(p1.y, p2.y) + loopDepth;
                      pathD = `M ${p1.x} ${p1.y} C ${p1.x - 10} ${bottomY}, ${p2.x + 10} ${bottomY}, ${p2.x} ${p2.y}`;
                    }

                    return (
                      <g>
                        <path
                          d={pathD}
                          fill="none"
                          stroke={wireColor}
                          strokeWidth="2.5"
                          strokeDasharray="5 5"
                          strokeLinecap="round"
                        />
                        <circle cx={p1.x} cy={p1.y} r="5.5" fill="#ffffff" stroke="#334155" strokeWidth="1.5" />
                        <circle cx={p1.x} cy={p1.y} r="3.2" fill={wireColor} />
                        <circle cx={p2.x} cy={p2.y} r="5.5" fill="#ffffff" stroke="#334155" strokeWidth="1.5" />
                        <circle cx={p2.x} cy={p2.y} r="3.5" fill={wireColor} />
                      </g>
                    );
                  })()
                )}

                {/* Components Layer */}
                {components.map((comp) => {
                  const isSelected = selectedCompId === comp.instanceId;
                  const isArduino = comp.catalogueId === "arduino-uno" || comp.name.includes("Arduino");
                  const isResistor = comp.category === "Resistors" || comp.name.toLowerCase().includes("resistor");
                  const isLED = comp.category === "LEDs" || comp.name.toLowerCase().includes("led");
                  const isCapacitor = comp.category === "Capacitors" || comp.designator.startsWith("C");
                  const isSensor = comp.catalogueId === "hc-sr04" || comp.name.toLowerCase().includes("ultrasonic");
                  const isServo = comp.catalogueId === "sg90" || comp.name.toLowerCase().includes("servo");

                  return (
                    <g
                      key={comp.instanceId}
                      transform={`translate(${comp.x}, ${comp.y})`}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        setSelectedCompId(comp.instanceId);
                        setSelectedWireId(null);
                        setDraggingCompId(comp.instanceId);
                        setDragOffset({
                          x: mouseCanvasPos.x - comp.x,
                          y: mouseCanvasPos.y - comp.y,
                        });
                      }}
                      className="cursor-move select-none"
                    >
                      {/* Selection Glow / Shadow */}
                      {isSelected && (
                        <rect
                          x="-4"
                          y="-4"
                          width={comp.width + 8}
                          height={comp.height + 8}
                          rx="14"
                          fill="none"
                          stroke="#ccff00"
                          strokeWidth="3.5"
                          className="animate-pulse"
                        />
                      )}

                      {/* --- CUSTOM COMPONENT RENDERING --- */}

                      {/* 1. Realistic Arduino Uno R3 */}
                      {isArduino ? (
                        <g>
                          {/* Board Drop Shadow */}
                          <rect
                            x="3"
                            y="4"
                            width={comp.width}
                            height={comp.height}
                            rx="10"
                            fill="#000000"
                            opacity="0.3"
                          />
                          {/* Teal PCB Base */}
                          <rect
                            width={comp.width}
                            height={comp.height}
                            rx="10"
                            fill="#008184"
                            stroke="#004d40"
                            strokeWidth="2"
                          />

                          {/* Corner Mounting Holes with Copper Annular Rings */}
                          {[
                            [14, 14],
                            [comp.width - 14, 14],
                            [14, comp.height - 14],
                            [comp.width - 14, comp.height - 14],
                          ].map(([hx, hy], idx) => (
                            <g key={idx}>
                              <circle cx={hx} cy={hy} r="6.5" fill="#b45309" stroke="#78350f" strokeWidth="0.75" />
                              <circle cx={hx} cy={hy} r="3.5" fill="#0f172a" />
                            </g>
                          ))}

                          {/* USB Type-B Port (Metal Casing) */}
                          <rect x="6" y="8" width="40" height="32" rx="3" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
                          <rect x="10" y="14" width="32" height="20" rx="2" fill="#334155" />
                          <rect x="18" y="20" width="16" height="8" rx="1" fill="#cbd5e1" />

                          {/* DC Barrel Jack */}
                          <rect x="6" y="112" width="44" height="38" rx="3" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
                          <circle cx="28" cy="131" r="5" fill="#94a3b8" />

                          {/* Reset Button */}
                          <rect x="56" y="12" width="16" height="16" rx="2" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
                          <circle cx="64" cy="20" r="4.5" fill="#dc2626" />

                          {/* 16 MHz Crystal Oscillator */}
                          <rect x="56" y="48" width="12" height="26" rx="5" fill="#94a3b8" stroke="#475569" strokeWidth="1" />
                          <text x="62" y="64" textAnchor="middle" fontFamily="monospace" fontSize="6.5" fontWeight="bold" fill="#1e293b" transform="rotate(90 62 64)">16.0</text>

                          {/* ATmega328P DIP-28 IC */}
                          <g transform="translate(80, 56)">
                            <rect width="84" height="42" rx="3" fill="#18181b" stroke="#09090b" strokeWidth="1.5" />
                            {/* Orientation Notch */}
                            <path d="M 0 16 A 5 5 0 0 1 0 26" fill="#09090b" stroke="#27272a" strokeWidth="1" />
                            <circle cx="9" cy="11" r="1.5" fill="#71717a" />
                            <text x="44" y="24" textAnchor="middle" fontFamily="monospace" fontSize="8" fontWeight="bold" fill="#a1a1aa">
                              ATmega328P
                            </text>
                            {/* IC Silver Pins along top and bottom */}
                            {[8, 19, 30, 41, 52, 63, 74].map((px) => (
                              <g key={px}>
                                <rect x={px} y="-4" width="3" height="4" fill="#cbd5e1" />
                                <rect x={px} y="42" width="3" height="4" fill="#cbd5e1" />
                              </g>
                            ))}
                          </g>

                          {/* SMT Status LEDs */}
                          <rect x="100" y="24" width="4" height="6" rx="1" fill="#22c55e" />
                          <text x="106" y="29" fontFamily="monospace" fontSize="6" fontWeight="bold" fill="#ffffff">ON</text>
                          <rect x="120" y="24" width="4" height="6" rx="1" fill="#eab308" />
                          <text x="126" y="29" fontFamily="monospace" fontSize="6" fontWeight="bold" fill="#ffffff">L</text>

                          {/* White Silkscreen Labels */}
                          <text x="122" y="44" textAnchor="middle" fontFamily="monospace" fontSize="12" fontWeight="900" fill="#ffffff" letterSpacing="1">
                            ARDUINO
                          </text>
                          <text x="122" y="124" textAnchor="middle" fontFamily="monospace" fontSize="10" fontWeight="bold" fill="#ffffff">
                            UNO R3
                          </text>

                          {/* Left Header Socket Strip (Power & Analog) */}
                          <rect x="9" y="24" width="16" height="126" rx="2" fill="#09090b" stroke="#27272a" strokeWidth="1" />
                          {/* Right Header Socket Strip (Digital / PWM / I2C) */}
                          <rect x="195" y="24" width="16" height="126" rx="2" fill="#09090b" stroke="#27272a" strokeWidth="1" />
                        </g>
                      ) : isResistor ? (
                        /* 2. Realistic 4-Band Contoured Resistor */
                        <g>
                          {/* Shadow */}
                          <ellipse cx="70" cy="38" rx="46" ry="12" fill="#000000" opacity="0.15" />

                          {/* Axial Metallic Wire Leads */}
                          <line x1="15" y1="35" x2="44" y2="35" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
                          <line x1="96" y1="35" x2="125" y2="35" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />

                          {/* Dumbbell Ceramic Body */}
                          <path
                            d="M 44 26 C 48 26, 50 28, 53 29 L 87 29 C 90 28, 92 26, 96 26 C 101 26, 101 44, 96 44 C 92 44, 90 42, 87 41 L 53 41 C 50 42, 48 44, 44 44 C 39 44, 39 26, 44 26 Z"
                            fill="#edd5af"
                            stroke="#bfa37a"
                            strokeWidth="1.5"
                          />
                          {/* Specular Top Shading */}
                          <path d="M 46 28 L 94 28" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.75" strokeLinecap="round" />

                          {/* Color Bands */}
                          {comp.valueOrModel.includes("10 k") ? (
                            // 10k: Brown, Black, Orange, Gold
                            <g>
                              <rect x="52" y="29" width="4.5" height="12" fill="#854d0e" />
                              <rect x="62" y="29" width="4.5" height="12" fill="#0f172a" />
                              <rect x="72" y="29" width="4.5" height="12" fill="#ea580c" />
                              <rect x="85" y="29" width="4" height="12" fill="#eab308" />
                            </g>
                          ) : (
                            // 220 Ohm: Red, Red, Brown, Gold
                            <g>
                              <rect x="52" y="29" width="4.5" height="12" fill="#ef4444" />
                              <rect x="62" y="29" width="4.5" height="12" fill="#ef4444" />
                              <rect x="72" y="29" width="4.5" height="12" fill="#854d0e" />
                              <rect x="85" y="29" width="4" height="12" fill="#eab308" />
                            </g>
                          )}

                          {/* Component Label & Value (Centered, completely separated from pins) */}
                          <text x="70" y="16" textAnchor="middle" fontFamily="monospace" fontSize="10" fontWeight="bold" fill="#0f172a">
                            {comp.designator}: {comp.name}
                          </text>
                          <text x="70" y="58" textAnchor="middle" fontFamily="monospace" fontSize="9" fontWeight="bold" fill="#475569">
                            {comp.valueOrModel}
                          </text>
                        </g>
                      ) : isLED ? (
                        /* 3. Realistic 5mm Indicator LED */
                        <g>
                          {/* Shadow */}
                          <ellipse cx="70" cy="50" rx="36" ry="10" fill="#000000" opacity="0.15" />

                          {/* Metallic Lead Legs */}
                          <line x1="18" y1="45" x2="56" y2="45" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
                          <line x1="84" y1="45" x2="122" y2="45" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />

                          {/* LED 5mm Epoxy Dome (Red) */}
                          <g transform="translate(0, 0)">
                            {/* Translucent Bulb Body */}
                            <path
                              d="M 58 45 L 58 35 A 12 12 0 0 1 82 35 L 82 45 Z"
                              fill="#ef4444"
                              stroke="#b91c1c"
                              strokeWidth="1.5"
                            />
                            {/* Flange Rim Base */}
                            <rect x="56" y="44" width="28" height="5" rx="1" fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
                            {/* Cathode Flat Notch (Keyed side on right) */}
                            <line x1="84" y1="44" x2="84" y2="49" stroke="#7f1d1d" strokeWidth="2.5" />
                            {/* Internal Leadframe (Post & Anvil) */}
                            <line x1="64" y1="45" x2="64" y2="36" stroke="#e2e8f0" strokeWidth="1.2" />
                            <path d="M 72 45 L 72 37 L 77 34 L 77 39 Z" fill="#e2e8f0" />
                            <path d="M 64 36 Q 68 33 73 35" fill="none" stroke="#facc15" strokeWidth="0.8" />
                            {/* Top Specular Gloss Highlight */}
                            <path
                              d="M 62 33 A 8 8 0 0 1 76 27"
                              fill="none"
                              stroke="#ffffff"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              opacity="0.8"
                            />
                          </g>

                          {/* Component Label & Value (Centered, completely separated from pins) */}
                          <text x="70" y="16" textAnchor="middle" fontFamily="monospace" fontSize="10" fontWeight="bold" fill="#0f172a">
                            {comp.designator}: {comp.name}
                          </text>
                          <text x="70" y="68" textAnchor="middle" fontFamily="monospace" fontSize="9" fontWeight="bold" fill="#475569">
                            {comp.valueOrModel}
                          </text>
                        </g>
                      ) : isCapacitor ? (
                        /* 4. Realistic Electrolytic Capacitor */
                        <g>
                          <ellipse cx="65" cy="48" rx="32" ry="10" fill="#000000" opacity="0.15" />
                          <line x1="18" y1="45" x2="42" y2="45" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
                          <line x1="88" y1="45" x2="112" y2="45" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
                          {/* Blue Can */}
                          <rect x="42" y="24" width="46" height="38" rx="4" fill="#1e3a8a" stroke="#0f172a" strokeWidth="1.5" />
                          {/* Negative White Stripe */}
                          <rect x="74" y="24" width="10" height="38" fill="#e2e8f0" />
                          <text x="79" y="38" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#1e3a8a">-</text>
                          <text x="79" y="54" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#1e3a8a">-</text>
                          {/* Labels */}
                          <text x="65" y="16" textAnchor="middle" fontFamily="monospace" fontSize="10" fontWeight="bold" fill="#0f172a">
                            {comp.designator}: {comp.name}
                          </text>
                          <text x="65" y="70" textAnchor="middle" fontFamily="monospace" fontSize="9" fontWeight="bold" fill="#475569">
                            {comp.valueOrModel}
                          </text>
                        </g>
                      ) : isSensor ? (
                        /* 5. Ultrasonic Sensor HC-SR04 */
                        <g>
                          <rect width={comp.width} height={comp.height} rx="8" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="2" />
                          {/* Dual Transducer Cans */}
                          <circle cx="50" cy="55" r="22" fill="#e2e8f0" stroke="#475569" strokeWidth="2" />
                          <circle cx="50" cy="55" r="14" fill="none" stroke="#94a3b8" strokeWidth="1" strokeDasharray="2 2" />
                          <text x="50" y="59" textAnchor="middle" fontFamily="monospace" fontSize="11" fontWeight="bold" fill="#1e293b">T</text>

                          <circle cx="120" cy="55" r="22" fill="#e2e8f0" stroke="#475569" strokeWidth="2" />
                          <circle cx="120" cy="55" r="14" fill="none" stroke="#94a3b8" strokeWidth="1" strokeDasharray="2 2" />
                          <text x="120" y="59" textAnchor="middle" fontFamily="monospace" fontSize="11" fontWeight="bold" fill="#1e293b">R</text>

                          <text x="85" y="20" textAnchor="middle" fontFamily="monospace" fontSize="10" fontWeight="bold" fill="#ffffff">
                            HC-SR04 Ultrasonic
                          </text>
                        </g>
                      ) : (
                        /* 6. Polished Neo-Brutalist Default Card */
                        <g>
                          <rect
                            width={comp.width}
                            height={comp.height}
                            rx="10"
                            fill="#ffffff"
                            stroke="#000000"
                            strokeWidth={isSelected ? "2.5" : "1.75"}
                            filter={isSelected ? "drop-shadow(3px 3px 0px #000)" : "drop-shadow(2px 2px 0px rgba(0,0,0,0.3))"}
                          />
                          <rect
                            width={comp.width}
                            height="24"
                            rx="10"
                            fill={isSelected ? "#ccff00" : "#f1f5f9"}
                            stroke="#000000"
                            strokeWidth="1.5"
                          />
                          <text x="10" y="16" fontFamily="monospace" fontSize="10" fontWeight="bold" fill="#000000">
                            {comp.designator}: {comp.name.slice(0, 16)}
                          </text>
                          <text x="10" y={comp.height - 8} fontFamily="monospace" fontSize="9" fill="#64748b">
                            {comp.valueOrModel}
                          </text>
                        </g>
                      )}

                      {/* --- COMPONENT PIN TERMINALS & LABELS --- */}
                      {comp.pins.map((pin) => {
                        const isPinWiringStart =
                          wiringStart?.compId === comp.instanceId && wiringStart?.pinId === pin.id;

                        // Precise color code for pin type
                        let pinFill = "#3b82f6";
                        if (pin.type === "power") pinFill = "#ef4444";
                        else if (pin.type === "ground") pinFill = "#0f172a";
                        else if (pin.type === "pwm") pinFill = "#84cc16";
                        else if (pin.type === "analog") pinFill = "#a855f7";
                        else if (pin.type === "communication") pinFill = "#06b6d4";

                        const is2PinAxial = comp.pins.length <= 2;
                        const isRightPin = pin.x > comp.width / 2;

                        return (
                          <g
                            key={pin.id}
                            onClick={(e) => handlePinClick(e, comp.instanceId, pin.id)}
                            className="cursor-pointer group/pin"
                          >
                            {/* Pin terminal solder ring / socket */}
                            <circle
                              cx={pin.x}
                              cy={pin.y}
                              r={isPinWiringStart ? "7" : "5.5"}
                              fill="#ffffff"
                              stroke={isArduino ? "#0f172a" : "#334155"}
                              strokeWidth="1.5"
                            />
                            {/* Inner colored core */}
                            <circle
                              cx={pin.x}
                              cy={pin.y}
                              r={isPinWiringStart ? "4.5" : "3.5"}
                              fill={pinFill}
                              className="transition-transform hover:scale-125"
                            />
                            {/* Specular shine */}
                            <circle cx={pin.x - 1} cy={pin.y - 1} r="1" fill="#ffffff" opacity="0.8" />

                            {/* Active / hover halo */}
                            <circle
                              cx={pin.x}
                              cy={pin.y}
                              r="10"
                              fill="transparent"
                              stroke={isPinWiringStart ? "#ccff00" : "transparent"}
                              strokeWidth="2"
                              className="group-hover/pin:stroke-black group-hover/pin:stroke-1"
                            />

                            {/* NON-OVERLAPPING PIN LABELS */}
                            {is2PinAxial ? (
                              // For 2-pin axial components (Resistors, LEDs, Capacitors):
                              // Position labels vertically above the terminal with middle anchor.
                              // Left pin is at x=15-18, right pin is at x=122-125 -> >100px apart, 0% overlap!
                              <g>
                                <rect
                                  x={pin.x - 22}
                                  y={pin.y - 20}
                                  width="44"
                                  height="13"
                                  rx="3"
                                  fill="#ffffff"
                                  stroke="#cbd5e1"
                                  strokeWidth="0.75"
                                  opacity="0.95"
                                  className="pointer-events-none"
                                />
                                <text
                                  x={pin.x}
                                  y={pin.y - 10}
                                  textAnchor="middle"
                                  fontFamily="monospace"
                                  fontSize="8.5"
                                  fontWeight="bold"
                                  fill={pin.type === "power" ? "#b91c1c" : pin.type === "ground" ? "#0f172a" : "#1e293b"}
                                  className="pointer-events-none"
                                >
                                  {pin.id === "anode"
                                    ? "+ Anode"
                                    : pin.id === "cathode"
                                    ? "- Cathode"
                                    : pin.name}
                                </text>
                              </g>
                            ) : (
                              // For multi-pin boards (Arduino, ESP32, Sensors):
                              // Left pins offset right with start anchor, right pins offset left with end anchor.
                              <text
                                x={isRightPin ? pin.x - 10 : pin.x + 10}
                                y={pin.y + 3.5}
                                textAnchor={isRightPin ? "end" : "start"}
                                fontFamily="monospace"
                                fontSize="9"
                                fontWeight="bold"
                                fill={isArduino ? "#ffffff" : "#1e293b"}
                                className="pointer-events-none"
                              >
                                {pin.name}
                              </text>
                            )}
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Notification Toast */}
            {notification && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black text-[#ccff00] px-4 py-1.5 rounded-full border border-[#ccff00] font-mono text-xs font-bold shadow-brutal animate-in fade-in">
                {notification}
              </div>
            )}

            {/* Empty Canvas Prompt */}
            {components.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center p-6 bg-white/90 border-2 border-black rounded-2xl shadow-brutal space-y-2 pointer-events-auto">
                  <Zap className="w-8 h-8 text-black mx-auto" />
                  <h4 className="font-bold text-sm text-black">Workspace Canvas Ready</h4>
                  <p className="text-xs font-mono text-zinc-500 max-w-xs">
                    Select components from the left library to begin drawing your circuit.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right Validation & Rule Diagnostics Drawer */}
          {showValidationDrawer && (
            <aside className="w-80 bg-white border-l-2 border-black flex flex-col z-20 shadow-brutal animate-in slide-in-from-right duration-200 flex-shrink-0">
              <div className="p-3.5 border-b-2 border-black bg-[#f8faf7] flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <ShieldAlert className="w-4 h-4 text-black" />
                  <h3 className="text-xs font-black text-black uppercase font-mono tracking-tight">
                    Circuit Diagnostics
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowValidationDrawer(false)}
                  className="w-6 h-6 rounded-full border border-black flex items-center justify-center text-xs font-bold hover:bg-zinc-200"
                >
                  ✕
                </button>
              </div>

              <div className="p-3 border-b border-black/10 flex items-center justify-between text-xs font-mono">
                <span>Total Checks: {validationAlerts.length}</span>
                <span className="text-zinc-500">{wires.length} wires analyzed</span>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {validationAlerts.length === 0 ? (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-xs font-mono text-emerald-900 flex items-start space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <strong className="block">All Electrical Rules Satisfied:</strong>
                      No dead short-circuits, floating active IC rails, or unshifted 5V/3.3V hazards detected.
                    </div>
                  </div>
                ) : (
                  validationAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-3 rounded-xl border text-xs font-mono space-y-1 ${
                        alert.severity === "error"
                          ? "bg-red-50 border-red-300 text-red-950"
                          : alert.severity === "warning"
                          ? "bg-amber-50 border-amber-300 text-amber-950"
                          : "bg-blue-50 border-blue-300 text-blue-950"
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span>{alert.title}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-white border border-black uppercase">
                          {alert.severity}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-zinc-700">{alert.description}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="p-3 border-t border-black/15 bg-[#f8faf7] text-[10px] font-mono text-zinc-500">
                Deterministic rule checks based on BuildBench component pins.
              </div>
            </aside>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
