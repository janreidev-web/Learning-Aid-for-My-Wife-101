export type CameraStatus =
  | "idle"
  | "requesting"
  | "active"
  | "denied"
  | "unavailable"
  | "error";

export interface CameraOptions {
  width?: number;
  height?: number;
  facingMode?: "user" | "environment";
  deviceId?: string;
}

/**
 * Manages local WebRTC webcam access without recording or uploading video frames.
 */
export class CameraManager {
  private stream: MediaStream | null = null;
  private status: CameraStatus = "idle";
  private lastError: string | null = null;

  public getStatus(): CameraStatus {
    return this.status;
  }

  public getError(): string | null {
    return this.lastError;
  }

  public getStream(): MediaStream | null {
    return this.stream;
  }

  public async start(
    videoElement: HTMLVideoElement,
    options: CameraOptions = {}
  ): Promise<boolean> {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      this.status = "unavailable";
      this.lastError = "Camera API is unavailable in this browser or context.";
      return false;
    }

    this.stop(videoElement);
    this.status = "requesting";
    this.lastError = null;

    const constraints: MediaStreamConstraints = {
      audio: false,
      video: {
        width: { ideal: options.width ?? 960 },
        height: { ideal: options.height ?? 540 },
        frameRate: { ideal: 30, max: 30 },
        ...(options.deviceId
          ? { deviceId: { exact: options.deviceId } }
          : { facingMode: options.facingMode ?? "user" }),
      },
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.stream = stream;
      videoElement.srcObject = stream;
      videoElement.playsInline = true;
      videoElement.muted = true;
      await videoElement.play();
      this.status = "active";
      return true;
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        this.status = "denied";
        this.lastError =
          "Camera permission was denied. You can continue using Mouse, Touch, or Keyboard mode!";
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        this.status = "unavailable";
        this.lastError =
          "No webcam was detected. Switch to Mouse/Touch mode anytime.";
      } else {
        this.status = "error";
        this.lastError =
          err instanceof Error ? err.message : "Could not initialize webcam.";
      }
      return false;
    }
  }

  public stop(videoElement?: HTMLVideoElement | null): void {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    if (videoElement) {
      videoElement.pause();
      videoElement.srcObject = null;
    }
    this.status = "idle";
  }

  public async listCameras(): Promise<MediaDeviceInfo[]> {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) {
      return [];
    }
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === "videoinput");
  }
}
