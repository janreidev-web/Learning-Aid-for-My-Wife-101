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

const LOCAL_WASM_BASE = "/mediapipe/wasm";
const CDN_WASM_BASE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";

const HAND_MODELS = [
  "/models/mediapipe/hand_landmarker.task",
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
];
const POSE_MODELS = [
  "/models/mediapipe/pose_landmarker_lite.task",
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
];
const FACE_MODELS = [
  "/models/mediapipe/face_landmarker.task",
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
];

function formatError(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "object" && err !== null && "type" in err) {
    return `Script/Asset load event (${String((err as { type?: unknown }).type)})`;
  }
  return String(err);
}

async function fetchModelBytes(urls: string[]): Promise<Uint8Array> {
  let lastErr: unknown = null;
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        lastErr = new Error(`HTTP ${res.status} fetching ${url}`);
        continue;
      }
      const ctype = res.headers.get("content-type") ?? "";
      if (ctype.includes("text/html")) {
        lastErr = new Error(`Unexpected HTML response for ${url}`);
        continue;
      }
      const buf = new Uint8Array(await res.arrayBuffer());
      // Quick guard against HTML error pages returned with 200 status
      if (buf.length < 1024 || (buf[0] === 0x3c && buf[1] === 0x21)) {
        lastErr = new Error(`Invalid model payload from ${url}`);
        continue;
      }
      return buf;
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(`Unable to fetch MediaPipe model: ${formatError(lastErr)}`);
}

async function isLocalWasmReachable(): Promise<boolean> {
  try {
    const res = await fetch(`${LOCAL_WASM_BASE}/vision_wasm_internal.js`, {
      method: "HEAD",
      credentials: "same-origin",
    });
    const ctype = res.headers.get("content-type") ?? "";
    return res.ok && !ctype.includes("text/html");
  } catch {
    return false;
  }
}

/**
 * Lazy-loading MediaPipe vision runner with local-first WASM/models,
 * automatic CDN fallback for cloud deployments (e.g. Vercel), and adaptive FPS scaling.
 */
export class MediaPipeVisionEngine {
  private fileset: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>> | null = null;
  private handLandmarker: HandLandmarker | null = null;
  private poseLandmarker: PoseLandmarker | null = null;
  private faceLandmarker: FaceLandmarker | null = null;

  private initializing: Promise<void> | null = null;
  private qualityTier: VisionQualityTier = "high";
  private lastProcessTime = 0;
  private lastMonotonicTs = 0;
  private avgProcessingMs = 16;
  private lastVideoTime = -1;
  private usingCdnFallback = false;

  public getQualityTier(): VisionQualityTier {
    return this.qualityTier;
  }

  public isUsingCdnFallback(): boolean {
    return this.usingCdnFallback;
  }

  public setQualityTier(tier: VisionQualityTier): void {
    this.qualityTier = tier;
  }

  public getAvgProcessingMs(): number {
    return Math.round(this.avgProcessingMs);
  }

  private async resolveFileset(forceCdn = false) {
    if (this.fileset && !forceCdn) return this.fileset;
    const useLocal = !forceCdn && (await isLocalWasmReachable());
    const wasmBase = useLocal ? LOCAL_WASM_BASE : CDN_WASM_BASE;
    this.usingCdnFallback = !useLocal;
    this.fileset = await FilesetResolver.forVisionTasks(wasmBase);
    return this.fileset;
  }

  private async createWithDelegateAndWasmFallback<T>(
    factory: (
      fs: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>,
      modelAssetBuffer: Uint8Array,
      delegate: "GPU" | "CPU"
    ) => Promise<T>,
    modelUrls: string[]
  ): Promise<T> {
    const modelBytes = await fetchModelBytes(modelUrls);

    const tryInit = async (
      fs: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>
    ): Promise<T> => {
      try {
        return await factory(fs, modelBytes.slice(), "GPU");
      } catch {
        return await factory(fs, modelBytes.slice(), "CPU");
      }
    };

    const fs1 = await this.resolveFileset(false);
    try {
      return await tryInit(fs1);
    } catch (err) {
      // If local WASM script failed (e.g. Vercel preview auth / CORS / missing WASM), retry cleanly with jsDelivr CDN
      if (!this.usingCdnFallback) {
        const fsCdn = await this.resolveFileset(true);
        return await tryInit(fsCdn);
      }
      throw new Error(formatError(err));
    }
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
      if (
        (!needs.hands || this.handLandmarker) &&
        (!needs.pose || this.poseLandmarker) &&
        (!needs.face || this.faceLandmarker)
      ) {
        return;
      }
    }

    this.initializing = (async () => {
      if (needs.hands && !this.handLandmarker) {
        this.handLandmarker = await this.createWithDelegateAndWasmFallback(
          (fs, modelAssetBuffer, delegate) =>
            HandLandmarker.createFromOptions(fs, {
              baseOptions: { modelAssetBuffer, delegate },
              runningMode: "VIDEO",
              numHands: 2,
              minHandDetectionConfidence: 0.55,
              minHandPresenceConfidence: 0.55,
              minTrackingConfidence: 0.55,
            }),
          HAND_MODELS
        );
      }

      if (needs.pose && !this.poseLandmarker) {
        this.poseLandmarker = await this.createWithDelegateAndWasmFallback(
          (fs, modelAssetBuffer, delegate) =>
            PoseLandmarker.createFromOptions(fs, {
              baseOptions: { modelAssetBuffer, delegate },
              runningMode: "VIDEO",
              numPoses: 1,
              minPoseDetectionConfidence: 0.5,
              minPosePresenceConfidence: 0.5,
              minTrackingConfidence: 0.5,
            }),
          POSE_MODELS
        );
      }

      if (needs.face && !this.faceLandmarker) {
        this.faceLandmarker = await this.createWithDelegateAndWasmFallback(
          (fs, modelAssetBuffer, delegate) =>
            FaceLandmarker.createFromOptions(fs, {
              baseOptions: { modelAssetBuffer, delegate },
              runningMode: "VIDEO",
              numFaces: 1,
              minFaceDetectionConfidence: 0.5,
              minFacePresenceConfidence: 0.5,
              minTrackingConfidence: 0.5,
            }),
          FACE_MODELS
        );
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

    // Ensure strictly monotonic integer timestamps required by MediaPipe VIDEO graphs
    const ts = Math.max(Math.floor(nowMs), this.lastMonotonicTs + 1);
    this.lastMonotonicTs = ts;

    const t0 = performance.now();
    const hands: TrackedHand[] = [];
    let poseLandmarks: NormalizedLandmark[] | null = null;
    let faceLandmarks: NormalizedLandmark[] | null = null;

    try {
      if (needs.hands && this.handLandmarker) {
        const hr = this.handLandmarker.detectForVideo(video, ts);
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
        const pr = this.poseLandmarker.detectForVideo(video, ts);
        if (pr.landmarks && pr.landmarks.length > 0) {
          poseLandmarks = pr.landmarks[0] as NormalizedLandmark[];
        }
      }

      if (needs.face && this.faceLandmarker) {
        const fr = this.faceLandmarker.detectForVideo(video, ts);
        if (fr.faceLandmarks && fr.faceLandmarks.length > 0) {
          faceLandmarks = fr.faceLandmarks[0] as NormalizedLandmark[];
        }
      }
    } catch {
      // Prevent transient WebGL/frame errors from breaking the animation loop
      return null;
    }

    const elapsed = performance.now() - t0;
    this.avgProcessingMs = this.avgProcessingMs * 0.85 + elapsed * 0.15;

    if (this.avgProcessingMs > 65 && this.qualityTier === "high") {
      this.qualityTier = "balanced";
    } else if (this.avgProcessingMs > 95 && this.qualityTier === "balanced") {
      this.qualityTier = "eco";
    }

    return {
      timestampMs: ts,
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
  }
}
