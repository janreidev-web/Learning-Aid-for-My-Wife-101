"use client";

import React, { useCallback, useRef, useState } from "react";
import { Activity, CheckCircle2, Sparkles, Target, Volume2 } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { useApp } from "@/components/providers/AppProvider";
import { VisionStage } from "@/components/vision/VisionStage";
import {
  ANATOMY_ORGANS,
  BODY_SYSTEMS,
  type AnatomyOrganInfo,
  type BodySystemId,
} from "@/content/anatomy-data";
import { soundEffects } from "@/engines/audio/SoundEffects";
import type { VisionFrameResult } from "@/engines/cv/types";
import type { GestureSnapshot } from "@/engines/gesture/types";
import {
  drawAnatomyOverlay,
  evaluateAnatomyInteraction,
} from "@/engines/rendering/AnatomyOverlay";

export default function AnatomyPage() {
  const { user, language, speak, awardProgress } = useApp();
  const [activeLayer, setActiveLayer] = useState<BodySystemId>("all");
  const [selectedOrgan, setSelectedOrgan] = useState<AnatomyOrganInfo>(ANATOMY_ORGANS[2]); // Heart default
  const [elbowAngle, setElbowAngle] = useState<number | null>(null);
  const [handOpenPct, setHandOpenPct] = useState<number | null>(null);
  const [challengeMode, setChallengeMode] = useState(false);
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [challengeFeedback, setChallengeFeedback] = useState<string | null>(null);

  const lastDetectedRef = useRef<{ id: string; at: number }>({ id: "", at: 0 });
  const discoveredRef = useRef<Set<string>>(new Set(["heart"]));

  const challengeTarget = ANATOMY_ORGANS[challengeIdx % ANATOMY_ORGANS.length];

  const selectOrgan = useCallback(
    (organ: AnatomyOrganInfo, fromCamera = false) => {
      setSelectedOrgan(organ);
      const fn =
        user.grade_level <= 3 ? organ.functionSimple[language] : organ.functionDetailed[language];
      speak(`${organ.name[language]}. ${fn}`);

      if (!discoveredRef.current.has(organ.id)) {
        discoveredRef.current.add(organ.id);
        void awardProgress({
          moduleId: "anatomy",
          lessonId: "anatomy-body-systems",
          competencyCode: "S4LT-IIa-b-1",
          xpDelta: 15,
          toastLabel: `Discovered ${organ.name.en}!`,
        });
      }

      if (challengeMode && organ.id === challengeTarget.id) {
        soundEffects.playSuccess();
        setChallengeFeedback(
          language === "fil"
            ? `Tama! Natukoy mo ang ${organ.name.fil}! (+25 XP)`
            : `Spot on! You identified ${organ.name.en}! (+25 XP)`
        );
        void awardProgress({
          moduleId: "anatomy",
          lessonId: "anatomy-body-systems",
          competencyCode: "S4LT-IIa-b-1",
          xpDelta: 25,
          scorePct: 100,
          completed: true,
          toastLabel: "Anatomy Challenge Solved!",
        });
        setTimeout(() => {
          setChallengeIdx((i) => i + 1);
          setChallengeFeedback(null);
        }, 1800);
      } else if (!fromCamera && challengeMode) {
        soundEffects.playGentleHint();
        setChallengeFeedback(
          language === "fil"
            ? `Malapit na! Subukan ang: ${challengeTarget.gestureHint.fil}`
            : `Keep exploring! Clue: ${challengeTarget.gestureHint.en}`
        );
      }
    },
    [awardProgress, challengeMode, challengeTarget, language, speak, user.grade_level]
  );

  const handleVisionFrame = useCallback(
    (snapshot: GestureSnapshot, frame: VisionFrameResult | null) => {
      if (!frame) return;
      const evalRes = evaluateAnatomyInteraction({
        poseLandmarks: frame.poseLandmarks,
        faceLandmarks: frame.faceLandmarks,
        hands: snapshot.hands,
      });

      setElbowAngle(evalRes.elbowBentAngleDeg);
      setHandOpenPct(evalRes.handOpennessPct);

      const now = performance.now();
      if (evalRes.detectedOrgan) {
        const hitId = evalRes.detectedOrgan.id;
        if (
          lastDetectedRef.current.id !== hitId ||
          now - lastDetectedRef.current.at > 2600
        ) {
          lastDetectedRef.current = { id: hitId, at: now };
          selectOrgan(evalRes.detectedOrgan, true);
        }
      }
    },
    [selectOrgan]
  );

  const handleDrawOverlay = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      snapshot: GestureSnapshot | null,
      frame: VisionFrameResult | null
    ) => {
      if (!frame) return;
      drawAnatomyOverlay(ctx, width, height, {
        poseLandmarks: frame.poseLandmarks,
        faceLandmarks: frame.faceLandmarks,
        hands: snapshot?.hands ?? [],
        activeLayer,
        highlightedOrgan: selectedOrgan.id,
        timeMs: performance.now(),
      });
    },
    [activeLayer, selectedOrgan.id]
  );

  const activeFunc =
    user.grade_level <= 3
      ? selectedOrgan.functionSimple[language]
      : selectedOrgan.functionDetailed[language];

  return (
    <ModuleShell
      moduleId="anatomy"
      accentClass="border-rose-200 bg-gradient-to-r from-rose-50 via-white to-orange-50"
      icon="🫀"
      activeTopic={selectedOrgan.id}
    >
      {/* Anatomical System Layer Tabs */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {BODY_SYSTEMS.map((sys) => (
            <button
              key={sys.id}
              type="button"
              onClick={() => {
                setActiveLayer(sys.id);
                speak(sys.summary[language]);
              }}
              className={`rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                activeLayer === sys.id
                  ? "border-rose-500 bg-rose-500 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {sys.name[language]}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !challengeMode;
            setChallengeMode(next);
            setChallengeFeedback(null);
            if (next) speak(challengeTarget.challengePrompt[language]);
          }}
          className={`tactile-btn flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold ${
            challengeMode
              ? "bg-amber-400 text-slate-950"
              : "border-2 border-indigo-200 bg-indigo-50 text-indigo-900"
          }`}
        >
          <Target className="h-4 w-4" />
          {challengeMode ? "Challenge Active" : "Start Gesture Challenge"}
        </button>
      </div>

      {/* Challenge Prompt Banner */}
      {challengeMode && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-amber-800">
              Anatomy Challenge
            </p>
            <p className="font-display text-lg font-bold text-slate-900">
              {challengeTarget.challengePrompt[language]}
            </p>
            {challengeFeedback && (
              <p className="mt-1 flex items-center gap-1 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {challengeFeedback}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setChallengeIdx((i) => i + 1)}
            className="rounded-xl border border-amber-400 bg-white px-3 py-1.5 text-xs font-bold text-amber-900"
          >
            Skip Question
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Camera AR Stage + Interactive Fallback Silhouette */}
        <div className="lg:col-span-7">
          <VisionStage
            needs={{ hands: true, pose: true, face: true }}
            onFrame={handleVisionFrame}
            onDrawOverlay={handleDrawOverlay}
            heightClass="h-[460px]"
          >
            {/* Interactive Body Silhouette overlay visible cleanly when webcam is off */}
            <div className="pointer-events-none flex h-full w-full items-center justify-center">
              <svg
                viewBox="0 0 260 380"
                className="pointer-events-auto h-[88%] max-w-full opacity-90 drop-shadow-lg"
                aria-label="Interactive Human Anatomy Diagram"
              >
                {/* Head & Body Silhouette */}
                <circle cx="130" cy="54" r="34" fill="#1e293b" stroke="#64748b" strokeWidth="2.5" />
                <rect x="82" y="96" width="96" height="150" rx="28" fill="#1e293b" stroke="#64748b" strokeWidth="2.5" />
                {/* Left & Right Arms with Elbow Bend visual */}
                <path d="M82 112 L42 162 L62 212" fill="none" stroke="#334155" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M178 112 L218 162 L198 212" fill="none" stroke="#334155" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
                {/* Spine Line */}
                {(activeLayer === "all" || activeLayer === "skeletal" || activeLayer === "nervous") && (
                  <line
                    x1="130"
                    y1="88"
                    x2="130"
                    y2="238"
                    stroke="#818cf8"
                    strokeWidth="6"
                    strokeDasharray="6 5"
                    className="cursor-pointer"
                    onClick={() => selectOrgan(ANATOMY_ORGANS.find((o) => o.id === "spine")!)}
                  />
                )}
                {/* Temple / Brain */}
                {(activeLayer === "all" || activeLayer === "nervous") && (
                  <ellipse
                    cx="130"
                    cy="42"
                    rx="24"
                    ry="14"
                    fill={selectedOrgan.id === "temple" ? "#c084fc" : "#a855f7"}
                    opacity="0.85"
                    className="cursor-pointer transition hover:opacity-100"
                    onClick={() => selectOrgan(ANATOMY_ORGANS.find((o) => o.id === "temple")!)}
                  />
                )}
                {/* Nose */}
                {(activeLayer === "all" || activeLayer === "respiratory") && (
                  <circle
                    cx="130"
                    cy="60"
                    r="6.5"
                    fill="#38bdf8"
                    className="cursor-pointer"
                    onClick={() => selectOrgan(ANATOMY_ORGANS.find((o) => o.id === "nose")!)}
                  />
                )}
                {/* Lungs */}
                {(activeLayer === "all" || activeLayer === "respiratory") && (
                  <g
                    className="cursor-pointer"
                    onClick={() => selectOrgan(ANATOMY_ORGANS.find((o) => o.id === "lungs")!)}
                  >
                    <ellipse cx="108" cy="140" rx="18" ry="26" fill="#38bdf8" opacity="0.72" />
                    <ellipse cx="152" cy="140" rx="18" ry="26" fill="#38bdf8" opacity="0.72" />
                  </g>
                )}
                {/* Heart */}
                {(activeLayer === "all" || activeLayer === "circulatory") && (
                  <circle
                    cx="140"
                    cy="145"
                    r={selectedOrgan.id === "heart" ? 16 : 13}
                    fill="#ef4444"
                    stroke="#ffffff"
                    strokeWidth="2"
                    className="cursor-pointer animate-pulse"
                    onClick={() => selectOrgan(ANATOMY_ORGANS.find((o) => o.id === "heart")!)}
                  />
                )}
                {/* Stomach */}
                {(activeLayer === "all" || activeLayer === "digestive") && (
                  <ellipse
                    cx="136"
                    cy="196"
                    rx="24"
                    ry="17"
                    transform="rotate(-15 136 196)"
                    fill="#f59e0b"
                    opacity="0.85"
                    className="cursor-pointer"
                    onClick={() => selectOrgan(ANATOMY_ORGANS.find((o) => o.id === "stomach")!)}
                  />
                )}
                {/* Elbow Joint */}
                {(activeLayer === "all" || activeLayer === "muscular" || activeLayer === "skeletal") && (
                  <circle
                    cx="44"
                    cy="162"
                    r="11"
                    fill="#fb7185"
                    stroke="#fff"
                    strokeWidth="2"
                    className="cursor-pointer"
                    onClick={() => selectOrgan(ANATOMY_ORGANS.find((o) => o.id === "elbow")!)}
                  />
                )}
                {/* Hand Bones */}
                {(activeLayer === "all" || activeLayer === "skeletal" || activeLayer === "muscular") && (
                  <circle
                    cx="198"
                    cy="214"
                    r="12"
                    fill="#10b981"
                    stroke="#fff"
                    strokeWidth="2"
                    className="cursor-pointer"
                    onClick={() => selectOrgan(ANATOMY_ORGANS.find((o) => o.id === "hand")!)}
                  />
                )}
              </svg>
            </div>
          </VisionStage>

          {/* Live Kinematic Telemetry */}
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="playful-card flex items-center justify-between px-4 py-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase text-slate-500">
                  Elbow Flex Angle
                </p>
                <p className="font-display text-lg font-bold text-rose-600">
                  {elbowAngle !== null ? `${elbowAngle}°` : "Stand in view"}
                </p>
              </div>
              <Activity className="h-5 w-5 text-rose-500" />
            </div>
            <div className="playful-card flex items-center justify-between px-4 py-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase text-slate-500">
                  Hand Openness
                </p>
                <p className="font-display text-lg font-bold text-emerald-600">
                  {handOpenPct !== null ? `${handOpenPct}%` : "Show hand"}
                </p>
              </div>
              <Sparkles className="h-5 w-5 text-emerald-500" />
            </div>
          </div>
        </div>

        {/* Right: Anatomical Fact Card & Quick Organ Buttons */}
        <div className="space-y-4 lg:col-span-5">
          <div className="playful-card border-2 border-rose-200 p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className="inline-block rounded-full px-3 py-0.5 text-xs font-extrabold uppercase text-white"
                  style={{ backgroundColor: selectedOrgan.color }}
                >
                  {selectedOrgan.system} system
                </span>
                <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
                  {selectedOrgan.name[language]}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => speak(`${selectedOrgan.name[language]}. ${activeFunc}`)}
                className="rounded-xl bg-rose-100 p-2.5 text-rose-700 hover:bg-rose-200"
                aria-label="Read organ details aloud"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-xs font-extrabold uppercase text-slate-500">What is it?</p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {selectedOrgan.definition[language]}
                </p>
              </div>
              <div className="rounded-2xl bg-sky-50 p-3">
                <p className="text-xs font-extrabold uppercase text-sky-800">
                  How does it help you? (Grade {user.grade_level})
                </p>
                <p className="mt-0.5 font-semibold text-slate-800">{activeFunc}</p>
              </div>
              <div className="rounded-2xl bg-amber-50 p-3">
                <p className="text-xs font-extrabold uppercase text-amber-800">Fun Fact!</p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {selectedOrgan.funFact[language]}
                </p>
              </div>
              <p className="text-xs font-bold text-slate-500">
                ✋ Gesture Cue: {selectedOrgan.gestureHint[language]}
              </p>
            </div>
          </div>

          {/* Clickable Organ Selector (Accessible fallback & quick jump) */}
          <div className="playful-card p-4">
            <p className="mb-2.5 text-xs font-extrabold uppercase text-slate-500">
              Tap or Point to Inspect Any Body Part
            </p>
            <div className="grid grid-cols-2 gap-2">
              {ANATOMY_ORGANS.map((organ) => (
                <button
                  key={organ.id}
                  type="button"
                  onClick={() => selectOrgan(organ)}
                  className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-extrabold transition ${
                    selectedOrgan.id === organ.id
                      ? "border-rose-500 bg-rose-50 text-rose-950"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {organ.name[language]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ModuleShell>
  );
}
