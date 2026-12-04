"use client";

import React, { useCallback, useRef, useState } from "react";
import { Download, Eraser, Play, Save, Shapes, Sparkles } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { useApp } from "@/components/providers/AppProvider";
import { VisionStage } from "@/components/vision/VisionStage";
import { analyzeGeometricShape, type StrokePoint } from "@/engines/ai/MathOCRService";
import { soundEffects } from "@/engines/audio/SoundEffects";
import type { GestureSnapshot } from "@/engines/gesture/types";

interface ColoredStroke {
  points: StrokePoint[];
  color: string;
  size: number;
  eraser?: boolean;
}

interface PlacedSticker {
  emoji: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

const PALETTE = ["#EF4444", "#F59E0B", "#10B981", "#38BDF8", "#8B5CF6", "#EC4899", "#FFFFFF"];

export default function ArtsPage() {
  const { user, speak, awardProgress } = useApp();
  const [color, setColor] = useState("#F59E0B");
  const [brushSize, setBrushSize] = useState(8);
  const [eraserMode, setEraserMode] = useState(false);
  const [animateArt, setAnimateArt] = useState(false);
  const [snappedInfo, setSnappedInfo] = useState<string | null>(null);

  const strokesRef = useRef<ColoredStroke[]>([]);
  const activeStrokeRef = useRef<ColoredStroke | null>(null);
  const wasPinchingRef = useRef(false);
  const stickersRef = useRef<PlacedSticker[]>([]);
  const [, setStrokeVersion] = useState(0);

  const handleFrame = useCallback(
    (snap: GestureSnapshot) => {
      if (snap.triggeredEvents.includes("OPEN_PALM")) {
        strokesRef.current = [];
        stickersRef.current = [];
        setSnappedInfo(null);
        setStrokeVersion((v) => v + 1);
      }

      // Two-handed scale & manipulation of latest sticker
      if (
        (snap.activeGesture === "HANDS_APART" ||
          snap.activeGesture === "HANDS_CLOSER" ||
          snap.twoHandScaleDelta !== 0) &&
        stickersRef.current.length > 0
      ) {
        const last = stickersRef.current[stickersRef.current.length - 1];
        last.scale = Math.min(2.8, Math.max(0.5, last.scale + snap.twoHandScaleDelta * 4));
        return;
      }

      if (snap.isPinching && snap.cursor) {
        if (!wasPinchingRef.current || !activeStrokeRef.current) {
          const ns: ColoredStroke = {
            points: [{ x: snap.cursor.x, y: snap.cursor.y }],
            color: eraserMode ? "#0F172A" : color,
            size: eraserMode ? brushSize * 2.5 : brushSize,
            eraser: eraserMode,
          };
          activeStrokeRef.current = ns;
          strokesRef.current.push(ns);
        } else {
          const last =
            activeStrokeRef.current.points[activeStrokeRef.current.points.length - 1];
          if (
            !last ||
            Math.hypot(snap.cursor.x - last.x, snap.cursor.y - last.y) > 0.004
          ) {
            activeStrokeRef.current.points.push({ x: snap.cursor.x, y: snap.cursor.y });
          }
        }
        wasPinchingRef.current = true;
        setStrokeVersion((v) => v + 1);
      } else if (wasPinchingRef.current) {
        wasPinchingRef.current = false;
        activeStrokeRef.current = null;
      }
    },
    [brushSize, color, eraserMode]
  );

  const handleDrawOverlay = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const t = performance.now() / 1000;
      const yBounce = animateArt ? Math.sin(t * 4) * 10 : 0;

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (const s of strokesRef.current) {
        if (s.points.length < 2) continue;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
        ctx.beginPath();
        ctx.moveTo(s.points[0].x * w, s.points[0].y * h + yBounce);
        for (let i = 1; i < s.points.length; i++) {
          ctx.lineTo(s.points[i].x * w, s.points[i].y * h + yBounce);
        }
        ctx.stroke();
      }

      for (const st of stickersRef.current) {
        ctx.save();
        ctx.translate(st.x * w, st.y * h + yBounce);
        ctx.rotate(st.rotation + (animateArt ? Math.sin(t * 3) * 0.15 : 0));
        ctx.scale(st.scale, st.scale);
        ctx.font = "54px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(st.emoji, 0, 0);
        ctx.restore();
      }
      ctx.restore();
    },
    [animateArt]
  );

  const detectAndSnapShape = () => {
    const lastStroke = strokesRef.current[strokesRef.current.length - 1];
    if (!lastStroke) return;
    const analysis = analyzeGeometricShape([lastStroke.points]);
    setSnappedInfo(
      `Detected ${analysis.shape.toUpperCase()} (${Math.round(analysis.confidence * 100)}% confidence)`
    );
    speak(`Nice ${analysis.shape}!`);
  };

  const renderArtworkDataUrl = (): string => {
    const c = document.createElement("canvas");
    c.width = 960;
    c.height = 540;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, c.width, c.height);
    handleDrawOverlay(ctx, c.width, c.height);
    return c.toDataURL("image/png");
  };

  const handleExportPng = () => {
    const url = renderArtworkDataUrl();
    const a = document.createElement("a");
    a.href = url;
    a.download = "likhalab-air-art.png";
    a.click();
  };

  const handleSaveGallery = async () => {
    const url = renderArtworkDataUrl();
    await fetch("/api/artworks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: user.id,
        kind: "air_canvas",
        title: "Air Canvas Creation",
        imageDataUrl: url,
      }),
    });
    soundEffects.playSuccess();
    void awardProgress({
      moduleId: "arts",
      lessonId: "arts-air-canvas",
      competencyCode: "A2EL-Ia",
      xpDelta: 20,
      completed: true,
      toastLabel: "Saved Artwork!",
    });
  };

  return (
    <ModuleShell
      moduleId="arts"
      accentClass="border-pink-200 bg-gradient-to-r from-pink-50 via-white to-fuchsia-50"
      icon="🎨"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <VisionStage
            needs={{ hands: true, pose: false, face: false }}
            onFrame={handleFrame}
            onDrawOverlay={handleDrawOverlay}
            heightClass="h-[460px]"
          />
        </div>

        <div className="space-y-4 lg:col-span-4">
          <div className="playful-card border-2 border-pink-200 p-5">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Air Brush Palette
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setColor(c);
                    setEraserMode(false);
                  }}
                  aria-label={`Color ${c}`}
                  className={`h-9 w-9 rounded-full border-4 transition ${
                    color === c && !eraserMode
                      ? "scale-110 border-slate-900"
                      : "border-white shadow"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            <div className="mt-4">
              <label className="flex justify-between text-xs font-bold text-slate-700">
                <span>Brush Thickness</span>
                <span>{brushSize}px</span>
              </label>
              <input
                type="range"
                min={3}
                max={24}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="mt-1 w-full accent-pink-600"
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setEraserMode((e) => !e)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border-2 py-2 text-xs font-extrabold ${
                  eraserMode
                    ? "border-rose-500 bg-rose-50 text-rose-900"
                    : "border-slate-200 bg-white"
                }`}
              >
                <Eraser className="h-4 w-4" /> {eraserMode ? "Eraser ON" : "Eraser"}
              </button>
              <button
                type="button"
                onClick={detectAndSnapShape}
                className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-indigo-200 bg-indigo-50 py-2 text-xs font-extrabold text-indigo-900"
              >
                <Shapes className="h-4 w-4" /> Check Shape
              </button>
              <button
                type="button"
                onClick={() => setAnimateArt((a) => !a)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border-2 py-2 text-xs font-extrabold ${
                  animateArt
                    ? "border-amber-500 bg-amber-100 text-amber-950"
                    : "border-slate-200 bg-white"
                }`}
              >
                <Play className="h-4 w-4" /> {animateArt ? "Stop Bounce" : "Animate Art!"}
              </button>
              <button
                type="button"
                onClick={() => {
                  strokesRef.current = [];
                  stickersRef.current = [];
                  setStrokeVersion((v) => v + 1);
                }}
                className="rounded-xl border-2 border-slate-200 bg-white py-2 text-xs font-extrabold"
              >
                Clear Canvas
              </button>
            </div>

            {snappedInfo && (
              <p className="mt-3 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-950">
                <Sparkles className="mr-1 inline h-3.5 w-3.5" />
                {snappedInfo}
              </p>
            )}

            <div className="mt-4 border-t border-slate-100 pt-4">
              <p className="mb-2 text-xs font-extrabold uppercase text-slate-500">
                Add Stamps (Resize with 2-Hand Pinch!)
              </p>
              <div className="flex flex-wrap gap-2">
                {["🌟", "🌈", "🌻", "🚀", "🦋", "🏠"].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      stickersRef.current.push({
                        emoji,
                        x: 0.25 + Math.random() * 0.5,
                        y: 0.25 + Math.random() * 0.5,
                        scale: 1,
                        rotation: 0,
                      });
                      setStrokeVersion((v) => v + 1);
                    }}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xl hover:bg-pink-50"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={handleExportPng}
                className="flex-1 rounded-xl border-2 border-slate-300 bg-white py-2.5 text-xs font-extrabold"
              >
                <Download className="mr-1 inline h-4 w-4" /> Export PNG
              </button>
              <button
                type="button"
                onClick={() => void handleSaveGallery()}
                className="tactile-btn flex-1 rounded-xl bg-pink-600 py-2.5 text-xs font-extrabold text-white"
              >
                <Save className="mr-1 inline h-4 w-4" /> Save
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModuleShell>
  );
}
