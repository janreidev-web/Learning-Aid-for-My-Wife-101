"use client";

import React, { useCallback, useRef, useState } from "react";
import { Flame, Magnet, Orbit, Palette, RotateCcw, Rocket } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { useApp } from "@/components/providers/AppProvider";
import { VisionStage } from "@/components/vision/VisionStage";
import type { GestureSnapshot } from "@/engines/gesture/types";

type PhysicsBench = "gravity" | "magnets" | "light" | "solar" | "matter";

interface MatterParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export default function PhysicsPage() {
  const { speak, awardProgress } = useApp();
  const [bench, setBench] = useState<PhysicsBench>("gravity");
  const [paused, setPaused] = useState(false);

  // 1. Gravity & Force state
  const [gravityG, setGravityG] = useState<number>(9.81);
  const ballRef = useRef({ x: 0.5, y: 0.22, vx: 0, vy: 0, grabbed: false });

  // 2. Magnet state
  const [magnetPolarityFlipped, setMagnetPolarityFlipped] = useState(false);
  const magnetARef = useRef({ x: 0.34, y: 0.52 });
  const magnetBRef = useRef({ x: 0.66, y: 0.52, vx: 0 });

  // 3. RGB Light spotlights
  const lightsRef = useRef({
    r: { x: 0.42, y: 0.46 },
    g: { x: 0.58, y: 0.46 },
    b: { x: 0.5, y: 0.62 },
  });
  const activeLightRef = useRef<"r" | "g" | "b" | null>(null);

  // 4. Day/Night & Orbits
  const [earthAngle, setEarthAngle] = useState(0);
  const orbitTickRef = useRef(0);

  // 5. States of Matter Temperature (-20 to 120 C)
  const [temperatureC, setTemperatureC] = useState(24);
  const particlesRef = useRef<MatterParticle[]>(
    Array.from({ length: 30 }, (_, i) => ({
      x: 0.32 + (i % 6) * 0.072,
      y: 0.48 + Math.floor(i / 6) * 0.068,
      vx: (((i * 7) % 11) - 5) * 0.0007,
      vy: (((i * 5) % 9) - 4) * 0.0007,
    }))
  );

  const lastTickRef = useRef<number>(0);

  const resetBench = useCallback(() => {
    ballRef.current = { x: 0.5, y: 0.22, vx: 0, vy: 0, grabbed: false };
    magnetARef.current = { x: 0.34, y: 0.52 };
    magnetBRef.current = { x: 0.66, y: 0.52, vx: 0 };
    lightsRef.current = {
      r: { x: 0.42, y: 0.46 },
      g: { x: 0.58, y: 0.46 },
      b: { x: 0.5, y: 0.62 },
    };
    setPaused(false);
  }, []);

  const handleFrame = useCallback(
    (snap: GestureSnapshot) => {
      if (snap.triggeredEvents.includes("CLOSED_FIST")) {
        setPaused((p) => !p);
      }
      if (snap.triggeredEvents.includes("OPEN_PALM")) {
        resetBench();
      }

      if (!snap.cursor) return;
      const cx = snap.cursor.x;
      const cy = snap.cursor.y;

      if (bench === "gravity") {
        const b = ballRef.current;
        if (snap.isPinching && (b.grabbed || Math.hypot(cx - b.x, cy - b.y) < 0.14)) {
          b.vx = (cx - b.x) * 0.45;
          b.vy = (cy - b.y) * 0.45;
          b.x = cx;
          b.y = cy;
          b.grabbed = true;
        } else {
          b.grabbed = false;
        }
      } else if (bench === "magnets" && snap.isPinching) {
        if (Math.hypot(cx - magnetARef.current.x, cy - magnetARef.current.y) < 0.18) {
          magnetARef.current.x = Math.min(0.8, Math.max(0.15, cx));
        }
      } else if (bench === "light") {
        if (snap.isPinching) {
          if (!activeLightRef.current) {
            const entries = (["r", "g", "b"] as const).map((k) => ({
              k,
              d: Math.hypot(cx - lightsRef.current[k].x, cy - lightsRef.current[k].y),
            }));
            entries.sort((a, b) => a.d - b.d);
            if (entries[0].d < 0.16) activeLightRef.current = entries[0].k;
          }
          if (activeLightRef.current) {
            lightsRef.current[activeLightRef.current] = { x: cx, y: cy };
          }
        } else {
          activeLightRef.current = null;
        }
      } else if (bench === "solar" && snap.isPinching) {
        setEarthAngle(Math.round(cx * 360));
      } else if (bench === "matter" && snap.isPinching) {
        setTemperatureC(Math.round(-20 + cx * 140));
      }
    },
    [bench, resetBench]
  );

  const handleDrawOverlay = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - (lastTickRef.current || now)) / 1000);
      lastTickRef.current = now;

      if (bench === "gravity") {
        const b = ballRef.current;
        if (!paused && !b.grabbed) {
          b.vy += (gravityG / 9.81) * 0.9 * dt;
          b.x += b.vx;
          b.y += b.vy;
          b.vx *= 0.992;
          if (b.y > 0.84) {
            b.y = 0.84;
            b.vy = -b.vy * 0.76;
          }
          if (b.y < 0.08) {
            b.y = 0.08;
            b.vy = Math.abs(b.vy) * 0.7;
          }
          if (b.x < 0.08 || b.x > 0.92) {
            b.vx = -b.vx * 0.82;
            b.x = Math.min(0.92, Math.max(0.08, b.x));
          }
        }

        // Floor
        ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
        ctx.fillRect(0, h * 0.88, w, h * 0.12);

        // Ball
        const px = b.x * w;
        const py = b.y * h;
        ctx.fillStyle = "#F59E0B";
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px, py, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Gravity force vector arrow
        if (gravityG > 0.2) {
          const arrowLen = Math.min(60, gravityG * 4.5);
          ctx.strokeStyle = "#38BDF8";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(px, py + 26);
          ctx.lineTo(px, py + 26 + arrowLen);
          ctx.stroke();
        }
      } else if (bench === "magnets") {
        const mA = magnetARef.current;
        const mB = magnetBRef.current;
        const dx = mB.x - mA.x;
        const dist = Math.max(0.11, Math.abs(dx));
        // Opposite poles attract, like poles repel
        const dir = magnetPolarityFlipped ? 1 : -1;
        if (!paused) {
          const force = (0.00018 / (dist * dist)) * dir;
          mB.vx = (mB.vx + force) * 0.9;
          mB.x = Math.min(0.86, Math.max(0.14, mB.x + mB.vx));
          if (Math.abs(mB.x - mA.x) < 0.14 && !magnetPolarityFlipped) {
            mB.x = mA.x + (dx >= 0 ? 0.14 : -0.14);
            mB.vx = 0;
          }
        }

        const drawMagnet = (x: number, y: number, flip: boolean, label: string) => {
          const px = x * w;
          const py = y * h;
          ctx.fillStyle = "#EF4444";
          ctx.fillRect(px - 44, py - 18, 44, 36);
          ctx.fillStyle = "#3B82F6";
          ctx.fillRect(px, py - 18, 44, 36);
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "bold 14px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(flip ? "S" : "N", px - 22, py + 5);
          ctx.fillText(flip ? "N" : "S", px + 22, py + 5);
          ctx.fillStyle = "#E2E8F0";
          ctx.font = "11px sans-serif";
          ctx.fillText(label, px, py - 26);
        };

        drawMagnet(mA.x, mA.y, false, "Drag Me (Pinch)");
        drawMagnet(mB.x, mB.y, magnetPolarityFlipped, magnetPolarityFlipped ? "Repelling!" : "Attracting!");
      } else if (bench === "light") {
        ctx.fillStyle = "rgba(2, 6, 23, 0.88)";
        ctx.fillRect(0, 0, w, h);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const drawSpot = (pt: { x: number; y: number }, color: string) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(pt.x * w, pt.y * h, 82, 0, Math.PI * 2);
          ctx.fill();
        };
        drawSpot(lightsRef.current.r, "rgba(255, 0, 0, 0.88)");
        drawSpot(lightsRef.current.g, "rgba(0, 255, 0, 0.88)");
        drawSpot(lightsRef.current.b, "rgba(0, 0, 255, 0.88)");
        ctx.restore();
      } else if (bench === "solar") {
        ctx.fillStyle = "rgba(2, 6, 23, 0.82)";
        ctx.fillRect(0, 0, w, h);
        if (!paused) orbitTickRef.current += dt * 0.6;
        const sunX = w * 0.25;
        const sunY = h * 0.5;

        // Sun glow
        ctx.fillStyle = "#FACC15";
        ctx.beginPath();
        ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
        ctx.fill();

        // Orbit rings + planets
        [85, 145, 210].forEach((r, idx) => {
          ctx.strokeStyle = "rgba(148,163,184,0.28)";
          ctx.beginPath();
          ctx.arc(sunX, sunY, r, 0, Math.PI * 2);
          ctx.stroke();
          const ang = orbitTickRef.current * (1.5 - idx * 0.35) + (idx === 1 ? (earthAngle * Math.PI) / 180 : idx);
          const px = sunX + Math.cos(ang) * r;
          const py = sunY + Math.sin(ang) * r;
          ctx.fillStyle = idx === 0 ? "#94A3B8" : idx === 1 ? "#0EA5E9" : "#F97316";
          ctx.beginPath();
          ctx.arc(px, py, idx === 1 ? 18 : 11, 0, Math.PI * 2);
          ctx.fill();

          // Day/Night terminator half-shadow on Earth
          if (idx === 1) {
            const awayAng = Math.atan2(py - sunY, px - sunX);
            ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
            ctx.beginPath();
            ctx.arc(px, py, 18, awayAng - Math.PI / 2, awayAng + Math.PI / 2);
            ctx.fill();
          }
        });
      } else if (bench === "matter") {
        ctx.fillStyle = "rgba(15, 23, 42, 0.76)";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#38BDF8";
        ctx.lineWidth = 3;
        ctx.strokeRect(w * 0.22, h * 0.16, w * 0.56, h * 0.7);

        const isSolid = temperatureC <= 0;
        const isGas = temperatureC >= 100;
        const speed = isSolid ? 0.0015 : isGas ? 0.015 : 0.0065;

        particlesRef.current.forEach((p, idx) => {
          if (!paused) {
            if (isSolid) {
              // Vibrate near crystal lattice positions
              const tx = 0.33 + (idx % 6) * 0.068;
              const ty = 0.55 + Math.floor(idx / 6) * 0.055;
              p.x = tx + Math.sin(now / 70 + idx) * 0.006;
              p.y = ty + Math.cos(now / 65 + idx) * 0.006;
            } else {
              if (!isGas) p.vy += 0.0006; // Liquid stays pooled in container bottom
              p.x += p.vx * (speed / 0.006);
              p.y += p.vy * (speed / 0.006);
              if (p.x < 0.24 || p.x > 0.76) {
                p.vx = -p.vx;
                p.x = Math.min(0.76, Math.max(0.24, p.x));
              }
              const topBound = isGas ? 0.19 : 0.52;
              if (p.y < topBound || p.y > 0.83) {
                p.vy = -p.vy * 0.95;
                p.y = Math.min(0.83, Math.max(topBound, p.y));
              }
            }
          }
          ctx.fillStyle = isSolid ? "#93C5FD" : isGas ? "#FDE047" : "#38BDF8";
          ctx.beginPath();
          ctx.arc(p.x * w, p.y * h, 10, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },
    [bench, earthAngle, gravityG, magnetPolarityFlipped, paused, temperatureC]
  );

  const matterLabel =
    temperatureC <= 0
      ? "Solid (Ice Crystal Lattice)"
      : temperatureC >= 100
      ? "Gas (Water Vapor Steam)"
      : "Liquid (Flowing Water)";

  return (
    <ModuleShell
      moduleId="physics"
      accentClass="border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-cyan-50"
      icon="🚀"
      activeTopic={bench}
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { id: "gravity", label: "🍎 Gravity & Force", icon: Rocket },
          { id: "magnets", label: "🧲 Magnets", icon: Magnet },
          { id: "light", label: "🌈 RGB Light Mixing", icon: Palette },
          { id: "solar", label: "☀️ Day/Night & Orbits", icon: Orbit },
          { id: "matter", label: "🧊 States of Matter", icon: Flame },
        ].map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => {
              setBench(b.id as PhysicsBench);
              void awardProgress({
                moduleId: "physics",
                lessonId: "physics-virtual-lab",
                competencyCode: "S4FE-IIIa-1",
                xpDelta: 10,
              });
            }}
            className={`rounded-2xl border-2 px-3.5 py-2 text-xs font-extrabold ${
              bench === b.id
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <VisionStage
            needs={{ hands: true, pose: false, face: false }}
            onFrame={handleFrame}
            onDrawOverlay={handleDrawOverlay}
            heightClass="h-[440px]"
          />
        </div>

        <div className="space-y-4 lg:col-span-4">
          <div className="playful-card border-2 border-indigo-200 p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-slate-900">
                Lab Controls
              </h2>
              <button
                type="button"
                onClick={resetBench}
                className="flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>

            {bench === "gravity" && (
              <div className="mt-4 space-y-3 text-sm">
                <p className="font-semibold text-slate-700">
                  Pinch & throw the ball! Change gravitational pull below:
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { name: "Earth", g: 9.81 },
                    { name: "Moon", g: 1.62 },
                    { name: "Zero-G", g: 0.0 },
                  ].map((planet) => (
                    <button
                      key={planet.name}
                      type="button"
                      onClick={() => {
                        setGravityG(planet.g);
                        speak(`${planet.name} gravity: ${planet.g} meters per second squared.`);
                      }}
                      className={`rounded-xl border-2 py-2 text-xs font-extrabold ${
                        gravityG === planet.g
                          ? "border-indigo-600 bg-indigo-50 text-indigo-900"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      {planet.name} ({planet.g})
                    </button>
                  ))}
                </div>
              </div>
            )}

            {bench === "magnets" && (
              <div className="mt-4 space-y-3 text-sm">
                <p className="font-semibold text-slate-700">
                  Pinch the left magnet and slide it near the right magnet!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMagnetPolarityFlipped((f) => !f);
                    speak(
                      !magnetPolarityFlipped
                        ? "Flipped to North facing North! Like poles repel!"
                        : "Opposite poles face each other—magnets attract!"
                    );
                  }}
                  className="tactile-btn w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white"
                >
                  {magnetPolarityFlipped
                    ? "Switch to Attract (N ↔ S)"
                    : "Flip Pole to Repel (N ↔ N)"}
                </button>
              </div>
            )}

            {bench === "light" && (
              <div className="mt-4 space-y-2 text-sm font-semibold text-slate-700">
                <p>
                  Pinch and move the Red, Green, and Blue spotlights so they overlap!
                </p>
                <ul className="space-y-1 text-xs">
                  <li>🔴 + 🟢 = Yellow Light</li>
                  <li>🟢 + 🔵 = Cyan Light</li>
                  <li>🔴 + 🔵 = Magenta Light</li>
                  <li>🔴 + 🟢 + 🔵 = Pure White Light!</li>
                </ul>
              </div>
            )}

            {bench === "solar" && (
              <div className="mt-4 space-y-3 text-sm">
                <p className="font-semibold text-slate-700">
                  Notice how the side facing away from the Sun stays in Night shadow!
                </p>
                <label className="block text-xs font-bold">
                  Earth Orbit Offset ({earthAngle}°)
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={earthAngle}
                    onChange={(e) => setEarthAngle(Number(e.target.value))}
                    className="mt-1 w-full accent-indigo-600"
                  />
                </label>
              </div>
            )}

            {bench === "matter" && (
              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-xl bg-sky-50 p-3 font-bold text-sky-950">
                  {temperatureC}°C → {matterLabel}
                </div>
                <input
                  type="range"
                  min={-20}
                  max={120}
                  value={temperatureC}
                  onChange={(e) => setTemperatureC(Number(e.target.value))}
                  className="w-full accent-orange-500"
                />
                <div className="flex justify-between text-xs font-bold text-slate-500">
                  <span>-20°C Ice</span>
                  <span>25°C Water</span>
                  <span>110°C Steam</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ModuleShell>
  );
}
