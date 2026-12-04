import * as tf from "@tensorflow/tfjs";

export interface StrokePoint {
  x: number;
  y: number;
}

export interface RecognizedSymbol {
  char: string;
  confidence: number;
  topAlternatives: Array<{ char: string; confidence: number }>;
  bbox: { minX: number; minY: number; maxX: number; maxY: number };
}

export interface MathRecognitionResult {
  expression: string;
  answer: number | null;
  symbols: RecognizedSymbol[];
  overallConfidence: number;
  needsConfirmation: boolean;
  explanation: { en: string[]; fil: string[] };
}

export interface ShapeAnalysisResult {
  shape: "circle" | "triangle" | "square" | "rectangle" | "polygon" | "unknown";
  confidence: number;
  sides: number;
  anglesDeg: number[];
  sideRatios: number[];
  triangleType?: "Equilateral" | "Isosceles" | "Scalene";
  description: { en: string; fil: string };
}

const DISPLAY_MAP: Record<string, string> = {
  x: "×",
  div: "÷",
};

function mapLabel(raw: string): string {
  return DISPLAY_MAP[raw] ?? raw;
}

function getBBox(strokes: StrokePoint[][]) {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const s of strokes) {
    for (const p of s) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
  }
  return { minX, minY, maxX, maxY };
}

function scaleStrokesByAspect(
  strokes: StrokePoint[][],
  aspectRatio: number
): StrokePoint[][] {
  if (Math.abs(aspectRatio - 1) < 1e-3) return strokes;
  return strokes.map((s) => s.map((p) => ({ x: p.x * aspectRatio, y: p.y })));
}

function pointToSegDist(p: StrokePoint, a: StrokePoint, b: StrokePoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-10) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function minPolylineDistance(strokesA: StrokePoint[][], strokeB: StrokePoint[]): number {
  let best = Infinity;
  for (const sa of strokesA) {
    for (let i = 0; i < sa.length; i++) {
      const pa = sa[i];
      for (let j = 0; j < strokeB.length; j++) {
        best = Math.min(best, Math.hypot(pa.x - strokeB[j].x, pa.y - strokeB[j].y));
        if (j + 1 < strokeB.length) {
          best = Math.min(best, pointToSegDist(pa, strokeB[j], strokeB[j + 1]));
        }
      }
      if (i + 1 < sa.length) {
        for (const pb of strokeB) {
          best = Math.min(best, pointToSegDist(pb, sa[i], sa[i + 1]));
        }
      }
    }
  }
  return best;
}

export function clusterStrokesIntoSymbols(strokes: StrokePoint[][]): StrokePoint[][][] {
  const nonEmpty = strokes.filter((s) => s.length >= 1);
  if (nonEmpty.length === 0) return [];

  const boxes = nonEmpty.map((s) => {
    const b = getBBox([s]);
    return {
      stroke: s,
      ...b,
      w: Math.max(b.maxX - b.minX, 0.005),
      h: Math.max(b.maxY - b.minY, 0.005),
      cx: (b.minX + b.maxX) / 2,
    };
  });

  boxes.sort((a, b) => a.cx - b.cx);

  const heights = boxes.map((b) => b.h).sort((a, b) => a - b);
  const medianH = Math.max(heights[Math.floor(heights.length / 2)] ?? 0.12, 0.06);

  const groups: Array<{
    strokes: StrokePoint[][];
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  }> = [];

  for (const item of boxes) {
    let merged = false;
    for (const g of groups) {
      const gW = Math.max(g.maxX - g.minX, 0.005);
      const overlapX = Math.min(g.maxX, item.maxX) - Math.max(g.minX, item.minX);
      const overlapY = Math.min(g.maxY, item.maxY) - Math.max(g.minY, item.minY);
      const minW = Math.min(gW, item.w);
      const itemIsDot = item.w < medianH * 0.3 && item.h < medianH * 0.3;
      const groupIsDot = gW < medianH * 0.3 && g.maxY - g.minY < medianH * 0.3;
      const itemIsFlatBar = item.w > item.h * 2.5;

      const isStrongXOverlap = overlapX > minW * 0.2;
      const isDotNearBar =
        (itemIsDot && item.cx >= g.minX - 0.03 && item.cx <= g.maxX + 0.03) ||
        (groupIsDot && (g.minX + g.maxX) / 2 >= item.minX - 0.03 && (g.minX + g.maxX) / 2 <= item.maxX + 0.03);
      const minDist = minPolylineDistance(g.strokes, item.stroke);
      const isTouchingNonMinus =
        minDist < Math.max(0.035, medianH * 0.12) &&
        overlapY > -0.02 &&
        !(itemIsFlatBar && overlapX <= 0);

      if (isStrongXOverlap || isDotNearBar || isTouchingNonMinus) {
        g.strokes.push(item.stroke);
        g.minX = Math.min(g.minX, item.minX);
        g.maxX = Math.max(g.maxX, item.maxX);
        g.minY = Math.min(g.minY, item.minY);
        g.maxY = Math.max(g.maxY, item.maxY);
        merged = true;
        break;
      }
    }
    if (!merged) {
      groups.push({
        strokes: [item.stroke],
        minX: item.minX,
        maxX: item.maxX,
        minY: item.minY,
        maxY: item.maxY,
      });
    }
  }

  groups.sort((a, b) => a.minX - b.minX);
  return groups.map((g) => g.strokes);
}

function rasterizeCluster(strokes: StrokePoint[][], size = 28): Float32Array {
  const hi = size * 2;
  const { minX, minY, maxX, maxY } = getBBox(strokes);
  const w = Math.max(maxX - minX, 1e-4);
  const h = Math.max(maxY - minY, 1e-4);

  const hiCanvas = document.createElement("canvas");
  hiCanvas.width = hi;
  hiCanvas.height = hi;
  const ctx = hiCanvas.getContext("2d");
  if (!ctx) return new Float32Array(size * size);

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, hi, hi);

  const pad = hi * 0.14;
  const scale = (hi - 2 * pad) / Math.max(w, h);
  const ox = (hi - w * scale) * 0.5 - minX * scale;
  const oy = (hi - h * scale) * 0.5 - minY * scale;

  ctx.strokeStyle = "#FFFFFF";
  ctx.fillStyle = "#FFFFFF";
  ctx.lineWidth = 4.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const s of strokes) {
    if (s.length === 1) {
      ctx.beginPath();
      ctx.arc(s[0].x * scale + ox, s[0].y * scale + oy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(s[0].x * scale + ox, s[0].y * scale + oy);
      for (let i = 1; i < s.length; i++) {
        ctx.lineTo(s[i].x * scale + ox, s[i].y * scale + oy);
      }
      ctx.stroke();
    }
  }

  const loCanvas = document.createElement("canvas");
  loCanvas.width = size;
  loCanvas.height = size;
  const lctx = loCanvas.getContext("2d");
  if (!lctx) return new Float32Array(size * size);

  lctx.drawImage(hiCanvas, 0, 0, size, size);
  const imgData = lctx.getImageData(0, 0, size, size).data;
  const out = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    out[i] = imgData[i * 4] / 255.0;
  }
  return out;
}

export function evaluateArithmeticExpression(exprRaw: string): number | null {
  const cleaned = exprRaw
    .replace(/=/g, "")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/\s+/g, "");

  // Strict grammar check: numbers separated by +, -, *, /
  if (!/^\d+(?:[+\-*/]\d+)*$/.test(cleaned)) {
    return null;
  }

  const tokens = cleaned.match(/\d+|[+\-*/]/g);
  if (!tokens || tokens.length === 0) return null;

  // Apply * and / first (order of operations)
  const mdStack: Array<number | string> = [];
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    if (t === "*" || t === "/") {
      const left = Number(mdStack.pop());
      const right = Number(tokens[i + 1]);
      if (Number.isNaN(left) || Number.isNaN(right)) return null;
      if (t === "/" && right === 0) return null;
      mdStack.push(t === "*" ? left * right : Math.round((left / right) * 100) / 100);
      i += 2;
    } else {
      mdStack.push(t === "+" || t === "-" ? t : Number(t));
      i += 1;
    }
  }

  let acc = Number(mdStack[0]);
  for (let j = 1; j < mdStack.length; j += 2) {
    const op = mdStack[j];
    const rhs = Number(mdStack[j + 1]);
    if (op === "+") acc += rhs;
    else if (op === "-") acc -= rhs;
  }
  return Number.isFinite(acc) ? acc : null;
}

export function buildMathExplanation(
  expr: string,
  answer: number | null
): { en: string[]; fil: string[] } {
  const match = expr.replace(/=/g, "").trim().match(/^(\d+)\s*([+\-×÷])\s*(\d+)$/);
  if (!match || answer === null) {
    return {
      en: [
        `Recognized expression: ${expr || "—"}`,
        answer !== null ? `Final answer: ${answer}` : "Try writing a clean math expression like 5 + 3.",
      ],
      fil: [
        `Nabasa na ekspresyon: ${expr || "—"}`,
        answer !== null ? `Sagot: ${answer}` : "Subukang magsulat ng tulad ng 5 + 3.",
      ],
    };
  }

  const a = Number(match[1]);
  const op = match[2];
  const b = Number(match[3]);

  if (op === "+") {
    return {
      en: [
        `Step 1: Start with ${a} objects in your first group.`,
        `Step 2: Add ${b} more objects together.`,
        `Step 3: Count them all: ${a} + ${b} = ${answer}!`,
      ],
      fil: [
        `Hakbang 1: Magsimula sa ${a} bagay sa unang pangkat.`,
        `Hakbang 2: Dagdagan ng ${b} pang bagay.`,
        `Hakbang 3: Bilangin lahat: ${a} + ${b} = ${answer}!`,
      ],
    };
  }
  if (op === "-") {
    return {
      en: [
        `Step 1: Start with ${a} objects.`,
        `Step 2: Take away ${b} objects from the group.`,
        `Step 3: ${answer} objects remain: ${a} - ${b} = ${answer}!`,
      ],
      fil: [
        `Hakbang 1: Magsimula sa ${a} bagay.`,
        `Hakbang 2: Mag-alis ng ${b} bagay mula sa pangkat.`,
        `Hakbang 3: May natirang ${answer} bagay: ${a} - ${b} = ${answer}!`,
      ],
    };
  }
  if (op === "×") {
    return {
      en: [
        `Step 1: Make ${a} equal groups.`,
        `Step 2: Place ${b} objects inside each group.`,
        `Step 3: Skip-count all groups to get ${a} × ${b} = ${answer}!`,
      ],
      fil: [
        `Hakbang 1: Gumawa ng ${a} pantay na pangkat.`,
        `Hakbang 2: Maglagay ng ${b} bagay sa bawat pangkat.`,
        `Hakbang 3: Kabuuang bilang ay ${a} × ${b} = ${answer}!`,
      ],
    };
  }
  return {
    en: [
      `Step 1: Start with ${a} total objects.`,
      `Step 2: Share them equally into ${b} groups.`,
      `Step 3: Each group gets ${answer}: ${a} ÷ ${b} = ${answer}!`,
    ],
    fil: [
      `Hakbang 1: Magsimula sa ${a} bagay.`,
      `Hakbang 2: Hatiin nang pantay sa ${b} pangkat.`,
      `Hakbang 3: Bawat pangkat ay may ${answer}: ${a} ÷ ${b} = ${answer}!`,
    ],
  };
}

/**
 * Geometric Shape Analyzer using Ramer-Douglas-Peucker simplification & isoperimetric circularity.
 */
export function analyzeGeometricShape(
  strokes: StrokePoint[][],
  aspectRatio = 1
): ShapeAnalysisResult {
  const flat = scaleStrokesByAspect(strokes, aspectRatio).flat();
  if (flat.length < 3) {
    return {
      shape: "unknown",
      confidence: 0,
      sides: 0,
      anglesDeg: [],
      sideRatios: [],
      description: {
        en: "Draw a larger closed shape to inspect its sides and angles.",
        fil: "Gumuhit ng mas malaking saradong hugis upang masuri ang mga gilid at sulok.",
      },
    };
  }

  const bbox = getBBox([flat]);
  const diag = Math.hypot(bbox.maxX - bbox.minX, bbox.maxY - bbox.minY);
  if (diag < 0.05) {
    return {
      shape: "unknown",
      confidence: 0,
      sides: 0,
      anglesDeg: [],
      sideRatios: [],
      description: { en: "Shape too small—try drawing bigger!", fil: "Masyadong maliit—lakihan ang guhit!" },
    };
  }

  // Compute perimeter & shoelace area on closed polygon
  const closed = [...flat];
  if (Math.hypot(closed[0].x - closed[closed.length - 1].x, closed[0].y - closed[closed.length - 1].y) > diag * 0.04) {
    closed.push(closed[0]);
  }

  let perimeter = 0;
  let area2 = 0;
  for (let i = 0; i < closed.length - 1; i++) {
    const p1 = closed[i];
    const p2 = closed[i + 1];
    perimeter += Math.hypot(p2.x - p1.x, p2.y - p1.y);
    area2 += p1.x * p2.y - p2.x * p1.y;
  }
  const area = Math.abs(area2) * 0.5;
  const circularity = perimeter > 0 ? (4 * Math.PI * area) / (perimeter * perimeter) : 0;

  if (circularity > 0.74) {
    return {
      shape: "circle",
      confidence: Math.min(0.98, circularity),
      sides: 0,
      anglesDeg: [],
      sideRatios: [],
      description: {
        en: "Circle! Every point on its curved edge is equally distant from the center (0 straight sides, 0 corners).",
        fil: "Bilog! Ang bawat punto sa gilid nito ay pantay ang layo mula sa gitna (walang tuwid na gilid).",
      },
    };
  }

  // Ramer-Douglas-Peucker simplification handling closed loops cleanly
  const rdp = (pts: StrokePoint[], eps: number): StrokePoint[] => {
    if (pts.length < 3) return pts;
    const a = pts[0];
    const b = pts[pts.length - 1];
    const abLen = Math.hypot(b.x - a.x, b.y - a.y);
    let maxD = 0;
    let maxIdx = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i];
      const d =
        abLen < 1e-4
          ? Math.hypot(p.x - a.x, p.y - a.y)
          : Math.abs((b.y - a.y) * p.x - (b.x - a.x) * p.y + b.x * a.y - b.y * a.x) / abLen;
      if (d > maxD) {
        maxD = d;
        maxIdx = i;
      }
    }
    if (maxD > eps) {
      const left = rdp(pts.slice(0, maxIdx + 1), eps);
      const right = rdp(pts.slice(maxIdx), eps);
      return [...left.slice(0, -1), ...right];
    }
    return [a, b];
  };

  let simplified: StrokePoint[];
  const endGap = Math.hypot(
    flat[0].x - flat[flat.length - 1].x,
    flat[0].y - flat[flat.length - 1].y
  );
  if (endGap < diag * 0.14 && flat.length >= 4) {
    let farIdx = 1;
    let farDist = 0;
    for (let i = 1; i < flat.length - 1; i++) {
      const d = Math.hypot(flat[i].x - flat[0].x, flat[i].y - flat[0].y);
      if (d > farDist) {
        farDist = d;
        farIdx = i;
      }
    }
    const h1 = rdp(flat.slice(0, farIdx + 1), diag * 0.055);
    const h2 = rdp(flat.slice(farIdx), diag * 0.055);
    simplified = [...h1.slice(0, -1), ...h2.slice(0, -1)];
  } else {
    simplified = rdp(flat, diag * 0.055);
    if (
      simplified.length > 2 &&
      Math.hypot(
        simplified[0].x - simplified[simplified.length - 1].x,
        simplified[0].y - simplified[simplified.length - 1].y
      ) <
        diag * 0.14
    ) {
      simplified = simplified.slice(0, -1);
    }
  }

  const n = simplified.length;
  if (n < 3) {
    return {
      shape: "unknown",
      confidence: 0.3,
      sides: n,
      anglesDeg: [],
      sideRatios: [],
      description: {
        en: "Try closing all corners of your shape cleanly!",
        fil: "Subukang isara nang maayos ang mga sulok ng iyong hugis!",
      },
    };
  }

  const sidesLen: number[] = [];
  const anglesDeg: number[] = [];
  for (let i = 0; i < n; i++) {
    const prev = simplified[(i - 1 + n) % n];
    const curr = simplified[i];
    const next = simplified[(i + 1) % n];
    sidesLen.push(Math.hypot(next.x - curr.x, next.y - curr.y));

    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const dot = v1x * v2x + v1y * v2y;
    const mag = (Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)) || 1e-6;
    const ang = (Math.acos(Math.max(-1, Math.min(1, dot / mag))) * 180) / Math.PI;
    anglesDeg.push(Math.round(ang));
  }

  const avgSide = sidesLen.reduce((a, b) => a + b, 0) / n || 1;
  const sideRatios = sidesLen.map((s) => Math.round((s / avgSide) * 100) / 100);

  if (n === 3) {
    const maxDiff = Math.max(...sideRatios) - Math.min(...sideRatios);
    const triangleType =
      maxDiff < 0.2 ? "Equilateral" : maxDiff < 0.45 ? "Isosceles" : "Scalene";
    return {
      shape: "triangle",
      confidence: 0.9,
      sides: 3,
      anglesDeg,
      sideRatios,
      triangleType,
      description: {
        en: `${triangleType} Triangle! It has 3 straight sides and 3 angles (${anglesDeg.join("°, ")}°) adding up to ~180°.`,
        fil: `Tatsulok (${triangleType})! Mayroon itong 3 tuwid na gilid at 3 sulok (${anglesDeg.join("°, ")}°) na may kabuuang 180°.`,
      },
    };
  }

  if (n === 4) {
    const w = bbox.maxX - bbox.minX;
    const h = bbox.maxY - bbox.minY;
    const ratio = Math.min(w, h) / Math.max(w, h, 1e-4);
    const isSquare = ratio > 0.78;
    return {
      shape: isSquare ? "square" : "rectangle",
      confidence: 0.88,
      sides: 4,
      anglesDeg,
      sideRatios,
      description: isSquare
        ? {
            en: `Square! 4 equal sides and 4 corners near 90° (${anglesDeg.join("°, ")}°).`,
            fil: `Parisukat! May 4 na pantay na gilid at 4 na sulok na malapit sa 90°.`,
          }
        : {
            en: `Rectangle! 4 sides where opposite sides are equal and corners are ~90°.`,
            fil: `Parihaba! May 4 na gilid kung saan magkatapat ay magkasinghaba at may 90° na sulok.`,
          },
    };
  }

  return {
    shape: "polygon",
    confidence: 0.72,
    sides: n,
    anglesDeg,
    sideRatios,
    description: {
      en: `${n}-sided Polygon detected with angles ${anglesDeg.join("°, ")}°!`,
      fil: `Hugis na may ${n} gilid at mga sulok na ${anglesDeg.join("°, ")}°!`,
    },
  };
}

export function recomputeExpressionFromSymbols(
  symbols: RecognizedSymbol[]
): MathRecognitionResult {
  if (symbols.length === 0) {
    return {
      expression: "",
      answer: null,
      symbols: [],
      overallConfidence: 0,
      needsConfirmation: false,
      explanation: buildMathExplanation("", null),
    };
  }
  const rawExpr = symbols.map((s) => s.char).join("");
  const formatted = rawExpr.replace(/([+\-×÷=])/g, " $1 ").replace(/\s+/g, " ").trim();
  const answer = evaluateArithmeticExpression(formatted);
  const minConf = Math.min(...symbols.map((s) => s.confidence));
  const avgConf = symbols.reduce((a, s) => a + s.confidence, 0) / symbols.length;

  return {
    expression: formatted,
    answer,
    symbols,
    overallConfidence: avgConf,
    needsConfirmation: minConf < 0.62,
    explanation: buildMathExplanation(formatted, answer),
  };
}

class MathOCRService {
  private model: tf.LayersModel | null = null;
  private labels: string[] = [];
  private loading: Promise<void> | null = null;

  public async ensureLoaded(): Promise<void> {
    if (this.model) return;
    if (this.loading) return this.loading;

    this.loading = (async () => {
      const [model, metaRes] = await Promise.all([
        tf.loadLayersModel("/models/math-ocr/model.json?v=4"),
        fetch("/models/math-ocr/labels.json?v=4", { cache: "no-store" }),
      ]);
      const meta = (await metaRes.json()) as { labels: string[] };
      this.model = model;
      this.labels = meta.labels;
    })();

    try {
      await this.loading;
    } finally {
      this.loading = null;
    }
  }

  public async recognizeExpression(
    strokes: StrokePoint[][],
    aspectRatio = 1.65
  ): Promise<MathRecognitionResult> {
    await this.ensureLoaded();
    const scaled = scaleStrokesByAspect(strokes, aspectRatio);
    const clusters = clusterStrokesIntoSymbols(scaled);
    if (clusters.length === 0 || !this.model) {
      return recomputeExpressionFromSymbols([]);
    }

    const symbols: RecognizedSymbol[] = [];
    for (const cluster of clusters) {
      const bbox = getBBox(cluster);
      const w = bbox.maxX - bbox.minX;
      const h = bbox.maxY - bbox.minY;

      // Clean flat minus guard for single horizontal strokes
      if (cluster.length === 1 && w > h * 2.8 && w > 0.03) {
        symbols.push({
          char: "-",
          confidence: 0.97,
          topAlternatives: [
            { char: "-", confidence: 0.97 },
            { char: "=", confidence: 0.02 },
          ],
          bbox,
        });
        continue;
      }

      const grid = rasterizeCluster(cluster, 28);
      const probs = tf.tidy(() => {
        const input = tf.tensor4d(grid, [1, 28, 28, 1]);
        const out = this.model!.predict(input) as tf.Tensor;
        return Array.from(out.dataSync());
      });

      const ranked = probs
        .map((p, idx) => ({ char: mapLabel(this.labels[idx] ?? "?"), confidence: p }))
        .sort((a, b) => b.confidence - a.confidence);

      symbols.push({
        char: ranked[0].char,
        confidence: ranked[0].confidence,
        topAlternatives: ranked.slice(0, 4),
        bbox,
      });
    }

    return recomputeExpressionFromSymbols(symbols);
  }
}

export const mathOCRService = new MathOCRService();
