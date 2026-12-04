import type { Handedness, NormalizedLandmark } from "@/engines/cv/types";

export type GestureType =
  | "NONE"
  | "INDEX_POINT"
  | "PINCH"
  | "RELEASE_PINCH"
  | "TWO_HAND_PINCH"
  | "HANDS_APART"
  | "HANDS_CLOSER"
  | "OPEN_PALM"
  | "HORIZONTAL_SWIPE"
  | "TWO_HAND_FRAME"
  | "THUMBS_UP"
  | "CLOSED_FIST";

export type InteractionFSMState =
  | "IDLE"
  | "POINTING"
  | "PINCHING"
  | "TWO_HAND_MANIPULATING"
  | "FRAMING"
  | "CONFIRMED"
  | "PAUSED";

export interface CursorPoint {
  /** Normalized mirrored viewport X in [0, 1] (0 = left, 1 = right) */
  x: number;
  /** Normalized viewport Y in [0, 1] (0 = top, 1 = bottom) */
  y: number;
}

export interface BoundingRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface HandAnalysis {
  handedness: Handedness;
  confidence: number;
  palmScale: number;
  pinchRatio: number;
  isPinching: boolean;
  isOpenPalm: boolean;
  isIndexPoint: boolean;
  isThumbsUp: boolean;
  isClosedFist: boolean;
  isLFrame: boolean;
  raisedFingers: number;
  fingerStates: {
    thumb: boolean;
    index: boolean;
    middle: boolean;
    ring: boolean;
    pinky: boolean;
  };
  indexTip: CursorPoint;
  palmCenter: CursorPoint;
  landmarks: NormalizedLandmark[];
}

export interface GestureSnapshot {
  timestampMs: number;
  state: InteractionFSMState;
  activeGesture: GestureType;
  /** Discrete one-frame edge events after debounce and cooldown */
  triggeredEvents: GestureType[];
  swipeDirection: "left" | "right" | null;
  primaryHand: Handedness | null;
  hands: HandAnalysis[];
  cursor: CursorPoint | null;
  isPinching: boolean;
  pinchStrength: number; // 0..1
  /** Total raised fingers across all visible hands (0..10) */
  totalRaisedFingers: number;
  /** Two-handed distance when both hands visible */
  twoHandSpan: number | null;
  /** Continuous scale delta (+ = apart / zoom in, - = closer / zoom out) */
  twoHandScaleDelta: number;
  /** Normalized capture rectangle when TWO_HAND_FRAME is active */
  frameRect: BoundingRect | null;
  confidence: number;
}
