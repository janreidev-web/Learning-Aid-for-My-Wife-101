"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  HelpCircle,
  Keyboard,
  MousePointerClick,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { soundEffects } from "@/engines/audio/SoundEffects";
import { CameraManager, type CameraStatus } from "@/engines/cv/CameraManager";
import { MediaPipeVisionEngine } from "@/engines/cv/MediaPipeVision";
import type { VisionFrameResult, VisionNeeds, VisionQualityTier } from "@/engines/cv/types";
import { GestureStateManager } from "@/engines/gesture/GestureStateManager";
import type { GestureSnapshot, GestureType } from "@/engines/gesture/types";

export interface VisionStageProps {
  needs: VisionNeeds;
  heightClass?: string;
  onFrame?: (
    snapshot: GestureSnapshot,
    frame: VisionFrameResult | null,
    videoEl: HTMLVideoElement | null
  ) => void;
  onDrawOverlay?: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    snapshot: GestureSnapshot | null,
    frame: VisionFrameResult | null
  ) => void;
  onPointerStroke?: (normX: number, normY: number, phase: "start" | "move" | "end") => void;
  onAspectChange?: (aspectRatio: number) => void;
  /** Render interactive content right inside the stage (e.g. 3D Earth or Physics canvas) */
  children?: React.ReactNode;
  showGuideDefault?: boolean;
}

const GESTURE_LABELS: Record<GestureType, { label: string; emoji: string; color: string }> = {
  NONE: { label: "Ready", emoji: "👋", color: "bg-slate-800/80 text-white" },
  INDEX_POINT: { label: "Pointing", emoji: "☝️", color: "bg-sky-600 text-white" },
  PINCH: { label: "Pinch Grab / Draw", emoji: "🤏", color: "bg-amber-500 text-slate-950" },
  RELEASE_PINCH: { label: "Released", emoji: "✋", color: "bg-emerald-600 text-white" },
  TWO_HAND_PINCH: { label: "Two-Hand Grab", emoji: "🙌", color: "bg-purple-600 text-white" },
  HANDS_APART: { label: "Zoom In / Enlarge", emoji: "↔️", color: "bg-indigo-600 text-white" },
  HANDS_CLOSER: { label: "Zoom Out / Shrink", emoji: "🤏", color: "bg-indigo-600 text-white" },
  OPEN_PALM: { label: "Open Palm Reset", emoji: "🖐️", color: "bg-emerald-600 text-white" },
  HORIZONTAL_SWIPE: { label: "Swipe Spin", emoji: "💨", color: "bg-cyan-600 text-white" },
  TWO_HAND_FRAME: { label: "Frame Capture!", emoji: "🖼️", color: "bg-fuchsia-600 text-white" },
  THUMBS_UP: { label: "Confirmed!", emoji: "👍", color: "bg-green-600 text-white" },
  CLOSED_FIST: { label: "Paused", emoji: "✊", color: "bg-rose-600 text-white" },
};

export function VisionStage({
  needs,
  heightClass = "h-[440px] sm:h-[500px]",
  onFrame,
  onDrawOverlay,
  onPointerStroke,
  onAspectChange,
  children,
  showGuideDefault = false,
}: VisionStageProps) {
  const { controlMode, setControlMode } = useApp();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const cameraRef = useRef<CameraManager | null>(null);
  const visionRef = useRef<MediaPipeVisionEngine | null>(null);
  const fsmRef = useRef<GestureStateManager | null>(null);

  const onFrameRef = useRef(onFrame);
  const onDrawRef = useRef(onDrawOverlay);
  const onAspectRef = useRef(onAspectChange);
  useEffect(() => {
    onFrameRef.current = onFrame;
    onDrawRef.current = onDrawOverlay;
    onAspectRef.current = onAspectChange;
  }, [onFrame, onDrawOverlay, onAspectChange]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const report = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        onAspectRef.current?.(r.width / r.height);
      }
    };
    report();
    const obs = new ResizeObserver(report);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const [camStatus, setCamStatus] = useState<CameraStatus>("idle");
  const [camError, setCamError] = useState<string | null>(null);
  const [modelLoading, setModelLoading] = useState(false);
  const [snapshot, setSnapshot] = useState<GestureSnapshot | null>(null);
  const [recentEvent, setRecentEvent] = useState<GestureType | null>(null);
  const [showGuide, setShowGuide] = useState(showGuideDefault);
  const [pointerDown, setPointerDown] = useState(false);
  const [telemetry, setTelemetry] = useState<{ tier: VisionQualityTier; ms: number } | null>(null);
  const pointerDownRef = useRef(false);

  const needHands = needs.hands;
  const needPose = needs.pose;
  const needFace = needs.face;
  const lastHudSyncRef = useRef(0);
  const lastFrameRef = useRef<VisionFrameResult | null>(null);
  const lastSnapRef = useRef<GestureSnapshot | null>(null);

  const stopCamera = useCallback(() => {
    cameraRef.current?.stop(videoRef.current);
    setCamStatus("idle");
    fsmRef.current?.reset();
    lastFrameRef.current = null;
    lastSnapRef.current = null;
    setSnapshot(null);
  }, []);

  const startCamera = useCallback(async () => {
    if (!videoRef.current) return;
    if (!cameraRef.current) cameraRef.current = new CameraManager();
    if (!visionRef.current) visionRef.current = new MediaPipeVisionEngine();
    if (!fsmRef.current) fsmRef.current = new GestureStateManager();

    setCamStatus("requesting");
    setCamError(null);
    const ok = await cameraRef.current.start(videoRef.current);
    setCamStatus(cameraRef.current.getStatus());
    setCamError(cameraRef.current.getError());
    if (!ok) return;

    setModelLoading(true);
    try {
      await visionRef.current.ensureInitialized({
        hands: needHands,
        pose: needPose,
        face: needFace,
      });
    } catch (e) {
      const msg =
        e instanceof Error
          ? e.message
          : typeof e === "object" && e !== null && "type" in e
          ? `Asset load error (${String((e as { type?: unknown }).type)})`
          : String(e);
      setCamError(`Vision engine fallback to pointer mode: ${msg}`);
    } finally {
      setModelLoading(false);
    }
  }, [needHands, needPose, needFace]);

  // Real-time CV & Overlay animation loop (uses primitive deps so parent re-renders never restart RAF)
  useEffect(() => {
    let rafId = 0;
    let active = true;
    const stableNeeds: VisionNeeds = {
      hands: needHands,
      pose: needPose,
      face: needFace,
    };

    const tick = (nowMs: number) => {
      if (!active) return;
      const video = videoRef.current;
      const canvas = overlayCanvasRef.current;
      let frame: VisionFrameResult | null = null;
      let snap: GestureSnapshot | null = null;

      if (camStatus === "active" && video && visionRef.current && fsmRef.current) {
        frame = visionRef.current.detectFrame(video, stableNeeds, nowMs);
        if (frame) {
          snap = fsmRef.current.processFrame(frame);
          lastFrameRef.current = frame;
          lastSnapRef.current = snap;
          if (snap.triggeredEvents.length > 0) {
            const ev = snap.triggeredEvents[0];
            if (ev !== "INDEX_POINT" && ev !== "RELEASE_PINCH") {
              soundEffects.playGesturePop();
              setRecentEvent(ev);
              setTimeout(() => setRecentEvent(null), 1100);
            }
          }
          // Throttle React HUD badge updates (~10fps) while keeping CV/canvas at full frame rate
          if (nowMs - lastHudSyncRef.current > 100) {
            lastHudSyncRef.current = nowMs;
            setTelemetry({
              tier: visionRef.current.getQualityTier(),
              ms: visionRef.current.getAvgProcessingMs(),
            });
            setSnapshot(snap);
          }
          onFrameRef.current?.(snap, frame, video);
        }
      }

      const drawSnap = snap ?? (camStatus === "active" ? lastSnapRef.current : null);
      const drawFrame = frame ?? (camStatus === "active" ? lastFrameRef.current : null);

      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        if (canvas.width !== Math.round(rect.width) || canvas.height !== Math.round(rect.height)) {
          canvas.width = Math.max(1, Math.round(rect.width));
          canvas.height = Math.max(1, Math.round(rect.height));
        }
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          onDrawRef.current?.(ctx, canvas.width, canvas.height, drawSnap, drawFrame);

          // Draw universal hand cursor reticle & frame box feedback
          if (drawSnap?.cursor) {
            const cx = drawSnap.cursor.x * canvas.width;
            const cy = drawSnap.cursor.y * canvas.height;
            ctx.save();
            ctx.strokeStyle = drawSnap.isPinching ? "#F59E0B" : "#38BDF8";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx, cy, drawSnap.isPinching ? 12 : 17, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = drawSnap.isPinching ? "#F59E0B" : "#FFFFFF";
            ctx.beginPath();
            ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          if (drawSnap?.frameRect) {
            const r = drawSnap.frameRect;
            ctx.save();
            ctx.strokeStyle = "#E879F9";
            ctx.lineWidth = 4;
            ctx.setLineDash([10, 6]);
            ctx.strokeRect(
              r.x * canvas.width,
              r.y * canvas.height,
              r.width * canvas.width,
              r.height * canvas.height
            );
            ctx.restore();
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
    };
  }, [camStatus, needHands, needPose, needFace]);

  // Cleanup WebRTC stream on unmount / Next 16 Activity hide
  useEffect(() => {
    const cam = cameraRef;
    const vid = videoRef;
    return () => {
      cam.current?.stop(vid.current);
      setCamStatus("idle");
    };
  }, []);

  // Synthetic gesture emitter for Mouse/Touch/Keyboard accessibility
  const emitSyntheticEvent = useCallback((gesture: GestureType, swipeDir: "left" | "right" | null = null) => {
    const synthetic: GestureSnapshot = {
      timestampMs: performance.now(),
      state:
        gesture === "THUMBS_UP"
          ? "CONFIRMED"
          : gesture === "CLOSED_FIST"
          ? "PAUSED"
          : gesture === "TWO_HAND_FRAME"
          ? "FRAMING"
          : "IDLE",
      activeGesture: gesture,
      triggeredEvents: [gesture],
      swipeDirection: swipeDir,
      primaryHand: "Right",
      hands: [],
      cursor: { x: 0.5, y: 0.5 },
      isPinching: gesture === "PINCH",
      pinchStrength: gesture === "PINCH" ? 1 : 0,
      totalRaisedFingers: gesture === "OPEN_PALM" ? 5 : 1,
      twoHandSpan: null,
      twoHandScaleDelta: gesture === "HANDS_APART" ? 0.04 : gesture === "HANDS_CLOSER" ? -0.04 : 0,
      frameRect:
        gesture === "TWO_HAND_FRAME" ? { x: 0.2, y: 0.15, width: 0.6, height: 0.7 } : null,
      confidence: 1,
    };
    soundEffects.playGesturePop();
    setRecentEvent(gesture);
    setTimeout(() => setRecentEvent(null), 900);
    onFrameRef.current?.(synthetic, null, videoRef.current);
  }, []);

  const handlePointerEvent = (
    e: React.PointerEvent<HTMLDivElement>,
    phase: "start" | "move" | "end"
  ) => {
    if (!containerRef.current) return;
    // Allow synthetic cursor emission when camera isn't active or in pointer/hybrid mode
    if (camStatus === "active" && controlMode === "camera") return;

    const rect = containerRef.current.getBoundingClientRect();
    const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const ny = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));

    if (phase === "start") {
      pointerDownRef.current = true;
      setPointerDown(true);
      onPointerStroke?.(nx, ny, "start");
    } else if (phase === "move" && pointerDownRef.current) {
      onPointerStroke?.(nx, ny, "move");
    } else if (phase === "end") {
      if (pointerDownRef.current) {
        onPointerStroke?.(nx, ny, "end");
      }
      pointerDownRef.current = false;
      setPointerDown(false);
    }

    if (camStatus !== "active") {
      const g: GestureType =
        phase === "end" ? "RELEASE_PINCH" : pointerDownRef.current ? "PINCH" : "INDEX_POINT";
      const snap: GestureSnapshot = {
        timestampMs: performance.now(),
        state: pointerDownRef.current ? "PINCHING" : "POINTING",
        activeGesture: g,
        triggeredEvents: phase === "start" ? ["PINCH"] : phase === "end" ? ["RELEASE_PINCH"] : [],
        swipeDirection: null,
        primaryHand: "Right",
        hands: [],
        cursor: { x: nx, y: ny },
        isPinching: pointerDownRef.current && phase !== "end",
        pinchStrength: pointerDownRef.current ? 1 : 0,
        totalRaisedFingers: 1,
        twoHandSpan: null,
        twoHandScaleDelta: 0,
        frameRect: null,
        confidence: 1,
      };
      onFrameRef.current?.(snap, null, null);
    }
  };

  const badge = GESTURE_LABELS[recentEvent ?? snapshot?.activeGesture ?? "NONE"];

  return (
    <div className="playful-card overflow-hidden">
      {/* Top Camera & Privacy Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-100 bg-slate-50 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {camStatus !== "active" ? (
            <button
              type="button"
              onClick={() => void startCamera()}
              className="tactile-btn flex items-center gap-2 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-600"
            >
              <Camera className="h-4 w-4" />
              {camStatus === "requesting" ? "Starting Camera..." : "Enable Webcam Gestures"}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="tactile-btn flex items-center gap-2 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-rose-600"
            >
              <CameraOff className="h-4 w-4" />
              Stop Camera
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setControlMode(controlMode === "pointer" ? "hybrid" : "pointer")
            }
            className={`flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-bold ${
              controlMode === "pointer"
                ? "border-blue-500 bg-blue-50 text-blue-800"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            <MousePointerClick className="h-3.5 w-3.5" />
            {controlMode === "pointer" ? "Pointer Mode Active" : "Mouse / Touch Ready"}
          </button>

          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border-2 border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Gesture Guide
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span className="hidden sm:inline">Local-only CV (never recorded)</span>
          {camStatus === "active" && telemetry && (
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-bold uppercase text-slate-700">
              {telemetry.tier} • {telemetry.ms}ms
            </span>
          )}
        </div>
      </div>

      {/* Main Interactive Stage */}
      <div
        ref={containerRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter") emitSyntheticEvent("THUMBS_UP");
          else if (e.key === "Escape") emitSyntheticEvent("OPEN_PALM");
          else if (e.key === "ArrowLeft") emitSyntheticEvent("HORIZONTAL_SWIPE", "left");
          else if (e.key === "ArrowRight") emitSyntheticEvent("HORIZONTAL_SWIPE", "right");
        }}
        onPointerDown={(e) => handlePointerEvent(e, "start")}
        onPointerMove={(e) => handlePointerEvent(e, "move")}
        onPointerUp={(e) => handlePointerEvent(e, "end")}
        onPointerLeave={(e) => {
          if (pointerDown) handlePointerEvent(e, "end");
        }}
        className={`relative w-full select-none overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 ${heightClass} touch-none outline-none`}
      >
        {/* Mirrored Webcam Video */}
        <video
          ref={videoRef}
          playsInline
          muted
          className={`absolute inset-0 h-full w-full -scale-x-100 object-cover transition-opacity ${
            camStatus === "active" ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Module-provided 3D/Canvas Children */}
        <div className="relative z-10 h-full w-full">{children}</div>

        {/* AR Overlay & Cursor Reticle Canvas */}
        <canvas
          ref={overlayCanvasRef}
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        />

        {/* Live Gesture HUD Pill */}
        <div className="pointer-events-none absolute left-3 top-3 z-30 flex flex-wrap items-center gap-2">
          <div
            className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-extrabold shadow-md ${badge.color}`}
          >
            <span>{badge.emoji}</span>
            <span>{badge.label}</span>
            {snapshot && snapshot.confidence > 0 && (
              <span className="opacity-80">
                ({Math.round(snapshot.confidence * 100)}%)
              </span>
            )}
          </div>
          {modelLoading && (
            <div className="flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-900 shadow">
              <Sparkles className="h-3.5 w-3.5 animate-spin" />
              Loading MediaPipe AI...
            </div>
          )}
        </div>

        {/* Camera Error / Fallback Hint */}
        {camError && (
          <div className="absolute bottom-14 left-3 right-3 z-30 rounded-xl border border-amber-300 bg-amber-50/95 px-3 py-2 text-xs font-bold text-amber-900 shadow">
            {camError}
          </div>
        )}

        {/* Quick Accessible Keyboard & Gesture Shortcuts Bar */}
        <div className="absolute bottom-2.5 left-3 right-3 z-30 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => emitSyntheticEvent("THUMBS_UP")}
              className="rounded-lg bg-slate-900/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur hover:bg-slate-900"
            >
              👍 Confirm (Enter)
            </button>
            <button
              type="button"
              onClick={() => emitSyntheticEvent("OPEN_PALM")}
              className="rounded-lg bg-slate-900/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur hover:bg-slate-900"
            >
              🖐️ Reset (Esc)
            </button>
            <button
              type="button"
              onClick={() => emitSyntheticEvent("CLOSED_FIST")}
              className="rounded-lg bg-slate-900/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur hover:bg-slate-900"
            >
              ✊ Pause
            </button>
          </div>
          <span className="hidden items-center gap-1 rounded-lg bg-slate-900/65 px-2.5 py-1 text-[11px] text-slate-200 sm:flex">
            <Keyboard className="h-3 w-3" /> Left/Right arrows rotate • Click/Drag acts like Pinch
          </span>
        </div>
      </div>

      {/* Expandable Beginner Gesture Tutorial Drawer */}
      {showGuide && (
        <div className="grid gap-2 border-t-2 border-amber-200 bg-amber-50/70 p-4 text-xs sm:grid-cols-3 lg:grid-cols-4">
          {[
            ["☝️ Index Point", "Aim cursor to hover or point at organs & places"],
            ["🤏 Single Pinch", "Pinch thumb + index to grab, drag, or draw in air"],
            ["🙌 Two-Hand Pinch", "Pinch both hands and move apart/closer to zoom 3D Earth"],
            ["🖐️ Open Palm", "Show all 5 fingers to reset or clear canvas"],
            ["💨 Quick Swipe", "Sweep hand horizontally to spin Earth or switch cards"],
            ["🖼️ L-Frame Hands", "Form opposing L-frames with both hands to snap puzzle"],
            ["👍 Thumbs Up", "Confirm an AI guess or submit answer"],
            ["✊ Closed Fist", "Pause active motion or physics simulation"],
          ].map(([title, desc]) => (
            <div key={title} className="rounded-xl border border-amber-200 bg-white p-2.5">
              <p className="font-bold text-slate-900">{title}</p>
              <p className="mt-0.5 text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
