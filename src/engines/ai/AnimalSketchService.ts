import * as tf from "@tensorflow/tfjs";
import type { StrokePoint } from "./MathOCRService";

export interface AnimalPrediction {
  label: string;
  confidence: number;
}

export interface AnimalRecognitionResult {
  topLabel: string;
  topConfidence: number;
  candidates: AnimalPrediction[];
  needsConfirmation: boolean;
}

function rasterizeAnimalStrokes(
  strokes: StrokePoint[][],
  size = 32,
  aspectRatio = 1.65
): Float32Array {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;

  const scaled = strokes.map((s) =>
    s.map((p) => ({ x: p.x * aspectRatio, y: p.y }))
  );

  for (const s of scaled) {
    for (const p of s) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
  }

  if (!Number.isFinite(minX)) return new Float32Array(size * size);
  const w = Math.max(maxX - minX, 1e-4);
  const h = Math.max(maxY - minY, 1e-4);

  const hi = size * 2;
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
  ctx.lineWidth = 4.8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const s of scaled) {
    if (s.length === 1) {
      ctx.beginPath();
      ctx.arc(s[0].x * scale + ox, s[0].y * scale + oy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.length > 1) {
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
  const data = lctx.getImageData(0, 0, size, size).data;
  const out = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    out[i] = data[i * 4] / 255.0;
  }
  return out;
}

class AnimalSketchService {
  private model: tf.LayersModel | null = null;
  private labels: string[] = [];
  private loading: Promise<void> | null = null;

  public async ensureLoaded(): Promise<void> {
    if (this.model) return;
    if (this.loading) return this.loading;

    this.loading = (async () => {
      const [model, metaRes] = await Promise.all([
        tf.loadLayersModel("/models/animal-sketch/model.json"),
        fetch("/models/animal-sketch/labels.json"),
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

  public async classifyDrawing(
    strokes: StrokePoint[][],
    aspectRatio = 1.65
  ): Promise<AnimalRecognitionResult> {
    await this.ensureLoaded();
    const nonEmpty = strokes.filter((s) => s.length >= 2);
    if (nonEmpty.length === 0 || !this.model) {
      return {
        topLabel: "unknown",
        topConfidence: 0,
        candidates: [],
        needsConfirmation: true,
      };
    }

    const grid = rasterizeAnimalStrokes(nonEmpty, 32, aspectRatio);
    const probs = tf.tidy(() => {
      const input = tf.tensor4d(grid, [1, 32, 32, 1]);
      const out = this.model!.predict(input) as tf.Tensor;
      return Array.from(out.dataSync());
    });

    const candidates: AnimalPrediction[] = probs
      .map((p, idx) => ({ label: this.labels[idx] ?? "unknown", confidence: p }))
      .sort((a, b) => b.confidence - a.confidence);

    const top1 = candidates[0] ?? { label: "unknown", confidence: 0 };
    const top2 = candidates[1] ?? { label: "unknown", confidence: 0 };

    const needsConfirmation =
      top1.confidence < 0.55 || top1.confidence - top2.confidence < 0.15;

    return {
      topLabel: top1.label,
      topConfidence: top1.confidence,
      candidates: candidates.slice(0, 4),
      needsConfirmation,
    };
  }
}

export const animalSketchService = new AnimalSketchService();
