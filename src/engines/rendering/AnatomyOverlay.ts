import { ANATOMY_ORGANS, type AnatomyOrganInfo, type BodySystemId } from "@/content/anatomy-data";
import type { NormalizedLandmark } from "@/engines/cv/types";
import type { HandAnalysis } from "@/engines/gesture/types";

export interface AnatomyDetectionOutput {
  detectedOrgan: AnatomyOrganInfo | null;
  elbowBentAngleDeg: number | null;
  handOpennessPct: number | null;
}

function mirrorX(x: number): number {
  return 1 - x;
}

function angleDeg(a: NormalizedLandmark, b: NormalizedLandmark, c: NormalizedLandmark): number {
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const dot = v1x * v2x + v1y * v2y;
  const mag = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y) || 1e-6;
  return Math.round((Math.acos(Math.max(-1, Math.min(1, dot / mag))) * 180) / Math.PI);
}

/**
 * Evaluates live spatial overlap between the student's pointing finger/hand and
 * detected face/pose anatomical landmarks, plus elbow bending and finger curling.
 */
export function evaluateAnatomyInteraction(params: {
  poseLandmarks: NormalizedLandmark[] | null;
  faceLandmarks: NormalizedLandmark[] | null;
  hands: HandAnalysis[];
}): AnatomyDetectionOutput {
  const { poseLandmarks, faceLandmarks, hands } = params;
  const primaryHand = hands[0] ?? null;

  // 1. Hand skeletal openness (0% fist -> 100% open palm)
  let handOpennessPct: number | null = null;
  if (primaryHand) {
    handOpennessPct = Math.round((primaryHand.raisedFingers / 5) * 100);
  }

  // 2. Real Elbow Flexion Detection (Pose landmarks 11-13-15 left, 12-14-16 right)
  let elbowBentAngleDeg: number | null = null;
  if (poseLandmarks && poseLandmarks.length >= 25) {
    const leftElbowAngle =
      (poseLandmarks[13]?.visibility ?? 0) > 0.4
        ? angleDeg(poseLandmarks[11], poseLandmarks[13], poseLandmarks[15])
        : 180;
    const rightElbowAngle =
      (poseLandmarks[14]?.visibility ?? 0) > 0.4
        ? angleDeg(poseLandmarks[12], poseLandmarks[14], poseLandmarks[16])
        : 180;
    elbowBentAngleDeg = Math.min(leftElbowAngle, rightElbowAngle);
  }

  const pointer = primaryHand?.indexTip ?? null;
  let detectedId: AnatomyOrganInfo["id"] | null = null;

  if (pointer && faceLandmarks && faceLandmarks.length > 350) {
    // Temple landmarks (right/left forehead sides: 54, 284)
    const templeL = { x: mirrorX(faceLandmarks[284].x), y: faceLandmarks[284].y };
    const templeR = { x: mirrorX(faceLandmarks[54].x), y: faceLandmarks[54].y };
    const nose = { x: mirrorX(faceLandmarks[1].x), y: faceLandmarks[1].y };
    const dTemple = Math.min(
      Math.hypot(pointer.x - templeL.x, pointer.y - templeL.y),
      Math.hypot(pointer.x - templeR.x, pointer.y - templeR.y)
    );
    const dNose = Math.hypot(pointer.x - nose.x, pointer.y - nose.y);

    if (dTemple < 0.085) detectedId = "temple";
    else if (dNose < 0.065) detectedId = "nose";
  }

  if (!detectedId && pointer && poseLandmarks && poseLandmarks.length >= 25) {
    const ls = { x: mirrorX(poseLandmarks[11].x), y: poseLandmarks[11].y };
    const rs = { x: mirrorX(poseLandmarks[12].x), y: poseLandmarks[12].y };
    const lh = { x: mirrorX(poseLandmarks[23].x), y: poseLandmarks[23].y };
    const rh = { x: mirrorX(poseLandmarks[24].x), y: poseLandmarks[24].y };

    const shoulderMid = { x: (ls.x + rs.x) / 2, y: (ls.y + rs.y) / 2 };
    const hipMid = { x: (lh.x + rh.x) / 2, y: (lh.y + rh.y) / 2 };
    const torsoH = Math.max(hipMid.y - shoulderMid.y, 0.18);
    const shoulderW = Math.max(Math.abs(ls.x - rs.x), 0.16);

    // Heart is slightly left of center in anatomical body (visually right in mirror!)
    const heartPos = {
      x: shoulderMid.x + shoulderW * 0.08,
      y: shoulderMid.y + torsoH * 0.28,
    };
    const lungsLeft = {
      x: shoulderMid.x - shoulderW * 0.24,
      y: shoulderMid.y + torsoH * 0.26,
    };
    const lungsRight = {
      x: shoulderMid.x + shoulderW * 0.24,
      y: shoulderMid.y + torsoH * 0.26,
    };
    const stomachPos = {
      x: shoulderMid.x,
      y: shoulderMid.y + torsoH * 0.64,
    };
    const spinePos = {
      x: shoulderMid.x,
      y: shoulderMid.y + torsoH * 0.08,
    };

    const hits: Array<{ id: AnatomyOrganInfo["id"]; d: number }> = [
      { id: "heart", d: Math.hypot(pointer.x - heartPos.x, pointer.y - heartPos.y) },
      {
        id: "lungs",
        d: Math.min(
          Math.hypot(pointer.x - lungsLeft.x, pointer.y - lungsLeft.y),
          Math.hypot(pointer.x - lungsRight.x, pointer.y - lungsRight.y)
        ),
      },
      { id: "stomach", d: Math.hypot(pointer.x - stomachPos.x, pointer.y - stomachPos.y) },
      { id: "spine", d: Math.hypot(pointer.x - spinePos.x, pointer.y - spinePos.y) },
    ];

    hits.sort((a, b) => a.d - b.d);
    if (hits[0] && hits[0].d < torsoH * 0.24) {
      detectedId = hits[0].id;
    }
  }

  // Elbow flex auto-trigger if elbow bent strongly (< 95 deg) and not pointing at face/torso
  if (!detectedId && elbowBentAngleDeg !== null && elbowBentAngleDeg < 95) {
    detectedId = "elbow";
  }

  // Open/close hand demonstration if hand is close/clear and not pointing at another organ
  if (
    !detectedId &&
    primaryHand &&
    (primaryHand.isOpenPalm || primaryHand.isClosedFist) &&
    primaryHand.palmScale > 0.14
  ) {
    detectedId = "hand";
  }

  const detectedOrgan = detectedId
    ? ANATOMY_ORGANS.find((o) => o.id === detectedId) ?? null
    : null;

  return {
    detectedOrgan,
    elbowBentAngleDeg,
    handOpennessPct,
  };
}

/**
 * Draws live aligned anatomical layers directly onto the AR overlay canvas.
 */
export function drawAnatomyOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  params: {
    poseLandmarks: NormalizedLandmark[] | null;
    faceLandmarks: NormalizedLandmark[] | null;
    hands: HandAnalysis[];
    activeLayer: BodySystemId;
    highlightedOrgan: AnatomyOrganInfo["id"] | null;
    timeMs: number;
  }
): void {
  const { poseLandmarks, faceLandmarks, hands, activeLayer, highlightedOrgan, timeMs } =
    params;
  const show = (sys: BodySystemId) => activeLayer === "all" || activeLayer === sys;
  const pulse = 1 + Math.sin(timeMs / 180) * 0.08;

  const toPx = (lm: NormalizedLandmark) => ({
    x: mirrorX(lm.x) * width,
    y: lm.y * height,
  });

  // 1. Face / Brain Temporal Highlight
  if (faceLandmarks && faceLandmarks.length > 350 && show("nervous")) {
    const forehead = toPx(faceLandmarks[10]);
    const nose = toPx(faceLandmarks[1]);
    const tL = toPx(faceLandmarks[284]);
    const tR = toPx(faceLandmarks[54]);

    ctx.save();
    ctx.strokeStyle = highlightedOrgan === "temple" ? "#E879F9" : "rgba(168,85,247,0.75)";
    ctx.fillStyle = "rgba(168,85,247,0.18)";
    ctx.lineWidth = highlightedOrgan === "temple" ? 3 : 2;
    ctx.beginPath();
    ctx.ellipse(
      forehead.x,
      forehead.y + 10,
      Math.max(28, Math.abs(tR.x - tL.x) * 0.5),
      22,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();

    // Nasal airway glow
    if (show("respiratory")) {
      ctx.fillStyle =
        highlightedOrgan === "nose" ? "rgba(56,189,248,0.6)" : "rgba(56,189,248,0.35)";
      ctx.beginPath();
      ctx.arc(nose.x, nose.y, highlightedOrgan === "nose" ? 13 : 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Torso & Limb Anatomical Layers aligned to Pose
  if (poseLandmarks && poseLandmarks.length >= 25) {
    const ls = toPx(poseLandmarks[11]);
    const rs = toPx(poseLandmarks[12]);
    const le = toPx(poseLandmarks[13]);
    const re = toPx(poseLandmarks[14]);
    const lw = toPx(poseLandmarks[15]);
    const rw = toPx(poseLandmarks[16]);
    const lh = toPx(poseLandmarks[23]);
    const rh = toPx(poseLandmarks[24]);

    const shoulderMid = { x: (ls.x + rs.x) / 2, y: (ls.y + rs.y) / 2 };
    const hipMid = { x: (lh.x + rh.x) / 2, y: (lh.y + rh.y) / 2 };
    const torsoH = Math.max(hipMid.y - shoulderMid.y, 80);
    const shoulderW = Math.max(Math.abs(ls.x - rs.x), 70);

    // Skeletal Spine, Ribs & Arm Bones
    if (show("skeletal")) {
      ctx.save();
      ctx.strokeStyle = "rgba(241, 245, 249, 0.85)";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";

      // Collarbone & arm bones
      for (const [a, b] of [
        [ls, rs],
        [ls, le],
        [le, lw],
        [rs, re],
        [re, rw],
      ]) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Vertebral spine dashes
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = highlightedOrgan === "spine" ? 8 : 6;
      ctx.strokeStyle = highlightedOrgan === "spine" ? "#818CF8" : "#F8FAFC";
      ctx.beginPath();
      ctx.moveTo(shoulderMid.x, shoulderMid.y - 14);
      ctx.lineTo(hipMid.x, hipMid.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ribcage arcs
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(226, 232, 240, 0.72)";
      for (let r = 0; r < 4; r++) {
        const ry = shoulderMid.y + torsoH * (0.14 + r * 0.09);
        const rwArc = shoulderW * (0.38 - r * 0.03);
        ctx.beginPath();
        ctx.ellipse(shoulderMid.x, ry, rwArc, 10, 0, 0, Math.PI);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Muscular Elbow Highlight
    if (show("muscular")) {
      ctx.save();
      for (const [s, e] of [
        [ls, le],
        [rs, re],
      ]) {
        const mx = (s.x + e.x) / 2;
        const my = (s.y + e.y) / 2;
        const ang = Math.atan2(e.y - s.y, e.x - s.x);
        ctx.fillStyle =
          highlightedOrgan === "elbow"
            ? "rgba(251, 113, 133, 0.78)"
            : "rgba(244, 63, 94, 0.42)";
        ctx.beginPath();
        ctx.ellipse(mx, my, Math.hypot(e.x - s.x, e.y - s.y) * 0.34, 12, ang, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Respiratory Lungs
    if (show("respiratory")) {
      const ly = shoulderMid.y + torsoH * 0.27;
      ctx.save();
      ctx.fillStyle =
        highlightedOrgan === "lungs"
          ? "rgba(56, 189, 248, 0.65)"
          : "rgba(56, 189, 248, 0.36)";
      ctx.strokeStyle = "#0284C7";
      ctx.lineWidth = 2.5;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(
          shoulderMid.x + side * shoulderW * 0.2,
          ly,
          shoulderW * 0.15 * pulse,
          torsoH * 0.16 * pulse,
          side * 0.15,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Circulatory Beating Heart
    if (show("circulatory")) {
      const hx = shoulderMid.x + shoulderW * 0.08;
      const hy = shoulderMid.y + torsoH * 0.29;
      const r = Math.max(16, shoulderW * 0.13) * pulse;
      ctx.save();
      ctx.fillStyle =
        highlightedOrgan === "heart" ? "rgba(239, 68, 68, 0.9)" : "rgba(239, 68, 68, 0.72)";
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx, hy + r * 0.7);
      ctx.bezierCurveTo(hx - r * 1.2, hy - r * 0.2, hx - r * 0.7, hy - r * 1.1, hx, hy - r * 0.45);
      ctx.bezierCurveTo(hx + r * 0.7, hy - r * 1.1, hx + r * 1.2, hy - r * 0.2, hx, hy + r * 0.7);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Digestive Stomach Pouch
    if (show("digestive")) {
      const sx = shoulderMid.x + shoulderW * 0.05;
      const sy = shoulderMid.y + torsoH * 0.63;
      ctx.save();
      ctx.fillStyle =
        highlightedOrgan === "stomach"
          ? "rgba(245, 158, 11, 0.8)"
          : "rgba(245, 158, 11, 0.45)";
      ctx.strokeStyle = "#B45309";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(sx, sy, shoulderW * 0.18, torsoH * 0.12, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3. Hand Phalanges Skeleton Overlay when exploring hand/skeletal/muscular
  if (hands.length > 0 && (show("skeletal") || show("muscular") || highlightedOrgan === "hand")) {
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [0, 9], [9, 10], [10, 11], [11, 12],
      [0, 13], [13, 14], [14, 15], [15, 16],
      [0, 17], [17, 18], [18, 19], [19, 20],
    ];
    ctx.save();
    for (const hand of hands) {
      ctx.strokeStyle = highlightedOrgan === "hand" ? "#34D399" : "rgba(248, 250, 252, 0.85)";
      ctx.lineWidth = 3;
      for (const [a, b] of connections) {
        const p1 = toPx(hand.landmarks[a]);
        const p2 = toPx(hand.landmarks[b]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      for (const lm of hand.landmarks) {
        const p = toPx(lm);
        ctx.fillStyle = "#F59E0B";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
