import {
  FaceLandmarker,
  FilesetResolver,
  HandLandmarker,
  PoseLandmarker,
} from "@mediapipe/tasks-vision";
import type {
  NormalizedLandmark,
  TrackedHand,
  VisionFrameResult,
  VisionNeeds,
  VisionQualityTier,
} from "./types";

const WASM_BASE = "/mediapipe/wasm";
const HAND_MODEL = "/models/mediapipe/hand_landmarker.task";
const POSE_MODEL = "/models/mediapipe/pose_landmarker_lite.task";
const FACE_MODEL = "/models/mediapipe/face_landmarker.task";

/**
 * Lazy-loading local MediaPipe vision runner with adaptive FPS quality scaling.
 * Runs 100% in the browser using local WASM & .task files.
 */
export class MediaPipeVisionEngine {
  private fileset: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>> | null = null;
  private handLandmarker: HandLandmarker | null = null;
  private poseLandmarker: PoseLandmarker | null = null;
  private faceLandmarker: FaceLandmarker | null = null;

  private initializing: Promise<void> | null = null;
  private loadedNeeds: VisionNeeds = { hands: false, pose: false, face: false };
  private qualityTier: VisionQualityTier = "high";
  private lastProcessTime = 0;
  private avgProcessingMs = 16;
  private lastVideoTime = -1;

  public getQualityTier(): VisionQualityTier {
    return this.qualityTier;
  }

  public setQualityTier(tier: VisionQualityTier): void {
    this.qualityTier = tier;
  }

  public getAvgProcessingMs(): number {
    return Math.round(this.avgProcessingMs);
  }

  public async ensureInitialized(needs: VisionNeeds): Promise<void> {
    if (
      (!needs.hands || this.handLandmarker) &&
      (!needs.pose || this.poseLandmarker) &&
      (!needs.face || this.faceLandmarker)
    ) {
      return;
    }

    if (this.initializing) {
      await this.initializing;
      // Re-check in case new needs arrived while previous init ran
      if (
        (!needs.hands || this.handLandmarker) &&
        (!needs.pose || this.poseLandmarker) &&
        (!needs.face || this.faceLandmarker)
      ) {
        return;
      }
    }

    this.initializing = (async () => {
      if (!this.fileset) {
        this.fileset = await FilesetResolver.forVisionTasks(WASM_BASE);
      }

      if (needs.hands && !this.handLandmarker) {
        this.handLandmarker = await HandLandmarker.createFromOptions(this.fileset, {
          baseOptions: { modelAssetPath: HAND_MODEL, delegate: "GPU" },
          runningMode: "VIDEO",
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        }).catch(() =>
          // CPU fallback when WebGL delegate isn't available
          HandLandmarker.createFromOptions(this.fileset!, {
            baseOptions: { modelAssetPath: HAND_MODEL, delegate: "CPU" },
            runningMode: "VIDEO",
            numHands: 2,
            minHandDetectionConfidence: 0.55,
            minHandPresenceConfidence: 0.55,
            minTrackingConfidence: 0.55,
          })
        );
        this.loadedNeeds.hands = true;
      }

      if (needs.pose && !this.poseLandmarker) {
        this.poseLandmarker = await PoseLandmarker.createFromOptions(this.fileset, {
          baseOptions: { modelAssetPath: POSE_MODEL, delegate: "GPU" },
          runningMode: "VIDEO",
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        }).catch(() =>
          PoseLandmarker.createFromOptions(this.fileset!, {
            baseOptions: { modelAssetPath: POSE_MODEL, delegate: "CPU" },
            runningMode: "VIDEO",
            numPoses: 1,
            minPoseDetectionConfidence: 0.5,
            minPosePresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          })
        );
        this.loadedNeeds.pose = true;
      }

      if (needs.face && !this.faceLandmarker) {
        this.faceLandmarker = await FaceLandmarker.createFromOptions(this.fileset, {
          baseOptions: { modelAssetPath: FACE_MODEL, delegate: "GPU" },
          runningMode: "VIDEO",
          numFaces: 1,
          minFaceDetectionConfidence: 0.5,
          minFacePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        }).catch(() =>
          FaceLandmarker.createFromOptions(this.fileset!, {
            baseOptions: { modelAssetPath: FACE_MODEL, delegate: "CPU" },
            runningMode: "VIDEO",
            numFaces: 1,
            minFaceDetectionConfidence: 0.5,
            minFacePresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          })
        );
        this.loadedNeeds.face = true;
      }
    })();

    try {
      await this.initializing;
    } finally {
      this.initializing = null;
    }
  }

  private getTargetIntervalMs(): number {
    switch (this.qualityTier) {
      case "high":
        return 33; // ~30 fps
      case "balanced":
        return 50; // ~20 fps
      case "eco":
        return 80; // ~12.5 fps
    }
  }

  public detectFrame(
    video: HTMLVideoElement,
    needs: VisionNeeds,
    nowMs: number
  ): VisionFrameResult | null {
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }
    if (nowMs - this.lastProcessTime < this.getTargetIntervalMs()) {
      return null;
    }
    if (video.currentTime === this.lastVideoTime) {
      return null;
    }
    this.lastVideoTime = video.currentTime;
    this.lastProcessTime = nowMs;

    const t0 = performance.now();
    const hands: TrackedHand[] = [];
    let poseLandmarks: NormalizedLandmark[] | null = null;
    let faceLandmarks: NormalizedLandmark[] | null = null;

    if (needs.hands && this.handLandmarker) {
      const hr = this.handLandmarker.detectForVideo(video, nowMs);
      if (hr.landmarks && hr.landmarks.length > 0) {
        for (let i = 0; i < hr.landmarks.length; i++) {
          const cat = hr.handedness?.[i]?.[0];
          const label = cat?.categoryName === "Left" ? "Left" : "Right";
          const score = cat?.score ?? 0.85;
          hands.push({
            handedness: label,
            score,
            landmarks: hr.landmarks[i] as NormalizedLandmark[],
          });
        }
      }
    }

    if (needs.pose && this.poseLandmarker) {
      const pr = this.poseLandmarker.detectForVideo(video, nowMs);
      if (pr.landmarks && pr.landmarks.length > 0) {
        poseLandmarks = pr.landmarks[0] as NormalizedLandmark[];
      }
    }

    if (needs.face && this.faceLandmarker) {
      const fr = this.faceLandmarker.detectForVideo(video, nowMs);
      if (fr.faceLandmarks && fr.faceLandmarks.length > 0) {
        faceLandmarks = fr.faceLandmarks[0] as NormalizedLandmark[];
      }
    }

    const elapsed = performance.now() - t0;
    this.avgProcessingMs = this.avgProcessingMs * 0.85 + elapsed * 0.15;

    // Auto-adapt rendering/CV tier on slower school laptops
    if (this.avgProcessingMs > 65 && this.qualityTier === "high") {
      this.qualityTier = "balanced";
    } else if (this.avgProcessingMs > 95 && this.qualityTier === "balanced") {
      this.qualityTier = "eco";
    }

    return {
      timestampMs: nowMs,
      hands,
      poseLandmarks,
      faceLandmarks,
      processingMs: elapsed,
    };
  }

  public dispose(): void {
    this.handLandmarker?.close();
    this.poseLandmarker?.close();
    this.faceLandmarker?.close();
    this.handLandmarker = null;
    this.poseLandmarker = null;
    this.faceLandmarker = null;
    this.fileset = null;
    this.loadedNeeds = { hands: false, pose: false, face: false };
  }
}
