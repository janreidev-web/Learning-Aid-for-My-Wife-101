"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Flame, Globe2, Layers, RotateCcw, Target, Volume2, ZoomIn, ZoomOut } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { EarthCanvas } from "@/components/modules/EarthCanvas";
import { useApp } from "@/components/providers/AppProvider";
import { VisionStage } from "@/components/vision/VisionStage";
import {
  COUNTRIES_DATA,
  GEO_CHALLENGES,
  VOLCANO_SITES,
  type VolcanoSite,
} from "@/content/geography-data";
import { soundEffects } from "@/engines/audio/SoundEffects";
import type { GestureSnapshot } from "@/engines/gesture/types";
import type { GeoLookupHit, GlobeLayer } from "@/engines/rendering/GlobeRenderer";

function VolcanoEruptionModal({
  volcano,
  onClose,
}: {
  volcano: VolcanoSite | null;
  onClose: () => void;
}) {
  const { language, speak } = useApp();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pressure, setPressure] = useState(65);
  const [erupting, setErupting] = useState(false);

  useEffect(() => {
    if (!volcano) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      color: string;
      r: number;
    }> = [];

    let raf = 0;
    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, w, h);

      // Crust layers
      ctx.fillStyle = "#451a03";
      ctx.fillRect(0, h * 0.72, w, h * 0.28);

      // Magma Chamber
      const chamberR = 34 + pressure * 0.22;
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.86, chamberR * 1.4, chamberR * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Volcano Cone
      ctx.fillStyle = "#57534e";
      ctx.beginPath();
      ctx.moveTo(w * 0.16, h * 0.72);
      ctx.lineTo(w * 0.45, h * 0.34);
      ctx.lineTo(w * 0.55, h * 0.34);
      ctx.lineTo(w * 0.84, h * 0.72);
      ctx.closePath();
      ctx.fill();

      // Central Magma Conduit
      ctx.fillStyle = erupting ? "#fb923c" : "#dc2626";
      ctx.fillRect(w * 0.485, h * 0.34, w * 0.03, h * 0.5);

      if (erupting) {
        for (let i = 0; i < 4; i++) {
          const isAsh = Math.random() > 0.55;
          particles.push({
            x: w / 2 + (Math.random() - 0.5) * 14,
            y: h * 0.34,
            vx: (Math.random() - 0.5) * (2.5 + pressure * 0.04),
            vy: -(3.2 + Math.random() * (pressure * 0.06)),
            life: 1,
            color: isAsh ? "#94a3b8" : Math.random() > 0.4 ? "#f97316" : "#facc15",
            r: isAsh ? 8 : 5,
          });
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12;
        p.life -= 0.016;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [volcano, pressure, erupting]);

  if (!volcano) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-sm">
      <div className="playful-card w-full max-w-xl p-5">
        <div className="mb-3 flex items-start justify-between">
          <div>
            <span className="rounded-full bg-orange-100 px-3 py-0.5 text-xs font-extrabold text-orange-800">
              {volcano.type} • {volcano.elevationM}m
            </span>
            <h3 className="mt-1 font-display text-2xl font-bold text-slate-900">
              🌋 {volcano.name} ({volcano.country})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold"
          >
            Close
          </button>
        </div>

        <p className="mb-3 text-sm font-semibold text-slate-700">
          {volcano.description[language]}
        </p>

        <canvas
          ref={canvasRef}
          width={520}
          height={280}
          className="w-full rounded-2xl border-2 border-slate-200"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1">
            <label className="flex justify-between text-xs font-bold text-slate-700">
              <span>Magma Chamber Pressure</span>
              <span>{pressure}%</span>
            </label>
            <input
              type="range"
              min={20}
              max={100}
              value={pressure}
              onChange={(e) => setPressure(Number(e.target.value))}
              className="w-full accent-orange-600"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !erupting;
              setErupting(next);
              if (next) {
                soundEffects.playVolcanoRumble();
                speak(
                  `${volcano.name} is erupting! Magma rises from the underground chamber and becomes glowing lava at the crater.`
                );
              }
            }}
            className="tactile-btn flex items-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-red-600 px-5 py-2.5 text-sm font-extrabold text-white"
          >
            <Flame className="h-4 w-4" />
            {erupting ? "Cool Down Volcano" : "Trigger Eruption!"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function GeographyPage() {
  const { language, speak, awardProgress } = useApp();
  const [layer, setLayer] = useState<GlobeLayer>("terrain");
  const [selectedHit, setSelectedHit] = useState<GeoLookupHit | null>({
    type: "country",
    id: "608",
    name: "Philippines",
    fact: COUNTRIES_DATA[0],
    lat: 12.88,
    lon: 121.77,
  });
  const [activeVolcano, setActiveVolcano] = useState<VolcanoSite | null>(null);
  const [summoned, setSummoned] = useState(true);
  const [pointerNorm, setPointerNorm] = useState<{ x: number; y: number } | null>(null);
  const [challengeMode, setChallengeMode] = useState(false);
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [challengeMsg, setChallengeMsg] = useState<string | null>(null);

  // Philippines centered roughly at start (lon 121.7 -> rotationY ≈ -0.68 rad)
  const rotationY = useRef(-0.68);
  const rotationX = useRef(0.2);
  const scaleRef = useRef(1.0);
  const spinVelocityRef = useRef(0);
  const lastDragPos = useRef<{ x: number; y: number } | null>(null);

  const challenge = GEO_CHALLENGES[challengeIdx % GEO_CHALLENGES.length];

  const handleSelectLocation = useCallback(
    (hit: GeoLookupHit) => {
      setSelectedHit(hit);
      if (hit.fact) {
        speak(`${hit.fact.name}. ${hit.fact.highlights[language]}`);
      } else if (hit.ocean) {
        speak(`${hit.ocean.name}. ${hit.ocean.fact[language]}`);
      } else {
        speak(`You pointed to ${hit.name}!`);
      }

      if (challengeMode) {
        if (
          (challenge.targetType === "country" && hit.id === challenge.targetId) ||
          (challenge.targetType === "ocean" && hit.id === challenge.targetId)
        ) {
          soundEffects.playSuccess();
          setChallengeMsg(`🎉 Correct! You found ${hit.name}! (+25 XP)`);
          void awardProgress({
            moduleId: "geography",
            lessonId: "geo-3d-earth",
            competencyCode: "AP4AAB-Ia-1",
            xpDelta: 25,
            scorePct: 100,
            completed: true,
            toastLabel: `Found ${hit.name}!`,
          });
          setTimeout(() => {
            setChallengeIdx((i) => i + 1);
            setChallengeMsg(null);
          }, 1800);
        } else {
          soundEffects.playGentleHint();
          setChallengeMsg(`Hint: ${challenge.hint[language]}`);
        }
      }
    },
    [awardProgress, challenge, challengeMode, language, speak]
  );

  const handleSelectVolcano = useCallback(
    (v: VolcanoSite) => {
      setActiveVolcano(v);
      speak(`${v.name} in ${v.country}. ${v.description[language]}`);
      if (challengeMode && challenge.targetType === "volcano" && v.id === challenge.targetId) {
        soundEffects.playSuccess();
        setChallengeMsg(`🌋 Awesome! You located ${v.name}! (+25 XP)`);
        void awardProgress({
          moduleId: "geography",
          lessonId: "geo-3d-earth",
          competencyCode: "S6ES-IVa-1",
          xpDelta: 25,
          toastLabel: `Explored ${v.name}!`,
        });
      }
    },
    [awardProgress, challenge, challengeMode, language, speak]
  );

  const handleFrame = useCallback((snap: GestureSnapshot) => {
    setPointerNorm(snap.cursor);

    if (snap.triggeredEvents.includes("TWO_HAND_PINCH")) {
      setSummoned(true);
    }
    if (snap.activeGesture === "HANDS_APART" || snap.activeGesture === "HANDS_CLOSER" || snap.twoHandScaleDelta !== 0) {
      scaleRef.current = Math.min(2.2, Math.max(0.58, scaleRef.current + snap.twoHandScaleDelta * 3.5));
    }
    if (snap.triggeredEvents.includes("HORIZONTAL_SWIPE") && snap.swipeDirection) {
      spinVelocityRef.current = snap.swipeDirection === "right" ? 3.2 : -3.2;
    }
    if (snap.triggeredEvents.includes("OPEN_PALM")) {
      rotationY.current = -0.68;
      rotationX.current = 0.2;
      scaleRef.current = 1.0;
      spinVelocityRef.current = 0;
    }

    // Single-hand pinch drag spins the Earth smoothly
    if (snap.isPinching && snap.cursor && snap.hands.length <= 1) {
      if (lastDragPos.current) {
        const dx = snap.cursor.x - lastDragPos.current.x;
        const dy = snap.cursor.y - lastDragPos.current.y;
        rotationY.current += dx * 4.2;
        rotationX.current += dy * 2.4;
      }
      lastDragPos.current = snap.cursor;
    } else {
      lastDragPos.current = null;
    }
  }, []);

  const focusCountry = (c: (typeof COUNTRIES_DATA)[number]) => {
    // Rotate globe to face target longitude & latitude
    rotationY.current = -((c.lon + 90) * Math.PI) / 180;
    rotationX.current = (c.lat * Math.PI) / 180 * 0.7;
    handleSelectLocation({
      type: "country",
      id: c.id,
      name: c.name,
      fact: c,
      lat: c.lat,
      lon: c.lon,
    });
  };

  return (
    <ModuleShell
      moduleId="geography"
      accentClass="border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-sky-50"
      icon="🌍"
      activeTopic={selectedHit?.id}
    >
      {/* Layer Switcher & Challenge Toggle */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 flex items-center gap-1 text-xs font-extrabold text-slate-600">
            <Layers className="h-4 w-4 text-emerald-600" /> Globe Layer:
          </span>
          {(
            [
              { id: "terrain", label: "🏔️ Terrain" },
              { id: "political", label: "🗺️ Political Borders" },
              { id: "climate", label: "☀️ Climate Zones" },
              { id: "population", label: "👥 Population" },
            ] as const
          ).map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLayer(l.id)}
              className={`rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                layer === l.id
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !challengeMode;
            setChallengeMode(next);
            setChallengeMsg(null);
            if (next) speak(challenge.prompt[language]);
          }}
          className={`tactile-btn flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold ${
            challengeMode
              ? "bg-amber-400 text-slate-950"
              : "border-2 border-emerald-300 bg-emerald-50 text-emerald-950"
          }`}
        >
          <Target className="h-4 w-4" />
          {challengeMode ? "Geography Challenge On" : "Start Country Hunt"}
        </button>
      </div>

      {challengeMode && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3">
          <div>
            <p className="text-xs font-extrabold uppercase text-amber-800">
              Globe Explorer Mission
            </p>
            <p className="font-display text-lg font-bold text-slate-900">
              {challenge.prompt[language]}
            </p>
            {challengeMsg && (
              <p className="mt-1 text-xs font-bold text-emerald-800">{challengeMsg}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setChallengeIdx((i) => i + 1);
              setChallengeMsg(null);
            }}
            className="rounded-xl border border-amber-400 bg-white px-3 py-1.5 text-xs font-bold"
          >
            Next Mission
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Gesture-Controlled 3D Earth */}
        <div className="lg:col-span-7">
          <VisionStage
            needs={{ hands: true, pose: false, face: false }}
            onFrame={handleFrame}
            heightClass="h-[470px]"
          >
            <div className="h-full w-full">
              <EarthCanvas
                layer={layer}
                highlightedCountryId={selectedHit?.type === "country" ? selectedHit.id : null}
                rotationYRef={rotationY}
                rotationXRef={rotationX}
                scaleRef={scaleRef}
                spinVelocityRef={spinVelocityRef}
                summoned={summoned}
                pointerNorm={pointerNorm}
                onSelectLocation={handleSelectLocation}
                onSelectVolcano={handleSelectVolcano}
              />
            </div>
          </VisionStage>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => (scaleRef.current = Math.min(2.2, scaleRef.current + 0.25))}
              className="flex items-center gap-1 rounded-xl border-2 border-slate-200 bg-white px-3 py-1.5 text-xs font-bold"
            >
              <ZoomIn className="h-4 w-4" /> Zoom In
            </button>
            <button
              type="button"
              onClick={() => (scaleRef.current = Math.max(0.6, scaleRef.current - 0.25))}
              className="flex items-center gap-1 rounded-xl border-2 border-slate-200 bg-white px-3 py-1.5 text-xs font-bold"
            >
              <ZoomOut className="h-4 w-4" /> Zoom Out
            </button>
            <button
              type="button"
              onClick={() => {
                rotationY.current = -0.68;
                rotationX.current = 0.2;
                scaleRef.current = 1.0;
              }}
              className="flex items-center gap-1 rounded-xl border-2 border-slate-200 bg-white px-3 py-1.5 text-xs font-bold"
            >
              <RotateCcw className="h-4 w-4" /> Center Philippines
            </button>
          </div>
        </div>

        {/* Right: Country / Ocean / Volcano Inspector */}
        <div className="space-y-4 lg:col-span-5">
          {selectedHit && (
            <div className="playful-card border-2 border-emerald-200 p-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-extrabold uppercase text-emerald-800">
                    {selectedHit.type} • {selectedHit.lat}°, {selectedHit.lon}°
                  </span>
                  <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
                    {selectedHit.fact?.flagEmoji ?? "🌊"}{" "}
                    {selectedHit.fact
                      ? language === "fil"
                        ? selectedHit.fact.nameFil
                        : selectedHit.fact.name
                      : selectedHit.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    speak(
                      selectedHit.fact
                        ? `${selectedHit.fact.name}. ${selectedHit.fact.highlights[language]}`
                        : selectedHit.ocean
                        ? selectedHit.ocean.fact[language]
                        : selectedHit.name
                    )
                  }
                  className="rounded-xl bg-emerald-100 p-2 text-emerald-700"
                >
                  <Volume2 className="h-5 w-5" />
                </button>
              </div>

              {selectedHit.fact ? (
                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <span className="font-bold text-slate-500">Capital:</span>{" "}
                      <strong className="text-slate-900">{selectedHit.fact.capital}</strong>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <span className="font-bold text-slate-500">Population:</span>{" "}
                      <strong className="text-slate-900">{selectedHit.fact.population}</strong>
                    </div>
                  </div>
                  <p className="rounded-2xl bg-emerald-50/70 p-3 font-semibold text-slate-800">
                    {selectedHit.fact.highlights[language]}
                  </p>
                  <p className="rounded-2xl bg-amber-50 p-3 text-xs font-bold text-amber-950">
                    ✨ Culture Spotlight: {selectedHit.fact.culturalFact[language]}
                  </p>
                </div>
              ) : selectedHit.ocean ? (
                <p className="mt-3 rounded-2xl bg-sky-50 p-3 text-sm font-semibold text-sky-950">
                  {selectedHit.ocean.fact[language]}
                </p>
              ) : (
                <p className="mt-3 text-sm font-semibold text-slate-600">
                  You selected {selectedHit.name}! Try clicking the Philippines, Brazil, Egypt, or a glowing orange volcano pin!
                </p>
              )}
            </div>
          )}

          {/* Quick Jump Countries & Volcano Simulator Triggers */}
          <div className="playful-card p-4">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase text-slate-500">
              <Globe2 className="h-4 w-4 text-emerald-600" /> Quick Jump Destinations
            </p>
            <div className="flex flex-wrap gap-1.5">
              {COUNTRIES_DATA.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => focusCountry(c)}
                  className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold ${
                    selectedHit?.id === c.id
                      ? "border-emerald-500 bg-emerald-100 text-emerald-950"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  {c.flagEmoji} {c.name}
                </button>
              ))}
            </div>

            <p className="mb-2 mt-4 flex items-center gap-1.5 text-xs font-extrabold uppercase text-slate-500">
              <Flame className="h-4 w-4 text-orange-600" /> Interactive Volcano Eruptions
            </p>
            <div className="grid grid-cols-2 gap-2">
              {VOLCANO_SITES.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => handleSelectVolcano(v)}
                  className="rounded-xl border-2 border-orange-200 bg-orange-50 px-3 py-2 text-left text-xs font-extrabold text-orange-950 hover:bg-orange-100"
                >
                  🌋 {v.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <VolcanoEruptionModal
        volcano={activeVolcano}
        onClose={() => setActiveVolcano(null)}
      />
    </ModuleShell>
  );
}
