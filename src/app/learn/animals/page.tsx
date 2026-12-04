"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, Eraser, Play, Save, Sparkles, Volume2 } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { useApp } from "@/components/providers/AppProvider";
import { VisionStage } from "@/components/vision/VisionStage";
import { ANIMAL_IDS, ANIMAL_PROFILES, type AnimalProfile } from "@/content/animals-data";
import {
  animalSketchService,
  type AnimalRecognitionResult,
} from "@/engines/ai/AnimalSketchService";
import type { StrokePoint } from "@/engines/ai/MathOCRService";
import { soundEffects } from "@/engines/audio/SoundEffects";
import type { GestureSnapshot } from "@/engines/gesture/types";

type AnimalTab = "draw" | "sounds" | "foodchain";

export default function AnimalsPage() {
  const { user, language, speak, awardProgress } = useApp();
  const [tab, setTab] = useState<AnimalTab>("draw");
  const [strokes, setStrokes] = useState<StrokePoint[][]>([]);
  const strokesRef = useRef<StrokePoint[][]>([]);
  const activeStrokeRef = useRef<StrokePoint[] | null>(null);
  const wasPinchingRef = useRef(false);

  const [recognition, setRecognition] = useState<AnimalRecognitionResult | null>(null);
  const [confirmedAnimal, setConfirmedAnimal] = useState<AnimalProfile | null>(null);
  const [preservedSnapshotUrl, setPreservedSnapshotUrl] = useState<string | null>(null);
  const [lifeStageIdx, setLifeStageIdx] = useState(3);
  const [busy, setBusy] = useState(false);

  // Sound Guessing Game
  const [soundTarget, setSoundTarget] = useState<string>("lion");
  const [soundGuessResult, setSoundGuessResult] = useState<string | null>(null);

  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const preservedImgRef = useRef<HTMLImageElement | null>(null);
  const stageAspectRef = useRef(1.65);

  useEffect(() => {
    void animalSketchService.ensureLoaded();
  }, []);

  const clearDrawing = useCallback(() => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokes([]);
    setRecognition(null);
    setConfirmedAnimal(null);
    setPreservedSnapshotUrl(null);
    preservedImgRef.current = null;
  }, []);

  const renderPreservedDrawingDataUrl = (allStrokes: StrokePoint[][]): string => {
    const c = document.createElement("canvas");
    c.width = 240;
    c.height = 240;
    const ctx = c.getContext("2d")!;
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    const aspect = stageAspectRef.current;
    for (const s of allStrokes) {
      for (const p of s) {
        const px = p.x * aspect;
        minX = Math.min(minX, px);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, px);
        maxY = Math.max(maxY, p.y);
      }
    }
    const w = Math.max(maxX - minX, 0.01);
    const h = Math.max(maxY - minY, 0.01);
    const scale = 180 / Math.max(w, h);
    const ox = (240 - w * scale) / 2 - minX * scale;
    const oy = (240 - h * scale) / 2 - minY * scale;

    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of allStrokes) {
      if (s.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(s[0].x * aspect * scale + ox, s[0].y * scale + oy);
      for (let i = 1; i < s.length; i++) {
        ctx.lineTo(s[i].x * aspect * scale + ox, s[i].y * scale + oy);
      }
      ctx.stroke();
    }
    return c.toDataURL("image/png");
  };

  const activateAnimal = useCallback(
    (animalKey: string, conf = 0.9, dataUrl?: string) => {
      const profile = ANIMAL_PROFILES[animalKey];
      if (!profile) return;
      setConfirmedAnimal(profile);
      setLifeStageIdx(profile.lifeCycle ? profile.lifeCycle.length - 1 : 0);
      soundEffects.playAnimalCall(profile.id);
      speak(
        `${profile.name[language]}! ${profile.habitat[language]}. ${profile.characteristics[language]}`
      );
      if (dataUrl) {
        const img = new Image();
        img.src = dataUrl;
        img.onload = () => {
          preservedImgRef.current = img;
        };
      }
      void awardProgress({
        moduleId: "animals",
        lessonId: "animals-sketch-alive",
        competencyCode: "S3LT-IIc-d-3",
        xpDelta: 25,
        scorePct: Math.round(conf * 100),
        completed: true,
        toastLabel: `Animated a ${profile.name.en}!`,
      });
    },
    [awardProgress, language, speak]
  );

  const classifyCurrentSketch = useCallback(async () => {
    const current = strokesRef.current;
    if (current.length === 0) return;
    setBusy(true);
    try {
      const dataUrl = renderPreservedDrawingDataUrl(current);
      setPreservedSnapshotUrl(dataUrl);
      const res = await animalSketchService.classifyDrawing(current, stageAspectRef.current);
      setRecognition(res);
      if (!res.needsConfirmation && ANIMAL_PROFILES[res.topLabel]) {
        activateAnimal(res.topLabel, res.topConfidence, dataUrl);
      } else {
        speak(
          language === "fil"
            ? `Ang hula ko ay ${res.topLabel}. Pindutin upang kumpirmahin!`
            : `Did you draw a ${res.topLabel}? Give a Thumbs Up or tap your animal to confirm!`
        );
      }
    } finally {
      setBusy(false);
    }
  }, [activateAnimal, language, speak]);

  const handleFrame = useCallback(
    (snap: GestureSnapshot) => {
      if (snap.triggeredEvents.includes("OPEN_PALM")) {
        clearDrawing();
      }
      if (snap.triggeredEvents.includes("THUMBS_UP")) {
        if (recognition?.needsConfirmation && recognition.topLabel !== "unknown") {
          activateAnimal(
            recognition.topLabel,
            recognition.topConfidence,
            preservedSnapshotUrl ?? undefined
          );
          setRecognition(null);
        } else if (strokesRef.current.length > 0 && !confirmedAnimal) {
          void classifyCurrentSketch();
        }
      }

      if (tab === "draw" && !confirmedAnimal) {
        if (snap.isPinching && snap.cursor) {
          if (!wasPinchingRef.current || !activeStrokeRef.current) {
            const ns: StrokePoint[] = [{ x: snap.cursor.x, y: snap.cursor.y }];
            activeStrokeRef.current = ns;
            strokesRef.current = [...strokesRef.current, ns];
          } else {
            const last = activeStrokeRef.current[activeStrokeRef.current.length - 1];
            if (!last || Math.hypot(snap.cursor.x - last.x, snap.cursor.y - last.y) > 0.004) {
              activeStrokeRef.current.push({ x: snap.cursor.x, y: snap.cursor.y });
            }
          }
          wasPinchingRef.current = true;
          setStrokes([...strokesRef.current]);
        } else if (wasPinchingRef.current) {
          wasPinchingRef.current = false;
          activeStrokeRef.current = null;
        }
      }
    },
    [activateAnimal, classifyCurrentSketch, clearDrawing, confirmedAnimal, preservedSnapshotUrl, recognition, tab]
  );

  const handleDrawOverlay = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      if (tab !== "draw" || confirmedAnimal) return;
      ctx.save();
      ctx.strokeStyle = "#FB923C";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const s of strokesRef.current) {
        if (s.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(s[0].x * width, s[0].y * height);
        for (let i = 1; i < s.length; i++) {
          ctx.lineTo(s[i].x * width, s[i].y * height);
        }
        ctx.stroke();
      }
      ctx.restore();
    },
    [confirmedAnimal, tab]
  );

  // Live animated habitat canvas preserving the student's actual drawing!
  useEffect(() => {
    if (!confirmedAnimal) return;
    const canvas = stageCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();

    const loop = (now: number) => {
      const t = (now - start) / 1000;
      const w = canvas.width;
      const h = canvas.height;

      // Habitat background theme
      const theme = confirmedAnimal.habitatTheme;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      if (theme === "underwater" || theme === "ocean") {
        grad.addColorStop(0, "#0284c7");
        grad.addColorStop(1, "#0f172a");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        // Rising bubbles
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        for (let b = 0; b < 8; b++) {
          const bx = ((b * 73 + t * 20) % w);
          const by = h - ((t * (35 + b * 7) + b * 40) % h);
          ctx.beginPath();
          ctx.arc(bx, by, 5 + (b % 3) * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (theme === "savannah") {
        grad.addColorStop(0, "#fde68a");
        grad.addColorStop(0.65, "#fdba74");
        grad.addColorStop(1, "#ca8a04");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#854d0e";
        ctx.fillRect(0, h * 0.78, w, h * 0.22);
      } else if (theme === "pond") {
        grad.addColorStop(0, "#bae6fd");
        grad.addColorStop(0.6, "#86efac");
        grad.addColorStop(1, "#0ea5e9");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#16a34a";
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.78, 90, 20, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        grad.addColorStop(0, "#7dd3fc");
        grad.addColorStop(0.7, "#dcfce7");
        grad.addColorStop(1, "#4ade80");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Compute species-specific locomotion transform
      let dx = w * 0.5;
      let dy = h * 0.55;
      let rot = 0;
      let sx = 1;
      let sy = 1;

      if (confirmedAnimal.animationStyle === "fly") {
        dx = ((t * 95) % (w + 160)) - 80;
        dy = h * 0.36 + Math.sin(t * 4.5) * 26;
        sy = 0.85 + Math.sin(t * 9) * 0.2;
      } else if (confirmedAnimal.animationStyle === "swim") {
        dx = w * 0.5 + Math.sin(t * 1.4) * (w * 0.22);
        dy = h * 0.52 + Math.cos(t * 2.6) * 20;
        rot = Math.sin(t * 4) * 0.08;
      } else if (confirmedAnimal.animationStyle === "flutter") {
        dx = w * 0.5 + Math.sin(t * 1.8) * 90;
        dy = h * 0.45 + Math.sin(t * 3.6) * 28;
        sx = 0.78 + Math.abs(Math.sin(t * 8)) * 0.3;
      } else if (confirmedAnimal.animationStyle === "hop") {
        const hop = Math.abs(Math.sin(t * 2.5));
        dy = h * 0.65 - hop * 78;
        sy = 0.9 + hop * 0.16;
      } else {
        // prowl / stomp / glide
        dx = w * 0.5 + Math.sin(t * 1.6) * 65;
        dy = h * 0.62 - Math.abs(Math.sin(t * 3.2)) * 14;
      }

      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(rot);
      ctx.scale(sx, sy);

      // Draw student's preserved drawing sticker card if available
      if (preservedImgRef.current) {
        ctx.fillStyle = "rgba(255,255,255,0.82)";
        ctx.beginPath();
        ctx.roundRect(-78, -78, 156, 156, 28);
        ctx.fill();
        ctx.drawImage(preservedImgRef.current, -70, -70, 140, 140);
      }
      ctx.font = "44px serif";
      ctx.textAlign = "center";
      ctx.fillText(confirmedAnimal.emoji, 58, -52);
      ctx.restore();

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [confirmedAnimal]);

  const handleSaveToGallery = async () => {
    if (!confirmedAnimal || !preservedSnapshotUrl) return;
    await fetch("/api/artworks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: user.id,
        kind: "animal_drawing",
        title: `${confirmedAnimal.name.en} Sketch`,
        recognizedLabel: confirmedAnimal.id,
        confidence: recognition?.topConfidence ?? 0.9,
        imageDataUrl: preservedSnapshotUrl,
      }),
    });
    soundEffects.playSuccess();
    speak("Saved your animal creation to your gallery!");
  };

  return (
    <ModuleShell
      moduleId="animals"
      accentClass="border-amber-200 bg-gradient-to-r from-amber-50 via-white to-orange-50"
      icon="🦁"
      activeTopic={confirmedAnimal?.id}
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { id: "draw", label: "✏️ Draw & Animate Animal" },
          { id: "sounds", label: "🔊 Animal Sound Guess" },
          { id: "foodchain", label: "🌿 Food Chain Explorer" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as AnimalTab)}
            className={`rounded-2xl border-2 px-4 py-2 text-xs font-extrabold ${
              tab === t.id
                ? "border-orange-500 bg-orange-500 text-white"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "draw" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {!confirmedAnimal ? (
              <>
                <VisionStage
                  needs={{ hands: true, pose: false, face: false }}
                  onFrame={handleFrame}
                  onDrawOverlay={handleDrawOverlay}
                  onAspectChange={(a) => {
                    stageAspectRef.current = a;
                  }}
                  heightClass="h-[440px]"
                >
                  {strokes.length === 0 && (
                    <div className="pointer-events-none flex h-full flex-col items-center justify-center px-6 text-center text-white/90">
                      <p className="font-display text-2xl font-bold">
                        Draw a Lion, Bird, Fish, Butterfly, or Frog!
                      </p>
                      <p className="mt-1 text-xs font-semibold text-amber-200">
                        Supported by QuickDraw CNN: Lion, Bird, Fish, Butterfly, Frog, Cat, Elephant, Turtle
                      </p>
                    </div>
                  )}
                </VisionStage>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy || strokes.length === 0}
                    onClick={() => void classifyCurrentSketch()}
                    className="tactile-btn flex items-center gap-2 rounded-2xl bg-orange-500 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-orange-600 disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4" />
                    {busy ? "Recognizing Sketch..." : "Bring My Drawing to Life!"}
                  </button>
                  <button
                    type="button"
                    onClick={clearDrawing}
                    className="flex items-center gap-1.5 rounded-2xl border-2 border-slate-200 bg-white px-4 py-2.5 text-sm font-bold"
                  >
                    <Eraser className="h-4 w-4" /> Draw New
                  </button>
                </div>
              </>
            ) : (
              /* Animated Habitat Stage preserving student's drawing */
              <div className="playful-card overflow-hidden border-2 border-orange-300">
                <canvas
                  ref={stageCanvasRef}
                  width={680}
                  height={400}
                  className="w-full"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => soundEffects.playAnimalCall(confirmedAnimal.id)}
                      className="tactile-btn flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950"
                    >
                      <Volume2 className="h-4 w-4" /> Play Animal Sound
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSaveToGallery()}
                      className="flex items-center gap-1.5 rounded-xl border-2 border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-900"
                    >
                      <Save className="h-4 w-4" /> Save Drawing
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={clearDrawing}
                    className="rounded-xl border-2 border-slate-200 px-3 py-2 text-xs font-bold"
                  >
                    Draw Another Animal
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4 lg:col-span-5">
            {/* Low-Confidence Confirmation Prompt */}
            {recognition?.needsConfirmation && !confirmedAnimal && (
              <div className="playful-card border-2 border-amber-400 bg-amber-50 p-4">
                <p className="font-display text-lg font-bold text-slate-900">
                  🤔 Did you draw a {recognition.topLabel}?
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  AI confidence is {Math.round(recognition.topConfidence * 100)}%. Give a 👍 Thumbs Up or tap the animal you meant:
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {recognition.candidates.map((cand) => (
                    <button
                      key={cand.label}
                      type="button"
                      onClick={() => {
                        activateAnimal(
                          cand.label,
                          cand.confidence,
                          preservedSnapshotUrl ?? undefined
                        );
                        setRecognition(null);
                      }}
                      className="tactile-btn flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-slate-900"
                    >
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      {ANIMAL_PROFILES[cand.label]?.emoji} {cand.label} (
                      {Math.round(cand.confidence * 100)}%)
                    </button>
                  ))}
                </div>
              </div>
            )}

            {confirmedAnimal ? (
              <div className="playful-card border-2 border-orange-200 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="rounded-full bg-orange-100 px-3 py-0.5 text-xs font-extrabold text-orange-800">
                      {confirmedAnimal.classification[language]}
                    </span>
                    <h2 className="mt-1.5 font-display text-2xl font-bold text-slate-900">
                      {confirmedAnimal.emoji} {confirmedAnimal.name[language]}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      speak(
                        `${confirmedAnimal.name[language]}. ${confirmedAnimal.characteristics[language]}`
                      )
                    }
                    className="rounded-xl bg-orange-100 p-2 text-orange-700"
                  >
                    <Volume2 className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-4 space-y-2.5 text-xs sm:text-sm">
                  <div className="rounded-xl bg-emerald-50 p-3 font-semibold text-emerald-950">
                    <strong>Habitat:</strong> {confirmedAnimal.habitat[language]}
                  </div>
                  <div className="rounded-xl bg-amber-50 p-3 font-semibold text-amber-950">
                    <strong>Diet:</strong> {confirmedAnimal.diet[language]}
                  </div>
                  <p className="rounded-xl bg-slate-50 p-3 font-semibold text-slate-700">
                    {confirmedAnimal.characteristics[language]}
                  </p>
                  <p className="rounded-xl bg-sky-50 p-3 text-xs font-bold text-sky-900">
                    🌟 {confirmedAnimal.funFact[language]}
                  </p>
                </div>

                {/* Metamorphosis Life Cycle Interactive Explorer for Butterfly & Frog */}
                {confirmedAnimal.lifeCycle && (
                  <div className="mt-4 rounded-2xl border-2 border-purple-200 bg-purple-50/70 p-3">
                    <p className="mb-2 text-xs font-extrabold uppercase text-purple-900">
                      Metamorphosis Life Cycle
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {confirmedAnimal.lifeCycle.map((st, idx) => (
                        <button
                          key={st.stage}
                          type="button"
                          onClick={() => {
                            setLifeStageIdx(idx);
                            speak(st.description[language]);
                          }}
                          className={`rounded-xl border p-2 text-center text-xs font-bold ${
                            lifeStageIdx === idx
                              ? "border-purple-600 bg-purple-600 text-white"
                              : "border-purple-200 bg-white text-slate-800"
                          }`}
                        >
                          <div className="text-lg">{st.emoji}</div>
                          <div className="mt-0.5 truncate text-[10px]">
                            {language === "fil" ? st.stageFil : st.stage}
                          </div>
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 text-xs font-semibold text-purple-950">
                      {confirmedAnimal.lifeCycle[lifeStageIdx]?.description[language]}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="playful-card p-5">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  8 Supported Animals
                </h2>
                <p className="mt-1 text-xs font-semibold text-slate-600">
                  Draw any of these on the canvas—or click one to preview its animated habitat & life cycle:
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {ANIMAL_IDS.map((id) => {
                    const a = ANIMAL_PROFILES[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => activateAnimal(id, 1)}
                        className="flex items-center gap-2 rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-left text-xs font-extrabold hover:bg-amber-50"
                      >
                        <span className="text-lg">{a.emoji}</span>
                        <span>{a.name[language]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "sounds" && (
        <div className="playful-card mx-auto max-w-2xl p-6 text-center">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            🔊 Guess the Animal Sound!
          </h2>
          <p className="mt-1 text-sm font-semibold text-slate-600">
            Press Play Sound, listen closely, and choose the matching animal!
          </p>
          <button
            type="button"
            onClick={() => soundEffects.playAnimalCall(soundTarget)}
            className="tactile-btn mx-auto my-5 flex items-center gap-2 rounded-2xl bg-amber-400 px-6 py-3 text-base font-extrabold text-slate-950"
          >
            <Play className="h-5 w-5" /> Play Mystery Animal Sound
          </button>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {ANIMAL_IDS.map((id) => {
              const a = ANIMAL_PROFILES[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    if (id === soundTarget) {
                      soundEffects.playSuccess();
                      setSoundGuessResult(`🎉 Correct! That was the ${a.name.en}! (+15 XP)`);
                      void awardProgress({
                        moduleId: "animals",
                        lessonId: "animals-sketch-alive",
                        competencyCode: "S3LT-IIc-d-3",
                        xpDelta: 15,
                      });
                      const next = ANIMAL_IDS[(ANIMAL_IDS.indexOf(soundTarget) + 3) % ANIMAL_IDS.length];
                      setTimeout(() => {
                        setSoundTarget(next);
                        setSoundGuessResult(null);
                      }, 1500);
                    } else {
                      soundEffects.playGentleHint();
                      setSoundGuessResult(`Not ${a.name.en}—listen again!`);
                    }
                  }}
                  className="rounded-2xl border-2 border-slate-200 bg-white p-3 font-bold hover:bg-amber-50"
                >
                  <div className="text-3xl">{a.emoji}</div>
                  <div className="mt-1 text-xs">{a.name[language]}</div>
                </button>
              );
            })}
          </div>
          {soundGuessResult && (
            <p className="mt-4 font-display text-lg font-bold text-emerald-700">
              {soundGuessResult}
            </p>
          )}
        </div>
      )}

      {tab === "foodchain" && (
        <div className="grid gap-4 md:grid-cols-2">
          {ANIMAL_IDS.slice(0, 6).map((id) => {
            const a = ANIMAL_PROFILES[id];
            return (
              <div key={id} className="playful-card p-4">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {a.emoji} {a.name[language]} • {a.dietType}
                </h3>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {a.foodChain.map((step, i) => (
                    <React.Fragment key={step}>
                      <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-950">
                        {step}
                      </span>
                      {i < a.foodChain.length - 1 && (
                        <span className="font-bold text-slate-400">→</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModuleShell>
  );
}
