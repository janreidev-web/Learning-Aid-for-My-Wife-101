"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, Hand, Pizza, Shapes, Sparkles, Volume2 } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { useApp } from "@/components/providers/AppProvider";
import {
  analyzeGeometricShape,
  mathOCRService,
  recomputeExpressionFromSymbols,
  type MathRecognitionResult,
  type ShapeAnalysisResult,
  type StrokePoint,
} from "@/engines/ai/MathOCRService";
import { soundEffects } from "@/engines/audio/SoundEffects";
import type { GestureSnapshot } from "@/engines/gesture/types";
import { VisionStage } from "@/components/vision/VisionStage";

type MathTab = "air" | "fingers" | "fractions" | "geometry";

export default function MathPage() {
  const { language, speak, awardProgress } = useApp();
  const [tab, setTab] = useState<MathTab>("air");
  const [strokes, setStrokes] = useState<StrokePoint[][]>([]);
  const strokesRef = useRef<StrokePoint[][]>([]);
  const activeStrokeRef = useRef<StrokePoint[] | null>(null);
  const wasPinchingRef = useRef(false);

  const [ocrResult, setOcrResult] = useState<MathRecognitionResult | null>(null);
  const [shapeResult, setShapeResult] = useState<ShapeAnalysisResult | null>(null);
  const [ocrBusy, setOcrBusy] = useState(false);
  const stageAspectRef = useRef(1.65);

  // Interactive Apples Subtraction Playground
  const [appleBasket, setAppleBasket] = useState<number>(8);
  const [applesTaken, setApplesTaken] = useState<number>(3);

  // Live Finger Counter
  const [raisedFingers, setRaisedFingers] = useState<number>(0);
  const [fingerTarget, setFingerTarget] = useState<number>(5);

  // Fraction Pizza
  const [pizzaTotal, setPizzaTotal] = useState<number>(4);
  const [pizzaSelected, setPizzaSelected] = useState<boolean[]>([true, false, false, false]);

  // Number Pattern Puzzle
  const [puzzleAnswer, setPuzzleAnswer] = useState<number | null>(null);

  useEffect(() => {
    void mathOCRService.ensureLoaded();
  }, []);

  const clearStrokes = useCallback(() => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokes([]);
    setOcrResult(null);
    setShapeResult(null);
  }, []);

  const handleSolveStrokes = useCallback(async () => {
    const current = strokesRef.current;
    if (current.length === 0) return;

    if (tab === "geometry") {
      const shape = analyzeGeometricShape(current, stageAspectRef.current);
      setShapeResult(shape);
      speak(shape.description[language]);
      if (shape.shape !== "unknown") {
        void awardProgress({
          moduleId: "math",
          lessonId: "math-air-writing",
          competencyCode: "M3GE-IIIe-11",
          xpDelta: 20,
          toastLabel: `Drew a ${shape.shape}!`,
        });
      }
      return;
    }

    setOcrBusy(true);
    try {
      const res = await mathOCRService.recognizeExpression(current, stageAspectRef.current);
      setOcrResult(res);
      if (res.answer !== null) {
        soundEffects.playSuccess();
        speak(res.explanation[language].join(" "));
        void awardProgress({
          moduleId: "math",
          lessonId: "math-air-writing",
          competencyCode: "M1NS-IIa-23",
          xpDelta: 25,
          scorePct: 95,
          completed: true,
          toastLabel: `Solved ${res.expression} = ${res.answer}!`,
        });
      }
    } finally {
      setOcrBusy(false);
    }
  }, [awardProgress, language, speak, tab]);

  const handleFrame = useCallback(
    (snap: GestureSnapshot) => {
      if (tab === "fingers") {
        setRaisedFingers(snap.totalRaisedFingers);
        if (snap.totalRaisedFingers === fingerTarget) {
          soundEffects.playSuccess();
        }
      }

      if (snap.triggeredEvents.includes("OPEN_PALM")) {
        clearStrokes();
      }
      if (snap.triggeredEvents.includes("THUMBS_UP")) {
        void handleSolveStrokes();
      }

      // Air Writing on Air or Geometry tabs
      if (tab === "air" || tab === "geometry") {
        if (snap.isPinching && snap.cursor) {
          if (!wasPinchingRef.current || !activeStrokeRef.current) {
            const ns: StrokePoint[] = [{ x: snap.cursor.x, y: snap.cursor.y }];
            activeStrokeRef.current = ns;
            strokesRef.current = [...strokesRef.current, ns];
          } else {
            const last = activeStrokeRef.current[activeStrokeRef.current.length - 1];
            if (
              !last ||
              Math.hypot(snap.cursor.x - last.x, snap.cursor.y - last.y) > 0.004
            ) {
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
    [clearStrokes, fingerTarget, handleSolveStrokes, tab]
  );

  const handleDrawOverlay = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      if (tab !== "air" && tab !== "geometry") return;
      ctx.save();
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.shadowColor = "#0EA5E9";
      ctx.shadowBlur = 8;

      for (const stroke of strokesRef.current) {
        if (stroke.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(stroke[0].x * width, stroke[0].y * height);
        for (let i = 1; i < stroke.length; i++) {
          ctx.lineTo(stroke[i].x * width, stroke[i].y * height);
        }
        ctx.stroke();
      }
      ctx.restore();
    },
    [tab]
  );

  const toggleSlice = (idx: number) => {
    setPizzaSelected((prev) => {
      const next = [...prev];
      next[idx] = !next[idx];
      const count = next.filter(Boolean).length;
      speak(`${count} over ${pizzaTotal}!`);
      return next;
    });
  };

  const changePizzaDenominator = (den: number) => {
    setPizzaTotal(den);
    setPizzaSelected(Array.from({ length: den }, (_, i) => i === 0));
  };

  const selectedCount = pizzaSelected.filter(Boolean).length;

  // Build SVG pizza wedges
  const renderPizzaWedges = () => {
    const cx = 120,
      cy = 120,
      r = 98;
    return Array.from({ length: pizzaTotal }, (_, i) => {
      const a0 = (i / pizzaTotal) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((i + 1) / pizzaTotal) * Math.PI * 2 - Math.PI / 2;
      const x1 = cx + r * Math.cos(a0);
      const y1 = cy + r * Math.sin(a0);
      const x2 = cx + r * Math.cos(a1);
      const y2 = cy + r * Math.sin(a1);
      const largeArc = a1 - a0 > Math.PI ? 1 : 0;
      const active = pizzaSelected[i];
      const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
      return (
        <path
          key={i}
          d={d}
          fill={active ? "#F59E0B" : "#FEF3C7"}
          stroke="#B45309"
          strokeWidth="3"
          className="cursor-pointer transition hover:brightness-105"
          onClick={() => toggleSlice(i)}
        />
      );
    });
  };

  const parseBinaryTerms = () => {
    if (!ocrResult?.expression) return { a: 5, op: "+", b: 3 };
    const m = ocrResult.expression.match(/(\d+)\s*([+\-×÷])\s*(\d+)/);
    if (!m) return null;
    return { a: Math.min(12, Number(m[1])), op: m[2], b: Math.min(12, Number(m[3])) };
  };
  const terms = parseBinaryTerms();

  return (
    <ModuleShell
      moduleId="math"
      accentClass="border-blue-200 bg-gradient-to-r from-blue-50 via-white to-sky-50"
      icon="🧮"
      activeTopic={tab}
    >
      {/* Math Sub-Lab Switcher */}
      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { id: "air", label: "✏️ Air Writing & Objects", icon: Sparkles },
          { id: "fingers", label: "✋ Finger Counter", icon: Hand },
          { id: "fractions", label: "🍕 Fraction Pizza", icon: Pizza },
          { id: "geometry", label: "📐 Geometry & Patterns", icon: Shapes },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id as MathTab);
              clearStrokes();
            }}
            className={`rounded-2xl border-2 px-4 py-2 text-xs font-extrabold transition ${
              tab === item.id
                ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {tab === "air" || tab === "geometry" || tab === "fingers" ? (
            <VisionStage
              needs={{ hands: true, pose: false, face: false }}
              onFrame={handleFrame}
              onDrawOverlay={handleDrawOverlay}
              onAspectChange={(a) => {
                stageAspectRef.current = a;
              }}
              heightClass="h-[440px]"
            >
              {(tab === "air" || tab === "geometry") && strokes.length === 0 && (
                <div className="pointer-events-none flex h-full flex-col items-center justify-center px-6 text-center text-white/85">
                  <p className="font-display text-2xl font-bold">
                    {tab === "air"
                      ? "Pinch or Drag to Write: e.g. 5 + 3"
                      : "Draw a Triangle, Square, or Circle!"}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-sky-200">
                    Use Pinch gesture (or mouse drag) • Thumbs Up / Solve button to analyze
                  </p>
                </div>
              )}

              {tab === "fingers" && (
                <div className="pointer-events-none flex h-full flex-col items-center justify-center text-white">
                  <div className="rounded-3xl bg-slate-900/75 px-8 py-6 text-center backdrop-blur">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                      Detected Raised Fingers
                    </p>
                    <p className="font-display text-7xl font-bold text-amber-400">
                      {raisedFingers}
                    </p>
                    <p className="mt-2 text-sm font-bold">
                      Target Challenge: Show {fingerTarget} fingers!{" "}
                      {raisedFingers === fingerTarget ? "🎉 Matched!" : ""}
                    </p>
                  </div>
                </div>
              )}
            </VisionStage>
          ) : (
            /* Fraction Pizza Interactive Bench */
            <div className="playful-card flex flex-col items-center justify-center bg-gradient-to-br from-amber-50 to-orange-50 p-6">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Interactive Fraction Pizza 🍕
              </h2>
              <p className="mt-1 text-sm font-semibold text-slate-600">
                Tap slices to add or remove them from your plate!
              </p>

              <svg viewBox="0 0 240 240" className="my-4 h-64 w-64 drop-shadow">
                {renderPizzaWedges()}
              </svg>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="text-xs font-extrabold text-slate-600">Slices in whole:</span>
                {[2, 3, 4, 6, 8].map((den) => (
                  <button
                    key={den}
                    type="button"
                    onClick={() => changePizzaDenominator(den)}
                    className={`rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
                      pizzaTotal === den
                        ? "border-orange-500 bg-orange-500 text-white"
                        : "border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    1/{den}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Action Bar for Air / Geometry Drawing */}
          {(tab === "air" || tab === "geometry") && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={ocrBusy || strokes.length === 0}
                onClick={() => void handleSolveStrokes()}
                className="tactile-btn flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {ocrBusy
                  ? "Reading..."
                  : tab === "air"
                  ? "Solve Air Expression"
                  : "Analyze Shape"}
              </button>
              <button
                type="button"
                onClick={clearStrokes}
                className="flex items-center gap-1.5 rounded-2xl border-2 border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                <Eraser className="h-4 w-4" /> Clear (Open Palm)
              </button>
            </div>
          )}
        </div>

        {/* Right Educational Results & Manipulatives Panel */}
        <div className="space-y-4 lg:col-span-5">
          {tab === "air" && (
            <>
              <div className="playful-card border-2 border-blue-200 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Digital Math Result
                  </h2>
                  {ocrResult && (
                    <button
                      type="button"
                      onClick={() => speak(ocrResult.explanation[language].join(" "))}
                      className="rounded-xl bg-blue-100 p-2 text-blue-700"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {ocrResult ? (
                  <div className="mt-3 space-y-3">
                    <div className="rounded-2xl bg-slate-900 px-4 py-3 text-center font-mono text-3xl font-bold text-amber-400">
                      {ocrResult.expression}{" "}
                      {ocrResult.answer !== null ? `= ${ocrResult.answer}` : ""}
                    </div>
                    {ocrResult.needsConfirmation && (
                      <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
                        Tip: Handwriting confidence was{" "}
                        {Math.round(ocrResult.overallConfidence * 100)}%. You can rewrite clearly or tap a symbol below to tweak:
                      </p>
                    )}

                    {/* Symbol confidence & quick 1-tap alternative correction chips */}
                    <div className="flex flex-wrap gap-2">
                      {ocrResult.symbols.map((sym, si) => (
                        <div
                          key={si}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs"
                        >
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <span className="font-mono text-sm font-bold text-slate-900">
                              {sym.char}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {Math.round(sym.confidence * 100)}%
                            </span>
                          </div>
                          <div className="flex gap-1">
                            {sym.topAlternatives.slice(0, 3).map((alt) => (
                              <button
                                key={alt.char}
                                type="button"
                                onClick={() => {
                                  const updated = ocrResult.symbols.map((s, idx) =>
                                    idx === si ? { ...s, char: alt.char, confidence: Math.max(alt.confidence, 0.99) } : s
                                  );
                                  const nextRes = recomputeExpressionFromSymbols(updated);
                                  setOcrResult(nextRes);
                                  if (nextRes.answer !== null) {
                                    speak(nextRes.explanation[language].join(" "));
                                  }
                                }}
                                className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                                  alt.char === sym.char
                                    ? "bg-blue-600 text-white"
                                    : "bg-white text-slate-700 hover:bg-blue-50"
                                }`}
                                title={`Switch to ${alt.char} (${Math.round(alt.confidence * 100)}%)`}
                              >
                                {alt.char}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Animated Counting Objects */}
                    {terms && (
                      <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 p-3">
                        <p className="mb-2 text-xs font-extrabold uppercase text-emerald-800">
                          Visual Counter ({terms.a} {terms.op} {terms.b})
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex flex-wrap gap-1 rounded-xl bg-white p-2">
                            {Array.from({ length: terms.a }, (_, i) => (
                              <span key={i} className="text-lg">
                                🍎
                              </span>
                            ))}
                          </div>
                          <span className="font-mono text-lg font-bold text-slate-700">
                            {terms.op}
                          </span>
                          <div className="flex flex-wrap gap-1 rounded-xl bg-white p-2">
                            {Array.from({ length: terms.b }, (_, i) => (
                              <span key={i} className="text-lg">
                                🍏
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    <ul className="space-y-1.5 text-xs font-semibold text-slate-700">
                      {ocrResult.explanation[language].map((step, i) => (
                        <li key={i} className="rounded-xl bg-blue-50/70 px-3 py-2">
                          {step}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="mt-2 text-sm font-semibold text-slate-600">
                    Write numbers like <code className="font-mono font-bold">5 + 3</code> or{" "}
                    <code className="font-mono font-bold">9 - 4</code> in the workspace and click{" "}
                    <strong>Solve Air Expression</strong>!
                  </p>
                )}
              </div>

              {/* Subtraction Apple Manipulative */}
              <div className="playful-card p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    🍎 Apple Subtraction Lab
                  </h3>
                  <span className="font-mono text-sm font-extrabold text-rose-600">
                    {appleBasket} - {applesTaken} = {Math.max(0, appleBasket - applesTaken)}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-600">
                  Tap apples to separate them out of the basket!
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {Array.from({ length: appleBasket }, (_, i) => {
                    const removed = i >= appleBasket - applesTaken;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          setApplesTaken((t) => (removed ? Math.max(0, t - 1) : Math.min(appleBasket, t + 1)))
                        }
                        className={`rounded-xl border-2 px-2.5 py-1.5 text-xl transition ${
                          removed
                            ? "border-dashed border-slate-300 bg-slate-100 opacity-45"
                            : "border-rose-300 bg-rose-50 hover:scale-105"
                        }`}
                      >
                        🍎
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAppleBasket((b) => Math.min(12, b + 1))}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold"
                  >
                    + Add Apple
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAppleBasket(8);
                      setApplesTaken(3);
                    }}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold"
                  >
                    Reset 8 - 3
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === "fingers" && (
            <div className="playful-card border-2 border-blue-200 p-5">
              <h2 className="font-display text-xl font-bold text-slate-900">
                Automatic Finger Counter (0–10)
              </h2>
              <p className="mt-1 text-sm font-semibold text-slate-600">
                Hold 1 or 2 hands in front of your webcam—MediaPipe counts each raised finger automatically!
              </p>
              <div className="mt-4">
                <p className="mb-2 text-xs font-extrabold uppercase text-slate-500">
                  No webcam? Tap a number to practice counting:
                </p>
                <div className="grid grid-cols-6 gap-2">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setRaisedFingers(n);
                        speak(`${n} fingers`);
                      }}
                      className={`rounded-xl border-2 py-2 font-mono text-sm font-bold ${
                        raisedFingers === n
                          ? "border-amber-500 bg-amber-100 text-amber-950"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFingerTarget(((fingerTarget + 2) % 9) + 1)}
                className="tactile-btn mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white"
              >
                New Finger Challenge Target
              </button>
            </div>
          )}

          {tab === "fractions" && (
            <div className="playful-card border-2 border-orange-200 p-5">
              <h2 className="font-display text-xl font-bold text-slate-900">
                Fraction Explorer
              </h2>
              <div className="mt-4 flex items-center justify-center gap-6 rounded-2xl bg-orange-50 py-5">
                <div className="text-center font-mono text-4xl font-bold text-orange-700">
                  <div className="border-b-4 border-orange-700 px-4 pb-1">{selectedCount}</div>
                  <div className="px-4 pt-1">{pizzaTotal}</div>
                </div>
                <div className="text-sm font-bold text-slate-700">
                  <p>Numerator: {selectedCount} selected</p>
                  <p>Denominator: {pizzaTotal} equal parts</p>
                  <p className="mt-1 text-emerald-700">
                    = {Math.round((selectedCount / pizzaTotal) * 100)}% of 1 whole pizza
                  </p>
                </div>
              </div>
            </div>
          )}

          {tab === "geometry" && (
            <>
              <div className="playful-card border-2 border-blue-200 p-5">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Shape & Angle Inspector
                </h2>
                {shapeResult ? (
                  <div className="mt-3 space-y-2 text-sm">
                    <p className="rounded-xl bg-blue-50 px-3 py-2 font-bold text-blue-950">
                      {shapeResult.description[language]}
                    </p>
                    {shapeResult.anglesDeg.length > 0 && (
                      <p className="font-mono text-xs font-bold text-slate-600">
                        Measured Angles: {shapeResult.anglesDeg.join("° , ")}°
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-sm font-semibold text-slate-600">
                    Draw a closed triangle, square, rectangle, or circle and click{" "}
                    <strong>Analyze Shape</strong>!
                  </p>
                )}
              </div>

              <div className="playful-card p-5">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  🧩 Complete the Number Puzzle
                </h3>
                <p className="mt-1 font-mono text-lg font-bold text-indigo-700">
                  2, 4, 6, [{" "}
                  <span className="text-amber-600">{puzzleAnswer ?? "?"}</span> ], 10
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[7, 8, 9, 12].map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => {
                        setPuzzleAnswer(choice);
                        if (choice === 8) {
                          soundEffects.playSuccess();
                          speak("Awesome! 2, 4, 6, 8, 10 skips by twos!");
                          void awardProgress({
                            moduleId: "math",
                            lessonId: "math-air-writing",
                            competencyCode: "M1NS-IIa-23",
                            xpDelta: 15,
                            toastLabel: "Pattern Puzzle Solved!",
                          });
                        } else {
                          soundEffects.playGentleHint();
                        }
                      }}
                      className={`tactile-btn rounded-xl border-2 px-4 py-2 font-mono text-sm font-bold ${
                        puzzleAnswer === choice
                          ? choice === 8
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : "border-rose-400 bg-rose-50 text-rose-800"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      {choice}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </ModuleShell>
  );
}
