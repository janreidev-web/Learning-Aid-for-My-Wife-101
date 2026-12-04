import assert from "node:assert/strict";
import test from "node:test";
import type { NormalizedLandmark, VisionFrameResult } from "../src/engines/cv/types";
import { GestureStateManager } from "../src/engines/gesture/GestureStateManager";
import { OneEuroFilter1D } from "../src/engines/gesture/OneEuroFilter";
import {
  analyzeGeometricShape,
  clusterStrokesIntoSymbols,
  evaluateArithmeticExpression,
  recomputeExpressionFromSymbols,
} from "../src/engines/ai/MathOCRService";
import { generateGroundedReply } from "../src/engines/ai/LearningAssistant";
import { lookupLocationAtLatLon } from "../src/engines/rendering/GlobeRenderer";
import {
  computeLevelFromXP,
  recommendDifficulty,
} from "../src/engines/gamification/GamificationEngine";
import {
  createCustomLesson,
  getProgressSummary,
  getTeacherAnalytics,
  recordActivityProgress,
} from "../src/db/repository";

function makeBlankHand(): NormalizedLandmark[] {
  return Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
}

function makePinchHand(cx = 0.5, cy = 0.5): NormalizedLandmark[] {
  const lm = makeBlankHand();
  lm[0] = { x: cx, y: cy + 0.12, z: 0 }; // wrist
  lm[9] = { x: cx, y: cy, z: 0 }; // middle mcp -> palmScale = 0.12
  lm[2] = { x: cx - 0.04, y: cy + 0.05, z: 0 };
  lm[4] = { x: cx - 0.02, y: cy - 0.06, z: 0 }; // thumb tip
  lm[5] = { x: cx - 0.03, y: cy, z: 0 };
  lm[6] = { x: cx - 0.025, y: cy - 0.03, z: 0 };
  lm[8] = { x: cx - 0.015, y: cy - 0.055, z: 0 }; // index tip very close to thumb tip
  return lm;
}

function makeOpenPalmHand(cx = 0.5, cy = 0.5): NormalizedLandmark[] {
  const lm = makeBlankHand();
  lm[0] = { x: cx, y: cy + 0.12, z: 0 };
  lm[9] = { x: cx, y: cy, z: 0 };
  lm[2] = { x: cx - 0.05, y: cy + 0.05, z: 0 };
  lm[4] = { x: cx - 0.14, y: cy - 0.01, z: 0 };
  lm[5] = { x: cx - 0.04, y: cy, z: 0 };
  lm[6] = { x: cx - 0.04, y: cy - 0.05, z: 0 };
  lm[8] = { x: cx - 0.04, y: cy - 0.11, z: 0 };
  lm[10] = { x: cx, y: cy - 0.06, z: 0 };
  lm[12] = { x: cx, y: cy - 0.13, z: 0 };
  lm[13] = { x: cx + 0.04, y: cy, z: 0 };
  lm[14] = { x: cx + 0.04, y: cy - 0.05, z: 0 };
  lm[16] = { x: cx + 0.04, y: cy - 0.11, z: 0 };
  lm[17] = { x: cx + 0.08, y: cy + 0.02, z: 0 };
  lm[18] = { x: cx + 0.08, y: cy - 0.03, z: 0 };
  lm[20] = { x: cx + 0.08, y: cy - 0.09, z: 0 };
  return lm;
}

test("OneEuroFilter smooths jittery coordinate step without NaN", () => {
  const f = new OneEuroFilter1D(1.4, 0.04, 1.0);
  const v1 = f.filter(0.5, 0);
  const v2 = f.filter(0.52, 33);
  assert.equal(v1, 0.5);
  assert.ok(v2 > 0.5 && v2 < 0.52);
});

test("GestureStateManager detects PINCH, RELEASE_PINCH, and TWO_HAND_PINCH", () => {
  const fsm = new GestureStateManager();
  const pinchFrame = (t: number, handsCount = 1): VisionFrameResult => ({
    timestampMs: t,
    hands:
      handsCount === 1
        ? [{ handedness: "Right", score: 0.95, landmarks: makePinchHand(0.5, 0.5) }]
        : [
            { handedness: "Left", score: 0.95, landmarks: makePinchHand(0.25, 0.5) },
            { handedness: "Right", score: 0.95, landmarks: makePinchHand(0.75, 0.5) },
          ],
    poseLandmarks: null,
    faceLandmarks: null,
    processingMs: 10,
  });

  fsm.processFrame(pinchFrame(0, 1));
  const s1 = fsm.processFrame(pinchFrame(70, 1));
  assert.equal(s1.activeGesture, "PINCH");
  assert.equal(s1.isPinching, true);

  // Open palm releases pinch
  const openFrame: VisionFrameResult = {
    timestampMs: 140,
    hands: [{ handedness: "Right", score: 0.95, landmarks: makeOpenPalmHand(0.5, 0.5) }],
    poseLandmarks: null,
    faceLandmarks: null,
    processingMs: 10,
  };
  const s2 = fsm.processFrame(openFrame);
  assert.ok(s2.triggeredEvents.includes("RELEASE_PINCH"));

  // Two-handed pinch summon
  fsm.processFrame(pinchFrame(220, 2));
  const s3 = fsm.processFrame(pinchFrame(320, 2));
  assert.equal(s3.activeGesture, "TWO_HAND_PINCH");
});

test("Arithmetic evaluator and geometry triangle analyzer compute accurate values", () => {
  assert.equal(evaluateArithmeticExpression("5 + 3 ="), 8);
  assert.equal(evaluateArithmeticExpression("12 ÷ 3"), 4);
  assert.equal(evaluateArithmeticExpression("4 × 2 + 1"), 9);

  // Equilateral-ish triangle stroke
  const tri = [
    [
      { x: 0.5, y: 0.2 },
      { x: 0.25, y: 0.7 },
      { x: 0.75, y: 0.7 },
      { x: 0.5, y: 0.2 },
    ],
  ];
  const shape = analyzeGeometricShape(tri);
  assert.equal(shape.shape, "triangle");
  assert.equal(shape.sides, 3);
  const angleSum = shape.anglesDeg.reduce((a, b) => a + b, 0);
  assert.ok(angleSum >= 175 && angleSum <= 185);

  const circlePts = Array.from({ length: 32 }, (_, i) => {
    const a = (i / 31) * Math.PI * 2;
    return { x: 0.5 + 0.25 * Math.cos(a), y: 0.5 + 0.25 * Math.sin(a) };
  });
  const circle = analyzeGeometricShape([circlePts]);
  assert.equal(circle.shape, "circle");

  // Recomputing expression after symbol correction
  const recomputed = recomputeExpressionFromSymbols([
    {
      char: "3",
      confidence: 0.99,
      topAlternatives: [{ char: "3", confidence: 0.99 }],
      bbox: { minX: 0.1, minY: 0.2, maxX: 0.2, maxY: 0.6 },
    },
    {
      char: "-",
      confidence: 0.97,
      topAlternatives: [{ char: "-", confidence: 0.97 }],
      bbox: { minX: 0.25, minY: 0.4, maxX: 0.35, maxY: 0.42 },
    },
    {
      char: "2",
      confidence: 0.98,
      topAlternatives: [{ char: "2", confidence: 0.98 }],
      bbox: { minX: 0.4, minY: 0.2, maxX: 0.5, maxY: 0.6 },
    },
  ]);
  assert.equal(recomputed.expression, "3 - 2");
  assert.equal(recomputed.answer, 1);

  // Two-stroke '4' where vertical stem barely touches right tip of L must cluster into 1 symbol,
  // while '3 - 2' must stay 3 separate symbols.
  const fourClusters = clusterStrokesIntoSymbols([
    [
      { x: 0.14, y: 0.35 },
      { x: 0.11, y: 0.5 },
      { x: 0.18, y: 0.5 },
    ],
    [
      { x: 0.19, y: 0.33 },
      { x: 0.19, y: 0.68 },
    ],
  ]);
  assert.equal(fourClusters.length, 1);

  const subClusters = clusterStrokesIntoSymbols([
    [
      { x: 0.1, y: 0.3 },
      { x: 0.16, y: 0.35 },
      { x: 0.1, y: 0.45 },
      { x: 0.16, y: 0.55 },
      { x: 0.1, y: 0.6 },
    ],
    [
      { x: 0.24, y: 0.45 },
      { x: 0.34, y: 0.45 },
    ],
    [
      { x: 0.42, y: 0.3 },
      { x: 0.48, y: 0.35 },
      { x: 0.42, y: 0.6 },
      { x: 0.5, y: 0.6 },
    ],
  ]);
  assert.equal(subClusters.length, 3);
});

test("Natural Earth point-in-polygon finds Philippines and Pacific Ocean", () => {
  const ph = lookupLocationAtLatLon(14.5995, 120.9842); // Manila
  assert.equal(ph.type, "country");
  assert.equal(ph.id, "608");
  assert.equal(ph.fact?.name, "Philippines");

  const pacific = lookupLocationAtLatLon(10, 160);
  assert.equal(pacific.type, "ocean");
  assert.equal(pacific.id, "pacific");
});

test("Curriculum-grounded LearningAssistant returns Socratic hints and bilingual facts", () => {
  const hintReply = generateGroundedReply("give me a hint", {
    moduleId: "anatomy",
    gradeLevel: 3,
    language: "en",
  });
  assert.ok(hintReply.message.toLowerCase().includes("clue"));

  const filReply = generateGroundedReply("heart", {
    moduleId: "anatomy",
    gradeLevel: 4,
    language: "fil",
    activeTopic: "heart",
  });
  assert.ok(filReply.message.toLowerCase().includes("puso"));
});

test("Gamification & SQLite repository persist XP, badges, and custom lessons", () => {
  const lv = computeLevelFromXP(310);
  assert.equal(lv.level, 3);
  assert.equal(recommendDifficulty([90, 95]), "challenge");
  assert.equal(recommendDifficulty([45, 50]), "easy");

  const before = getProgressSummary("student-maya");
  assert.ok(before !== null);
  const xpBefore = before.totalXp;

  const saved = recordActivityProgress({
    userId: "student-maya",
    moduleId: "math",
    lessonId: "math-air-writing",
    competencyCode: "M1NS-IIa-23",
    xpDelta: 10,
  });
  assert.equal(saved.totalXp, xpBefore + 10);

  const customId = createCustomLesson("teacher-clara", {
    title: "Test Weather Lesson",
    moduleId: "physics",
    gradeLevel: 4,
    competencyCode: "S4ES-IVf-7",
    objectives: ["Observe rotation"],
    guideText: "Spin the globe carefully",
    quiz: [],
  });
  assert.ok(customId.startsWith("custom-"));

  const analytics = getTeacherAnalytics(4);
  assert.ok(analytics.competencies.length > 0);
});
