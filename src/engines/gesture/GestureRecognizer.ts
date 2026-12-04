import type { NormalizedLandmark, TrackedHand } from "@/engines/cv/types";
import { Point2DFilter } from "./OneEuroFilter";
import type { BoundingRect, CursorPoint, HandAnalysis } from "./types";

function dist2D(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function mirrorPoint(lm: NormalizedLandmark): CursorPoint {
  return { x: 1 - lm.x, y: lm.y };
}

/**
 * Evaluates scale-invariant hand anatomy & discrete/continuous gesture features.
 */
export class GestureRecognizer {
  private cursorFilters = new Map<string, Point2DFilter>();
  private pinchMemory = new Map<string, boolean>();
  private swipeHistory: Array<{ x: number; y: number; t: number }> = [];

  private getFilter(key: string): Point2DFilter {
    let filter = this.cursorFilters.get(key);
    if (!filter) {
      filter = new Point2DFilter(1.5, 0.04, 1.0);
      this.cursorFilters.set(key, filter);
    }
    return filter;
  }

  public analyzeHand(hand: TrackedHand, timestampMs: number, slotKey: string): HandAnalysis {
    const lm = hand.landmarks;
    const wrist = lm[0];
    const middleMcp = lm[9];
    const palmScale = Math.max(dist2D(wrist, middleMcp), 0.035);

    const fingerExtended = (mcpIdx: number, pipIdx: number, tipIdx: number): boolean => {
      const tipWrist = dist2D(lm[tipIdx], wrist);
      const pipWrist = dist2D(lm[pipIdx], wrist);
      const tipMcp = dist2D(lm[tipIdx], lm[mcpIdx]);
      const pipMcp = dist2D(lm[pipIdx], lm[mcpIdx]);
      return tipWrist > pipWrist * 1.11 && tipMcp > pipMcp * 1.18;
    };

    const index = fingerExtended(5, 6, 8);
    const middle = fingerExtended(9, 10, 12);
    const ring = fingerExtended(13, 14, 16);
    const pinky = fingerExtended(17, 18, 20);

    // Thumb extension measured radially from pinky MCP & index MCP (handedness-safe)
    const thumbAwayPinky = dist2D(lm[4], lm[17]) / palmScale;
    const thumbAwayIndex = dist2D(lm[4], lm[5]) / palmScale;
    const thumbTipWrist = dist2D(lm[4], wrist) / palmScale;
    const thumb = thumbAwayPinky > 0.82 && thumbAwayIndex > 0.38 && thumbTipWrist > 0.72;

    const pinchRatio = dist2D(lm[4], lm[8]) / palmScale;
    const wasPinching = this.pinchMemory.get(slotKey) ?? false;
    // Hysteresis prevents pinch flicker around threshold
    const isPinching = wasPinching ? pinchRatio < 0.48 : pinchRatio < 0.36;
    this.pinchMemory.set(slotKey, isPinching);

    const raisedFingers =
      (thumb ? 1 : 0) +
      (index ? 1 : 0) +
      (middle ? 1 : 0) +
      (ring ? 1 : 0) +
      (pinky ? 1 : 0);

    const isOpenPalm = thumb && index && middle && ring && pinky && pinchRatio > 0.55;
    const isIndexPoint = index && !middle && !ring && !pinky && !isPinching;
    const isThumbsUp =
      thumb &&
      !index &&
      !middle &&
      !ring &&
      !pinky &&
      lm[4].y < lm[2].y - palmScale * 0.22;
    const isClosedFist =
      !index &&
      !middle &&
      !ring &&
      !pinky &&
      !isThumbsUp &&
      dist2D(lm[4], lm[9]) < palmScale * 0.72;

    // L-frame shape for TWO_HAND_FRAME: thumb & index extended roughly perpendicular, others curled
    let isLFrame = false;
    if (thumb && index && !middle && !ring && !pinky && !isPinching) {
      const vx1 = lm[8].x - lm[5].x;
      const vy1 = lm[8].y - lm[5].y;
      const vx2 = lm[4].x - lm[2].x;
      const vy2 = lm[4].y - lm[2].y;
      const len1 = Math.hypot(vx1, vy1) || 1;
      const len2 = Math.hypot(vx2, vy2) || 1;
      const cosAng = Math.abs((vx1 * vx2 + vy1 * vy2) / (len1 * len2));
      isLFrame = cosAng < 0.68;
    }

    const rawIndex = mirrorPoint(lm[8]);
    const smoothedIndex = this.getFilter(slotKey).filter(
      rawIndex.x,
      rawIndex.y,
      timestampMs
    );

    const rawPalm = mirrorPoint({
      x: (lm[0].x + lm[5].x + lm[9].x + lm[17].x) / 4,
      y: (lm[0].y + lm[5].y + lm[9].y + lm[17].y) / 4,
      z: 0,
    });

    return {
      handedness: hand.handedness,
      confidence: hand.score,
      palmScale,
      pinchRatio,
      isPinching,
      isOpenPalm,
      isIndexPoint,
      isThumbsUp,
      isClosedFist,
      isLFrame,
      raisedFingers,
      fingerStates: { thumb, index, middle, ring, pinky },
      indexTip: {
        x: Math.min(1, Math.max(0, smoothedIndex.x)),
        y: Math.min(1, Math.max(0, smoothedIndex.y)),
      },
      palmCenter: rawPalm,
      landmarks: lm,
    };
  }

  public detectSwipe(
    primaryPalm: CursorPoint | null,
    timestampMs: number
  ): "left" | "right" | null {
    if (!primaryPalm) {
      this.swipeHistory = [];
      return null;
    }

    this.swipeHistory.push({ x: primaryPalm.x, y: primaryPalm.y, t: timestampMs });
    this.swipeHistory = this.swipeHistory.filter((p) => timestampMs - p.t <= 220);

    if (this.swipeHistory.length < 4) return null;

    const first = this.swipeHistory[0];
    const last = this.swipeHistory[this.swipeHistory.length - 1];
    const dt = (last.t - first.t) / 1000;
    if (dt < 0.06) return null;

    const dx = last.x - first.x;
    const dy = last.y - first.y;
    const vx = dx / dt;

    if (Math.abs(dx) > 0.16 && Math.abs(vx) > 0.78 && Math.abs(dy) < Math.abs(dx) * 0.65) {
      this.swipeHistory = [];
      return dx > 0 ? "right" : "left";
    }
    return null;
  }

  public computeFrameRect(hands: HandAnalysis[]): BoundingRect | null {
    if (hands.length < 2) return null;
    const [h1, h2] = hands;
    if (!h1.isLFrame || !h2.isLFrame) return null;

    const xs = [h1.indexTip.x, h1.palmCenter.x, h2.indexTip.x, h2.palmCenter.x];
    const ys = [h1.indexTip.y, h1.palmCenter.y, h2.indexTip.y, h2.palmCenter.y];
    const minX = Math.max(0.02, Math.min(...xs));
    const maxX = Math.min(0.98, Math.max(...xs));
    const minY = Math.max(0.02, Math.min(...ys));
    const maxY = Math.min(0.98, Math.max(...ys));
    const width = maxX - minX;
    const height = maxY - minY;

    if (width < 0.16 || height < 0.14) return null;
    return { x: minX, y: minY, width, height };
  }

  public reset(): void {
    this.cursorFilters.clear();
    this.pinchMemory.clear();
    this.swipeHistory = [];
  }
}
