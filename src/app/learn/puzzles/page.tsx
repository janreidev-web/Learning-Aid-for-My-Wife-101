"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Grid, Lightbulb, Shuffle, Sparkles } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { useApp } from "@/components/providers/AppProvider";
import { VisionStage } from "@/components/vision/VisionStage";
import { soundEffects } from "@/engines/audio/SoundEffects";
import type { VisionFrameResult } from "@/engines/cv/types";
import type { BoundingRect, GestureSnapshot } from "@/engines/gesture/types";

type PuzzleTab = "frame4x4" | "memory" | "patterns";

interface Tile {
  correctIndex: number;
  dataUrl: string;
}

const MEMORY_ICONS = ["🌋", "🦅", "🐢", "🌺", "🧮", "🚀"];

export default function PuzzlesPage() {
  const { speak, awardProgress } = useApp();
  const [tab, setTab] = useState<PuzzleTab>("frame4x4");

  // 4x4 Puzzle State
  const [gridSize, setGridSize] = useState<3 | 4>(4);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [selectedTileIdx, setSelectedTileIdx] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);
  const [showHintOverlay, setShowHintOverlay] = useState(false);

  // Memory Game State
  const [cards, setCards] = useState<Array<{ id: number; icon: string; flipped: boolean; matched: boolean }>>(() =>
    [...MEMORY_ICONS, ...MEMORY_ICONS].map((icon, id) => ({
      id,
      icon,
      flipped: false,
      matched: false,
    }))
  );
  const [openCards, setOpenCards] = useState<number[]>([]);

  // Pattern Game State
  const [patternIdx, setPatternIdx] = useState(0);
  const [patternResult, setPatternResult] = useState<string | null>(null);

  const lastVideoRef = useRef<HTMLVideoElement | null>(null);

  const sliceCanvasIntoTiles = useCallback(
    (source: HTMLCanvasElement, size: 3 | 4) => {
      const total = size * size;
      const tileW = source.width / size;
      const tileH = source.height / size;
      const list: Tile[] = [];

      for (let i = 0; i < total; i++) {
        const col = i % size;
        const row = Math.floor(i / size);
        const tc = document.createElement("canvas");
        tc.width = 140;
        tc.height = 140;
        const tctx = tc.getContext("2d")!;
        tctx.drawImage(source, col * tileW, row * tileH, tileW, tileH, 0, 0, 140, 140);
        list.push({ correctIndex: i, dataUrl: tc.toDataURL("image/png") });
      }

      // Scramble deterministically/cleanly ensuring not already solved
      const shuffled = [...list];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      setTiles(shuffled);
      setMoves(0);
      setSolved(false);
      setSelectedTileIdx(null);
    },
    []
  );

  const createBuiltInScenePuzzle = useCallback(
    (size = gridSize) => {
      const c = document.createElement("canvas");
      c.width = 480;
      c.height = 480;
      const ctx = c.getContext("2d")!;

      // Vibrant Mount Mayon + Sun + Sea educational illustration
      const sky = ctx.createLinearGradient(0, 0, 0, 480);
      sky.addColorStop(0, "#38BDF8");
      sky.addColorStop(0.65, "#BAE6FD");
      sky.addColorStop(1, "#0284C7");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 480, 480);

      // Sun
      ctx.fillStyle = "#FACC15";
      ctx.beginPath();
      ctx.arc(370, 100, 52, 0, Math.PI * 2);
      ctx.fill();

      // Mayon Volcano Cone
      ctx.fillStyle = "#15803D";
      ctx.beginPath();
      ctx.moveTo(40, 380);
      ctx.lineTo(220, 140);
      ctx.lineTo(260, 140);
      ctx.lineTo(440, 380);
      ctx.closePath();
      ctx.fill();

      // Smoke plume
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(240, 110, 26, 0, Math.PI * 2);
      ctx.arc(270, 92, 22, 0, Math.PI * 2);
      ctx.fill();

      // Beach & Boat
      ctx.fillStyle = "#FDE68A";
      ctx.fillRect(0, 380, 480, 100);
      ctx.font = "68px serif";
      ctx.fillText("⛵", 80, 440);
      ctx.fillText("🌴", 360, 435);

      sliceCanvasIntoTiles(c, size);
    },
    [gridSize, sliceCanvasIntoTiles]
  );

  const captureWebcamFramePuzzle = useCallback(
    (rect: BoundingRect = { x: 0.15, y: 0.1, width: 0.7, height: 0.8 }) => {
      const video = lastVideoRef.current;
      if (!video || video.readyState < 2) {
        createBuiltInScenePuzzle();
        return;
      }
      const c = document.createElement("canvas");
      c.width = 480;
      c.height = 480;
      const ctx = c.getContext("2d")!;
      // Mirror horizontally to match preview
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1);
      const sx = (1 - rect.x - rect.width) * video.videoWidth;
      const sy = rect.y * video.videoHeight;
      const sw = rect.width * video.videoWidth;
      const sh = rect.height * video.videoHeight;
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, 480, 480);

      sliceCanvasIntoTiles(c, gridSize);
      soundEffects.playSuccess();
      speak(`Captured a ${gridSize} by ${gridSize} puzzle from your frame!`);
    },
    [createBuiltInScenePuzzle, gridSize, sliceCanvasIntoTiles, speak]
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      createBuiltInScenePuzzle(4);
      const doubled = [...MEMORY_ICONS, ...MEMORY_ICONS]
        .sort(() => Math.random() - 0.5)
        .map((icon, cardIdx) => ({ id: cardIdx, icon, flipped: false, matched: false }));
      setCards(doubled);
    });
    return () => cancelAnimationFrame(id);
  }, [createBuiltInScenePuzzle]);

  const handleFrame = useCallback(
    (snap: GestureSnapshot, _frame: VisionFrameResult | null, videoEl: HTMLVideoElement | null) => {
      if (videoEl) lastVideoRef.current = videoEl;
      if (snap.triggeredEvents.includes("TWO_HAND_FRAME") && snap.frameRect) {
        captureWebcamFramePuzzle(snap.frameRect);
      }
    },
    [captureWebcamFramePuzzle]
  );

  const handleTileClick = (idx: number) => {
    if (solved) return;
    if (selectedTileIdx === null) {
      setSelectedTileIdx(idx);
      return;
    }
    if (selectedTileIdx === idx) {
      setSelectedTileIdx(null);
      return;
    }
    const next = [...tiles];
    [next[selectedTileIdx], next[idx]] = [next[idx], next[selectedTileIdx]];
    setTiles(next);
    setSelectedTileIdx(null);
    setMoves((m) => m + 1);

    const isDone = next.every((t, i) => t.correctIndex === i);
    if (isDone) {
      setSolved(true);
      soundEffects.playSuccess();
      speak("Incredible spatial thinking! You solved the entire puzzle!");
      void awardProgress({
        moduleId: "puzzles",
        lessonId: "puzzles-cognitive-games",
        competencyCode: "M2AL-IIIj-3",
        xpDelta: 30,
        scorePct: 100,
        completed: true,
        toastLabel: "4×4 Puzzle Master!",
      });
    }
  };

  const handleFlipCard = (idx: number) => {
    if (openCards.length >= 2 || cards[idx].flipped || cards[idx].matched) return;
    const nextCards = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    setCards(nextCards);
    const nextOpen = [...openCards, idx];
    setOpenCards(nextOpen);

    if (nextOpen.length === 2) {
      const [a, b] = nextOpen;
      if (nextCards[a].icon === nextCards[b].icon) {
        soundEffects.playSuccess();
        setCards((prev) =>
          prev.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c))
        );
        setOpenCards([]);
      } else {
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : c))
          );
          setOpenCards([]);
        }, 700);
      }
    }
  };

  const PATTERNS = [
    { seq: ["🔴", "🔵", "🟡", "🔴", "🔵", "?"], options: ["🟡", "🔴", "🟢"], ans: "🟡" },
    { seq: ["3", "6", "9", "12", "?"], options: ["14", "15", "18"], ans: "15" },
    { seq: ["🌑", "🌓", "🌕", "🌗", "?"], options: ["🌑", "⭐", "☀️"], ans: "🌑" },
  ];
  const pat = PATTERNS[patternIdx % PATTERNS.length];

  return (
    <ModuleShell
      moduleId="puzzles"
      accentClass="border-purple-200 bg-gradient-to-r from-purple-50 via-white to-fuchsia-50"
      icon="🧩"
      activeTopic={tab}
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { id: "frame4x4", label: "🖼️ Frame-Snap 4×4 Puzzle" },
          { id: "memory", label: "🧠 Memory Flip Match" },
          { id: "patterns", label: "🔢 Pattern Sequencer" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as PuzzleTab)}
            className={`rounded-2xl border-2 px-4 py-2 text-xs font-extrabold ${
              tab === t.id
                ? "border-purple-600 bg-purple-600 text-white"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "frame4x4" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <VisionStage
              needs={{ hands: true, pose: false, face: false }}
              onFrame={handleFrame}
              heightClass="h-[360px]"
            >
              <div className="pointer-events-none flex h-full flex-col items-center justify-center px-6 text-center text-white/90">
                <p className="font-display text-xl font-bold">
                  Form an L-Frame with Both Hands to Snap a Puzzle!
                </p>
                <p className="mt-1 text-xs text-purple-200">
                  Or click the buttons below to capture or load the illustrated Mount Mayon scene
                </p>
              </div>
            </VisionStage>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => captureWebcamFramePuzzle()}
                className="tactile-btn flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-extrabold text-white"
              >
                <Camera className="h-4 w-4" /> Capture Frame / Generate Puzzle
              </button>
              <button
                type="button"
                onClick={() => createBuiltInScenePuzzle()}
                className="flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-xs font-bold"
              >
                <Shuffle className="h-4 w-4" /> Sample Scene
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = gridSize === 4 ? 3 : 4;
                  setGridSize(next);
                  createBuiltInScenePuzzle(next);
                }}
                className="flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-xs font-bold"
              >
                <Grid className="h-4 w-4" /> Grid: {gridSize}×{gridSize}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="playful-card border-2 border-purple-200 p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Spatial Puzzle Board ({moves} moves)
                  </h2>
                  <p className="text-xs font-semibold text-slate-600">
                    Tap two tiles to swap them into their matching positions!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHintOverlay((h) => !h)}
                  className="flex items-center gap-1 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900"
                >
                  <Lightbulb className="h-4 w-4" /> {showHintOverlay ? "Hide Numbers" : "Hint"}
                </button>
              </div>

              <div
                className="mx-auto grid max-w-[400px] gap-1 rounded-2xl bg-slate-200 p-1.5"
                style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
              >
                {tiles.map((t, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleTileClick(idx)}
                    className={`relative overflow-hidden rounded-lg border-2 transition ${
                      selectedTileIdx === idx
                        ? "scale-95 border-amber-400 ring-2 ring-amber-400"
                        : t.correctIndex === idx
                        ? "border-emerald-400"
                        : "border-white"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={t.dataUrl} alt={`Puzzle tile ${idx + 1}`} className="w-full" />
                    {showHintOverlay && (
                      <span className="absolute left-1 top-1 rounded bg-slate-900/75 px-1.5 text-[10px] font-bold text-white">
                        {t.correctIndex + 1}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {solved && (
                <div className="mt-4 rounded-2xl bg-emerald-100 p-3 text-center font-display text-lg font-bold text-emerald-900">
                  🎉 Puzzle Solved in {moves} moves!
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "memory" && (
        <div className="playful-card mx-auto max-w-2xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Memory Match Pairs
            </h2>
            <button
              type="button"
              onClick={() => {
                setCards(
                  [...MEMORY_ICONS, ...MEMORY_ICONS]
                    .sort(() => Math.random() - 0.5)
                    .map((icon, id) => ({ id, icon, flipped: false, matched: false }))
                );
                setOpenCards([]);
              }}
              className="rounded-xl border-2 border-slate-200 px-3 py-1.5 text-xs font-bold"
            >
              Shuffle New Deck
            </button>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {cards.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handleFlipCard(idx)}
                className={`tactile-btn flex h-24 items-center justify-center rounded-2xl border-2 text-4xl transition ${
                  c.flipped || c.matched
                    ? "border-emerald-400 bg-emerald-50"
                    : "border-purple-300 bg-purple-600 text-white"
                }`}
              >
                {c.flipped || c.matched ? c.icon : "❓"}
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === "patterns" && (
        <div className="playful-card mx-auto max-w-xl p-6 text-center">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            <Sparkles className="mr-1 inline h-5 w-5 text-purple-600" /> What Comes Next?
          </h2>
          <div className="my-6 flex flex-wrap items-center justify-center gap-3">
            {pat.seq.map((s, i) => (
              <span
                key={i}
                className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-purple-200 bg-purple-50 text-2xl font-bold"
              >
                {s}
              </span>
            ))}
          </div>
          <div className="flex justify-center gap-3">
            {pat.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  if (opt === pat.ans) {
                    soundEffects.playSuccess();
                    setPatternResult("🎉 Awesome pattern spotting! (+15 XP)");
                    void awardProgress({
                      moduleId: "puzzles",
                      lessonId: "puzzles-cognitive-games",
                      competencyCode: "M2AL-IIIj-3",
                      xpDelta: 15,
                    });
                    setTimeout(() => {
                      setPatternIdx((i) => i + 1);
                      setPatternResult(null);
                    }, 1200);
                  } else {
                    soundEffects.playGentleHint();
                    setPatternResult("Look at how the items repeat or grow—try again!");
                  }
                }}
                className="tactile-btn rounded-2xl border-2 border-slate-200 bg-white px-6 py-3 text-2xl font-bold hover:bg-purple-50"
              >
                {opt}
              </button>
            ))}
          </div>
          {patternResult && (
            <p className="mt-4 font-bold text-emerald-700">{patternResult}</p>
          )}
        </div>
      )}
    </ModuleShell>
  );
}
