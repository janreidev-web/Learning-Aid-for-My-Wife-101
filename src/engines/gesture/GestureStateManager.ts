import type { VisionFrameResult } from "@/engines/cv/types";
import { GestureRecognizer } from "./GestureRecognizer";
import { OneEuroFilter1D } from "./OneEuroFilter";
import type {
  GestureSnapshot,
  GestureType,
  HandAnalysis,
  InteractionFSMState,
} from "./types";

interface HoldTracker {
  candidate: GestureType;
  sinceMs: number;
}

const DEBOUNCE_MS: Record<GestureType, number> = {
  NONE: 0,
  INDEX_POINT: 55,
  PINCH: 45,
  RELEASE_PINCH: 45,
  TWO_HAND_PINCH: 70,
  HANDS_APART: 0,
  HANDS_CLOSER: 0,
  OPEN_PALM: 150,
  HORIZONTAL_SWIPE: 0,
  TWO_HAND_FRAME: 240,
  THUMBS_UP: 180,
  CLOSED_FIST: 180,
};

const COOLDOWN_MS: Partial<Record<GestureType, number>> = {
  OPEN_PALM: 700,
  HORIZONTAL_SWIPE: 550,
  TWO_HAND_FRAME: 1200,
  THUMBS_UP: 900,
  CLOSED_FIST: 900,
};

/**
 * Centralized Gesture Finite State Machine with debouncing, cooldowns, and smoothing.
 */
export class GestureStateManager {
  private recognizer = new GestureRecognizer();
  private spanFilter = new OneEuroFilter1D(1.6, 0.05, 1.0);
  private hold: HoldTracker = { candidate: "NONE", sinceMs: 0 };
  private cooldownUntil = new Map<GestureType, number>();
  private lastStableGesture: GestureType = "NONE";
  private prevWasPinching = false;
  private prevTwoHandSpan: number | null = null;
  private fsmState: InteractionFSMState = "IDLE";

  public processFrame(frame: VisionFrameResult): GestureSnapshot {
    const now = frame.timestampMs;

    // Sort confidently detected hands (> 0.55 confidence)
    const validHands = frame.hands
      .filter((h) => h.score >= 0.55)
      .sort((a, b) => b.score - a.score);

    const analyses: HandAnalysis[] = validHands.map((hand, idx) =>
      this.recognizer.analyzeHand(hand, now, `${hand.handedness}-${idx}`)
    );

    const primary = analyses[0] ?? null;
    const secondary = analyses[1] ?? null;
    const totalRaisedFingers = analyses.reduce((acc, h) => acc + h.raisedFingers, 0);

    // Two-handed metrics
    let twoHandSpan: number | null = null;
    let twoHandScaleDelta = 0;
    if (primary && secondary) {
      const rawSpan = Math.hypot(
        primary.palmCenter.x - secondary.palmCenter.x,
        primary.palmCenter.y - secondary.palmCenter.y
      );
      twoHandSpan = this.spanFilter.filter(rawSpan, now);
      if (
        primary.isPinching &&
        secondary.isPinching &&
        this.prevTwoHandSpan !== null
      ) {
        twoHandScaleDelta = twoHandSpan - this.prevTwoHandSpan;
      }
      this.prevTwoHandSpan = twoHandSpan;
    } else {
      this.prevTwoHandSpan = null;
      this.spanFilter.reset();
    }

    const frameRect = this.recognizer.computeFrameRect(analyses);
    const swipeDirection = this.recognizer.detectSwipe(
      primary?.palmCenter ?? null,
      now
    );

    // Determine raw candidate gesture by priority
    let rawGesture: GestureType = "NONE";
    if (frameRect) {
      rawGesture = "TWO_HAND_FRAME";
    } else if (primary && secondary && primary.isPinching && secondary.isPinching) {
      if (twoHandScaleDelta > 0.008) {
        rawGesture = "HANDS_APART";
      } else if (twoHandScaleDelta < -0.008) {
        rawGesture = "HANDS_CLOSER";
      } else {
        rawGesture = "TWO_HAND_PINCH";
      }
    } else if (primary?.isPinching) {
      rawGesture = "PINCH";
    } else if (primary?.isThumbsUp) {
      rawGesture = "THUMBS_UP";
    } else if (primary?.isClosedFist) {
      rawGesture = "CLOSED_FIST";
    } else if (primary?.isOpenPalm) {
      rawGesture = "OPEN_PALM";
    } else if (primary?.isIndexPoint) {
      rawGesture = "INDEX_POINT";
    }

    // Debounce tracking
    if (rawGesture !== this.hold.candidate) {
      this.hold = { candidate: rawGesture, sinceMs: now };
    }

    const requiredDebounce = DEBOUNCE_MS[rawGesture] ?? 80;
    const heldEnough = now - this.hold.sinceMs >= requiredDebounce;
    let activeGesture: GestureType = heldEnough
      ? rawGesture
      : this.lastStableGesture;

    const triggeredEvents: GestureType[] = [];

    const canTrigger = (g: GestureType): boolean => {
      const until = this.cooldownUntil.get(g) ?? 0;
      return now >= until;
    };

    const markCooldown = (g: GestureType) => {
      const cd = COOLDOWN_MS[g];
      if (cd) {
        this.cooldownUntil.set(g, now + cd);
      }
    };

    if (swipeDirection && canTrigger("HORIZONTAL_SWIPE")) {
      triggeredEvents.push("HORIZONTAL_SWIPE");
      markCooldown("HORIZONTAL_SWIPE");
    }

    const currentlyPinching = Boolean(primary?.isPinching);
    if (this.prevWasPinching && !currentlyPinching) {
      triggeredEvents.push("RELEASE_PINCH");
    }
    this.prevWasPinching = currentlyPinching;

    if (heldEnough && rawGesture !== "NONE" && rawGesture !== this.lastStableGesture) {
      if (canTrigger(rawGesture)) {
        triggeredEvents.push(rawGesture);
        markCooldown(rawGesture);
      }
    }

    // Also allow continuous framing trigger after debounce + cooldown
    if (rawGesture === "TWO_HAND_FRAME" && heldEnough && canTrigger("TWO_HAND_FRAME")) {
      if (!triggeredEvents.includes("TWO_HAND_FRAME")) {
        triggeredEvents.push("TWO_HAND_FRAME");
      }
      markCooldown("TWO_HAND_FRAME");
    }

    if (heldEnough) {
      this.lastStableGesture = rawGesture;
    }

    if (activeGesture === "NONE" && swipeDirection) {
      activeGesture = "HORIZONTAL_SWIPE";
    }

    // Update FSM state
    if (activeGesture === "CLOSED_FIST") this.fsmState = "PAUSED";
    else if (activeGesture === "THUMBS_UP") this.fsmState = "CONFIRMED";
    else if (activeGesture === "TWO_HAND_FRAME") this.fsmState = "FRAMING";
    else if (
      activeGesture === "TWO_HAND_PINCH" ||
      activeGesture === "HANDS_APART" ||
      activeGesture === "HANDS_CLOSER"
    )
      this.fsmState = "TWO_HAND_MANIPULATING";
    else if (activeGesture === "PINCH") this.fsmState = "PINCHING";
    else if (activeGesture === "INDEX_POINT") this.fsmState = "POINTING";
    else this.fsmState = "IDLE";

    const pinchStrength = primary
      ? Math.max(0, Math.min(1, 1 - (primary.pinchRatio - 0.22) / 0.5))
      : 0;

    return {
      timestampMs: now,
      state: this.fsmState,
      activeGesture,
      triggeredEvents,
      swipeDirection,
      primaryHand: primary?.handedness ?? null,
      hands: analyses,
      cursor: primary?.indexTip ?? null,
      isPinching: currentlyPinching,
      pinchStrength,
      totalRaisedFingers,
      twoHandSpan,
      twoHandScaleDelta,
      frameRect,
      confidence: primary?.confidence ?? 0,
    };
  }

  public reset(): void {
    this.recognizer.reset();
    this.spanFilter.reset();
    this.hold = { candidate: "NONE", sinceMs: 0 };
    this.cooldownUntil.clear();
    this.lastStableGesture = "NONE";
    this.prevWasPinching = false;
    this.prevTwoHandSpan = null;
    this.fsmState = "IDLE";
  }
}
