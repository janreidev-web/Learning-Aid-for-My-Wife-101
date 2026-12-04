export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export type Handedness = "Left" | "Right";

export interface TrackedHand {
  handedness: Handedness;
  score: number;
  landmarks: NormalizedLandmark[]; // 21 landmarks
}

export interface VisionFrameResult {
  timestampMs: number;
  hands: TrackedHand[];
  poseLandmarks: NormalizedLandmark[] | null; // 33 landmarks
  faceLandmarks: NormalizedLandmark[] | null; // 468/478 landmarks
  processingMs: number;
}

export type VisionQualityTier = "high" | "balanced" | "eco";

export interface VisionNeeds {
  hands: boolean;
  pose: boolean;
  face: boolean;
}
