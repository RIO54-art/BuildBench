"use client";

import React, { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  FlaskConical,
  Zap,
  Box,
  Bot,
  RotateCw,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
  Play,
  RotateCcw,
  Sparkles,
  Layers,
  Wrench,
  Radio,
  Cpu,
  Activity,
  Flame,
} from "lucide-react";

type SimCategory = "all" | "circuits" | "motors" | "sensors" | "microcontrollers";

export default function SimulationLabPage() {
  const [activeCategory, setActiveCategory] = useState<SimCategory>("all");

  // --- SIMULATION 1: OHM'S LAW & LED BALLAST CALCULATOR ---
  const [supplyVoltage, setSupplyVoltage] = useState<number>(5.0);
  const [ledColor, setLedColor] = useState<"red" | "green" | "blue" | "white">("red");
  const [targetCurrentMa, setTargetCurrentMa] = useState<number>(18);

  const ledVfMap = { red: 2.0, green: 2.2, blue: 3.2, white: 3.3 };
  const vf = ledVfMap[ledColor];
  const deltaV = Math.max(0, supplyVoltage - vf);
  const requiredResistance = deltaV > 0 && targetCurrentMa > 0 ? (deltaV / (targetCurrentMa / 1000)) : 0;
  const powerDissipationWatts = (Math.pow(targetCurrentMa / 1000, 2) * requiredResistance);
  const isBurnoutRisk = targetCurrentMa > 25 || supplyVoltage < vf;

  // Nearest standard E24 resistor value
  const standardE24 = [100, 120, 150, 180, 220, 270, 330, 390, 470, 560, 680, 820, 1000, 1200, 1500, 2200, 4700, 10000];
  const nearestE24 = standardE24.reduce((prev, curr) =>
    Math.abs(curr - requiredResistance) < Math.abs(prev - requiredResistance) ? curr : prev
  );

  // --- SIMULATION 2: DC MOTOR & H-BRIDGE PWM DRIVER ---
  const [pwmDuty, setPwmDuty] = useState<number>(75);
  const [motorDirection, setMotorDirection] = useState<"CW" | "CCW" | "BRAKE">("CW");
  const [motorLoadTorque, setMotorLoadTorque] = useState<number>(10); // mN.m

  const maxRpm = 200; // rated TT motor rpm at 5V
  const actualRpm =
    motorDirection === "BRAKE"
      ? 0
      : Math.max(0, Math.round((pwmDuty / 100) * maxRpm * (1 - (motorLoadTorque / 50))));
  const motorCurrentMa =
    motorDirection === "BRAKE"
      ? 800
      : Math.round(70 + (pwmDuty / 100) * 150 + motorLoadTorque * 8);

  // --- SIMULATION 3: ULTRASONIC TRANSDUCER & TIME-OF-FLIGHT ---
  const [distanceCm, setDistanceCm] = useState<number>(45);
  const soundSpeedMs = 343; // m/s at 20°C
  const timeOfFlightUs = Math.round((distanceCm * 2 * 10000) / soundSpeedMs); // d * 2 / v
  const timerTicks16Mhz = Math.round(timeOfFlightUs * 16);
  const adcCode = Math.min(1023, Math.round((distanceCm / 400) * 1023));

  // --- SIMULATION 4: OPTOCOUPLED RELAY SWITCHING ---
  const [relayInputHigh, setRelayInputHigh] = useState<boolean>(true);

  return (
    <div className="min-h-screen bg-[#f8faf7] text-black flex flex-col font-sans selection:bg-[#ccff00] selection:text-black">
      <Navbar />

      <main className="flex-1 pt-20 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full space-y-10">
        {/* Header Hero */}
        <div className="space-y-4 pt-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b-2 border-black">
            <div>
              <div className="flex items-center space-x-2 text-xs font-mono font-bold uppercase text-[#84cc16] mb-1">
                <span>{"// SIMULATION CORE"}</span>
                <span>•</span>
                <span>PHYSICAL & MATHEMATICAL VERIFICATION</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black text-black tracking-tight">
                Virtual Simulation Lab
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-zinc-600 max-w-3xl leading-relaxed">
                Deterministic mathematical simulations and visual hardware demonstrators.
                Verify Ohm&apos;s law calculations, PWM motor dynamics, sonic time-of-flight transducers, and 3D assemblies.
              </p>
            </div>

            {/* Quick Workspace Switchers */}
            <div className="flex items-center space-x-2 flex-shrink-0">
              <Link
                href="/circuit-studio"
                className="px-3.5 py-2 rounded-xl bg-black text-[#ccff00] hover:bg-zinc-800 border-2 border-black font-mono font-bold text-xs flex items-center space-x-1.5 shadow-[2px_2px_0px_0px_#000] cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Open Circuit Studio →</span>
              </Link>

              <Link
                href="/workshop-3d"
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#ccff00] text-black border-2 border-black font-mono font-bold text-xs flex items-center space-x-1.5 shadow-[2px_2px_0px_0px_#000] cursor-pointer"
              >
                <Box className="w-3.5 h-3.5" />
                <span>3D Workshop →</span>
              </Link>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2 pt-2">
            {[
              { id: "all" as const, label: "All Demonstrations" },
              { id: "circuits" as const, label: "Circuit Calculations" },
              { id: "motors" as const, label: "Motor & Motion Dynamics" },
              { id: "sensors" as const, label: "Sensors & Transducers" },
              { id: "microcontrollers" as const, label: "Power & Switching Logic" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-all border-2 ${
                  activeCategory === tab.id
                    ? "bg-[#ccff00] text-black border-black shadow-brutal-sm"
                    : "bg-white text-zinc-700 border-zinc-300 hover:border-black"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* SIMULATION 1: OHM'S LAW & LED BALLAST RESISTOR (DETERMINISTIC) */}
        {/* ========================================================================= */}
        {(activeCategory === "all" || activeCategory === "circuits") && (
          <section className="bg-white border-2 border-black rounded-2xl p-6 sm:p-8 shadow-brutal space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b-2 border-black">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-[#ccff00] border-2 border-black flex items-center justify-center font-black">
                  <Zap className="w-5 h-5 text-black" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-black text-[#ccff00] font-bold">
                      DETERMINISTIC CALCULATOR
                    </span>
                    <span className="text-xs font-mono text-zinc-500 font-bold">
                      OHM&apos;S LAW • V = I × R
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-black">
                    LED Ballast Resistor & Power Dissipation Calculator
                  </h3>
                </div>
              </div>

              <div className="text-xs font-mono px-3 py-1 rounded-full bg-zinc-100 border border-zinc-300 text-zinc-700">
                Formula: R = (Vs - Vf) / If
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Controls Form */}
              <div className="lg:col-span-6 space-y-4 text-xs font-mono bg-[#f8faf7] p-5 rounded-xl border border-black/15">
                {/* Supply Voltage Slider */}
                <div className="space-y-1.5">
                  <div className="flex justify-between font-bold text-black">
                    <span>Supply Voltage (Vs):</span>
                    <span className="text-sm font-black text-black">{supplyVoltage.toFixed(1)} V DC</span>
                  </div>
                  <input
                    type="range"
                    min="1.5"
                    max="15.0"
                    step="0.5"
                    value={supplyVoltage}
                    onChange={(e) => setSupplyVoltage(parseFloat(e.target.value))}
                    className="w-full accent-black"
                  />
                  <div className="flex justify-between text-[10px] text-zinc-400">
                    <span>1.5V (AA Battery)</span>
                    <span>3.3V (ESP32)</span>
                    <span>5.0V (USB/Uno)</span>
                    <span>12.0V (Wall Adapter)</span>
                  </div>
                </div>

                {/* LED Color / Forward Voltage Choice */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex justify-between font-bold text-black">
                    <span>LED Emission Color (Vf):</span>
                    <span>{vf.toFixed(1)} V drop</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { id: "red" as const, label: "Red (2.0V)", bg: "#ef4444" },
                      { id: "green" as const, label: "Green (2.2V)", bg: "#22c55e" },
                      { id: "blue" as const, label: "Blue (3.2V)", bg: "#3b82f6" },
                      { id: "white" as const, label: "White (3.3V)", bg: "#f8fafc" },
                    ].map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setLedColor(c.id)}
                        className={`p-2 rounded-lg border text-center font-bold text-[11px] transition-all ${
                          ledColor === c.id
                            ? "border-black ring-2 ring-[#ccff00] shadow-sm font-black"
                            : "border-zinc-300 bg-white"
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full inline-block mr-1 align-middle border border-black"
                          style={{ backgroundColor: c.bg }}
                        />
                        <span>{c.label.split(" ")[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Target Current Slider */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex justify-between font-bold text-black">
                    <span>Target Forward Current (If):</span>
                    <span className="text-sm font-black text-black">{targetCurrentMa} mA</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="35"
                    step="1"
                    value={targetCurrentMa}
                    onChange={(e) => setTargetCurrentMa(parseInt(e.target.value))}
                    className="w-full accent-black"
                  />
                  <div className="flex justify-between text-[10px] text-zinc-400">
                    <span>5mA (Dim)</span>
                    <span>15-20mA (Standard 5mm)</span>
                    <span>35mA (Thermal Hazard)</span>
                  </div>
                </div>
              </div>

              {/* Dynamic Results & Visual Circuit Display */}
              <div className="lg:col-span-6 space-y-4">
                {/* Result KPI Cards */}
                <div className="grid grid-cols-2 gap-3 font-mono">
                  <div className="p-4 rounded-xl bg-black text-white border-2 border-black space-y-1 shadow-[2px_2px_0px_0px_#ccff00]">
                    <span className="text-[10px] uppercase text-zinc-400 font-bold block">
                      Required Resistance
                    </span>
                    <div className="text-2xl font-black text-[#ccff00]">
                      {requiredResistance.toFixed(1)} Ω
                    </div>
                    <div className="text-[10px] text-zinc-300">
                      Standard E24: <strong className="text-white">{nearestE24} Ω</strong>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-white text-black border-2 border-black space-y-1 shadow-brutal-sm">
                    <span className="text-[10px] uppercase text-zinc-500 font-bold block">
                      Power Dissipation (P)
                    </span>
                    <div className="text-2xl font-black text-black">
                      {(powerDissipationWatts * 1000).toFixed(1)} mW
                    </div>
                    <div className="text-[10px] text-zinc-600">
                      Rating: {powerDissipationWatts < 0.2 ? "Standard 1/4W Resistor" : "Requires 1/2W Resistor"}
                    </div>
                  </div>
                </div>

                {/* Animated Interactive Circuit Diagram */}
                <div className="bg-[#0f172a] text-white p-5 rounded-2xl border-2 border-black space-y-3 relative overflow-hidden">
                  <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                    <span>Live Circuit Animation</span>
                    <span>{supplyVoltage < vf ? "VOLTAGE DEFICIT" : "CURRENT FLOWING"}</span>
                  </div>

                  <div className="flex items-center justify-around py-4">
                    {/* Voltage Source */}
                    <div className="text-center font-mono space-y-1">
                      <div className="w-12 h-12 rounded-full border-2 border-white flex items-center justify-center font-bold text-xs bg-zinc-800">
                        Vs
                      </div>
                      <span className="text-[10px] text-zinc-400">{supplyVoltage}V</span>
                    </div>

                    {/* Resistor */}
                    <div className="text-center font-mono space-y-1">
                      <div className="w-16 h-8 rounded border-2 border-[#ccff00] bg-zinc-900 flex items-center justify-center font-bold text-xs text-[#ccff00]">
                        {nearestE24}Ω
                      </div>
                      <span className="text-[10px] text-zinc-400">R (Ballast)</span>
                    </div>

                    {/* Glowing LED */}
                    <div className="text-center font-mono space-y-1">
                      <div
                        className="w-12 h-12 rounded-full border-2 border-white flex items-center justify-center transition-all duration-300 shadow-lg"
                        style={{
                          backgroundColor: supplyVoltage >= vf ? ledColor : "#333",
                          boxShadow:
                            supplyVoltage >= vf
                              ? `0 0 ${Math.min(30, targetCurrentMa)}px ${ledColor}`
                              : "none",
                        }}
                      >
                        <span className="text-[10px] font-bold text-black">LED</span>
                      </div>
                      <span className="text-[10px] text-zinc-400">Vf = {vf}V</span>
                    </div>
                  </div>

                  {isBurnoutRisk && (
                    <div className="p-2 rounded bg-red-950 border border-red-500 text-red-200 text-xs font-mono flex items-center space-x-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                      <span>Warning: Forward current exceeds 25mA standard continuous rating. Silicon longevity severely degraded!</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ========================================================================= */}
        {/* SIMULATION 2: DC MOTOR & H-BRIDGE PWM DYNAMICS */}
        {/* ========================================================================= */}
        {(activeCategory === "all" || activeCategory === "motors") && (
          <section className="bg-white border-2 border-black rounded-2xl p-6 sm:p-8 shadow-brutal space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b-2 border-black">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-[#ccff00] border-2 border-black flex items-center justify-center font-black">
                  <RotateCw className="w-5 h-5 text-black" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-black text-[#ccff00] font-bold">
                      MOTOR DYNAMICS ENGINE
                    </span>
                    <span className="text-xs font-mono text-zinc-500 font-bold">
                      H-BRIDGE PWM & MECHANICAL TORQUE
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-black">
                    DC Gearmotor Speed, Torque & Back-EMF Simulator
                  </h3>
                </div>
              </div>

              <div className="text-xs font-mono px-3 py-1 rounded-full bg-zinc-100 border border-zinc-300 text-zinc-700">
                L298N / TB6612FNG Power Stage
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Controls */}
              <div className="lg:col-span-6 space-y-4 text-xs font-mono bg-[#f8faf7] p-5 rounded-xl border border-black/15">
                {/* PWM Duty Cycle */}
                <div className="space-y-1.5">
                  <div className="flex justify-between font-bold text-black">
                    <span>PWM Duty Cycle (AnalogWrite 0-255):</span>
                    <span className="text-sm font-black text-black">
                      {pwmDuty}% ({Math.round((pwmDuty / 100) * 255)})
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={pwmDuty}
                    onChange={(e) => setPwmDuty(parseInt(e.target.value))}
                    className="w-full accent-black"
                  />
                </div>

                {/* Direction Buttons */}
                <div className="space-y-1.5 pt-2">
                  <span className="font-bold text-black block">H-Bridge Logic Inputs (IN1 / IN2):</span>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setMotorDirection("CW")}
                      className={`p-2 rounded-lg border font-bold text-xs ${
                        motorDirection === "CW" ? "bg-black text-[#ccff00] border-black" : "bg-white border-zinc-300"
                      }`}
                    >
                      Clockwise (1, 0)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMotorDirection("CCW")}
                      className={`p-2 rounded-lg border font-bold text-xs ${
                        motorDirection === "CCW" ? "bg-black text-[#ccff00] border-black" : "bg-white border-zinc-300"
                      }`}
                    >
                      Counter-CW (0, 1)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMotorDirection("BRAKE")}
                      className={`p-2 rounded-lg border font-bold text-xs ${
                        motorDirection === "BRAKE" ? "bg-red-600 text-white border-black" : "bg-white border-zinc-300"
                      }`}
                    >
                      Active Brake (1, 1)
                    </button>
                  </div>
                </div>

                {/* Mechanical Load Torque */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex justify-between font-bold text-black">
                    <span>Mechanical Load Torque:</span>
                    <span>{motorLoadTorque} mN·m</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    step="5"
                    value={motorLoadTorque}
                    onChange={(e) => setMotorLoadTorque(parseInt(e.target.value))}
                    className="w-full accent-black"
                  />
                  <div className="flex justify-between text-[10px] text-zinc-400">
                    <span>Free Wheel (0 mN·m)</span>
                    <span>Heavy Load (40 mN·m)</span>
                  </div>
                </div>
              </div>

              {/* Dynamic Visual Motor Animation & Metrics */}
              <div className="lg:col-span-6 space-y-4">
                <div className="grid grid-cols-2 gap-3 font-mono">
                  <div className="p-4 rounded-xl bg-black text-white border-2 border-black space-y-1 shadow-[2px_2px_0px_0px_#ccff00]">
                    <span className="text-[10px] uppercase text-zinc-400 font-bold block">
                      Shaft Output Speed
                    </span>
                    <div className="text-3xl font-black text-[#ccff00]">{actualRpm} RPM</div>
                    <div className="text-[10px] text-zinc-300">
                      Direction: <strong className="text-white">{motorDirection}</strong>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-white text-black border-2 border-black space-y-1 shadow-brutal-sm">
                    <span className="text-[10px] uppercase text-zinc-500 font-bold block">
                      Armature Current Draw
                    </span>
                    <div className="text-3xl font-black text-black">{motorCurrentMa} mA</div>
                    <div className="text-[10px] text-zinc-600">
                      {motorCurrentMa > 500 ? "Requires external supply!" : "Safe USB rail draw"}
                    </div>
                  </div>
                </div>

                {/* Animated Rotating Shaft */}
                <div className="bg-[#f8faf7] border-2 border-black rounded-2xl p-6 flex items-center justify-around">
                  <div className="space-y-1 text-center font-mono text-xs">
                    <div className="w-20 h-20 rounded-full border-4 border-black bg-white mx-auto flex items-center justify-center relative shadow-brutal-sm">
                      {/* Rotating shaft cross */}
                      <div
                        className="w-14 h-3 bg-[#ccff00] border-2 border-black rounded-full"
                        style={{
                          transform: `rotate(${actualRpm * 3.6}deg)`,
                          transition: "transform 0.1s linear",
                        }}
                      />
                      <div className="w-4 h-4 rounded-full bg-black absolute" />
                    </div>
                    <div className="font-bold text-black mt-2">Gearbox Rotor</div>
                  </div>

                  <div className="space-y-2 text-xs font-mono max-w-xs">
                    <div className="font-bold text-black">Electromechanical Status:</div>
                    <p className="text-zinc-600 leading-tight text-[11px]">
                      {motorDirection === "BRAKE"
                        ? "H-bridge low-side FETs conducting simultaneously to short back-EMF, providing immediate dynamic braking torque."
                        : `Armature running with ${(actualRpm / maxRpm * 100).toFixed(0)}% theoretical velocity under ${motorLoadTorque} mN·m opposed mechanical resistance.`}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ========================================================================= */}
        {/* SIMULATION 3: ULTRASONIC TRANSDUCER & TIME-OF-FLIGHT */}
        {/* ========================================================================= */}
        {(activeCategory === "all" || activeCategory === "sensors") && (
          <section className="bg-white border-2 border-black rounded-2xl p-6 sm:p-8 shadow-brutal space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b-2 border-black">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-[#ccff00] border-2 border-black flex items-center justify-center font-black">
                  <Radio className="w-5 h-5 text-black" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-black text-[#ccff00] font-bold">
                      ACOUSTIC TRANSDUCER
                    </span>
                    <span className="text-xs font-mono text-zinc-500 font-bold">
                      SPEED OF SOUND (343 m/s) • TIME-OF-FLIGHT
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-black">
                    HC-SR04 Ultrasonic Distance & Echo Pulse Simulator
                  </h3>
                </div>
              </div>

              <div className="text-xs font-mono px-3 py-1 rounded-full bg-zinc-100 border border-zinc-300 text-zinc-700">
                Formula: t = (2 × d) / 343 m/s
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Distance Slider */}
              <div className="lg:col-span-5 space-y-4 text-xs font-mono bg-[#f8faf7] p-5 rounded-xl border border-black/15">
                <div className="space-y-1.5">
                  <div className="flex justify-between font-bold text-black">
                    <span>Target Obstacle Distance:</span>
                    <span className="text-base font-black text-black">{distanceCm} cm</span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="350"
                    step="2"
                    value={distanceCm}
                    onChange={(e) => setDistanceCm(parseInt(e.target.value))}
                    className="w-full accent-black"
                  />
                  <div className="flex justify-between text-[10px] text-zinc-400">
                    <span>2 cm (Near field limit)</span>
                    <span>150 cm</span>
                    <span>350 cm (Max acoustic range)</span>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-black/10">
                  <span className="text-zinc-600 font-bold">Microcontroller Timing Values:</span>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2 bg-white rounded border border-zinc-200">
                      <span className="text-zinc-500 block">Echo Pulse High:</span>
                      <strong className="text-black">{timeOfFlightUs} µs</strong>
                    </div>
                    <div className="p-2 bg-white rounded border border-zinc-200">
                      <span className="text-zinc-500 block">16MHz MCU Ticks:</span>
                      <strong className="text-black">{timerTicks16Mhz.toLocaleString()}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Visual Sonar Representation */}
              <div className="lg:col-span-7 bg-[#0a0c0e] text-white p-6 rounded-2xl border-2 border-black space-y-4">
                <div className="flex items-center justify-between text-xs font-mono text-zinc-400 border-b border-zinc-800 pb-2">
                  <span>Acoustic Wavefront Visualization</span>
                  <span>Echo Pulse Duration: {timeOfFlightUs} µs</span>
                </div>

                <div className="relative h-24 bg-zinc-950 rounded-xl border border-zinc-800 flex items-center px-4 overflow-hidden">
                  {/* HC-SR04 Transducer */}
                  <div className="w-12 h-16 bg-blue-600 rounded border border-white flex flex-col justify-around items-center p-1 z-10 flex-shrink-0">
                    <div className="w-8 h-5 rounded-full bg-zinc-300 border border-black" />
                    <div className="w-8 h-5 rounded-full bg-zinc-300 border border-black" />
                  </div>

                  {/* Radiating Waves */}
                  <div className="flex-1 relative h-full flex items-center mx-4">
                    <div
                      className="h-16 border-r-4 border-dashed border-[#ccff00] transition-all duration-200"
                      style={{ width: `${Math.min(100, (distanceCm / 350) * 100)}%` }}
                    />
                    <div
                      className="w-4 h-16 bg-zinc-200 border-2 border-white rounded flex items-center justify-center font-bold text-black text-[9px] -ml-2 z-10"
                    >
                      BAR
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-mono text-zinc-300">
                  <span>Distance Code (10-bit ADC equivalent): <strong>{adcCode} / 1023</strong></span>
                  <span className="text-[#ccff00]">Calculation precision: ±0.3 cm</span>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ========================================================================= */}
        {/* SIMULATION 4: OPTOCOUPLED RELAY & ISOLATION */}
        {/* ========================================================================= */}
        {(activeCategory === "all" || activeCategory === "microcontrollers") && (
          <section className="bg-white border-2 border-black rounded-2xl p-6 sm:p-8 shadow-brutal space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b-2 border-black">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-[#ccff00] border-2 border-black flex items-center justify-center font-black">
                  <Cpu className="w-5 h-5 text-black" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-black text-[#ccff00] font-bold">
                      GALVANIC ISOLATION
                    </span>
                    <span className="text-xs font-mono text-zinc-500 font-bold">
                      5V LOW VOLTAGE LOGIC ➔ 230V HIGH VOLTAGE AC
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-black">
                    Optocoupled Relay Module & Armature Switching
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setRelayInputHigh(!relayInputHigh)}
                className={`px-4 py-2 rounded-xl border-2 border-black font-mono font-bold text-xs flex items-center space-x-2 shadow-brutal-sm cursor-pointer ${
                  relayInputHigh ? "bg-[#ccff00] text-black" : "bg-zinc-200 text-zinc-700"
                }`}
              >
                <span>Trigger GPIO: {relayInputHigh ? "HIGH (5V)" : "LOW (0V)"}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-mono text-xs">
              {/* Stage 1: Logic Input */}
              <div className="p-4 rounded-xl bg-[#f8faf7] border border-black/15 space-y-2">
                <span className="font-bold text-black uppercase block">1. Microcontroller Input</span>
                <div className="space-y-1 text-[11px] text-zinc-600">
                  <div>Logic Level: <strong>{relayInputHigh ? "5.0V (HIGH)" : "0.0V (LOW)"}</strong></div>
                  <div>Current Drawn: <strong>{relayInputHigh ? "4.2 mA" : "0.0 mA"}</strong></div>
                  <div>Optocoupler LED: <strong>{relayInputHigh ? "LUMINESCENT" : "DARK"}</strong></div>
                </div>
              </div>

              {/* Stage 2: Physical Armature */}
              <div className="p-4 rounded-xl bg-[#f8faf7] border border-black/15 space-y-2">
                <span className="font-bold text-black uppercase block">2. Coil & Armature</span>
                <div className="space-y-1 text-[11px] text-zinc-600">
                  <div>Coil Energized: <strong>{relayInputHigh ? "YES (70mA @ 5V)" : "NO (De-energized)"}</strong></div>
                  <div>Contact State: <strong>{relayInputHigh ? "NO (Normally Open Closed)" : "NC (Normally Closed Active)"}</strong></div>
                  <div>Mechanical Click: <strong>{relayInputHigh ? "ENGAGED" : "RELEASED"}</strong></div>
                </div>
              </div>

              {/* Stage 3: Isolated AC Load */}
              <div className={`p-4 rounded-xl border-2 transition-colors space-y-2 ${
                relayInputHigh ? "bg-amber-100 border-amber-500 text-amber-950" : "bg-zinc-100 border-zinc-300 text-zinc-500"
              }`}>
                <span className="font-bold uppercase block">3. High Voltage 230V AC Load</span>
                <div className="space-y-1 text-[11px]">
                  <div>Load Status: <strong>{relayInputHigh ? "POWERED (LAMP ON)" : "DISCONNECTED (LAMP OFF)"}</strong></div>
                  <div>Galvanic Isolation: <strong>2,500 V RMS BARRIER</strong></div>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
