"use client";

import React from "react";
import { X } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

export function AccessibilityModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { accessibility, updateAccessibility, controlMode, setControlMode } = useApp();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Accessibility and Control Options"
    >
      <div className="playful-card w-full max-w-lg p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Accessibility & Controls
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 text-sm">
          <div>
            <p className="mb-2 font-bold text-slate-700">Input Control Mode</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "hybrid", label: "Camera + Mouse" },
                  { id: "camera", label: "Camera Gestures" },
                  { id: "pointer", label: "Mouse / Touch" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setControlMode(m.id)}
                  className={`rounded-xl border-2 px-3 py-2 font-bold ${
                    controlMode === m.id
                      ? "border-blue-500 bg-blue-50 text-blue-800"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 font-bold text-slate-700">Typography Size</p>
            <div className="grid grid-cols-3 gap-2">
              {(["normal", "large", "xlarge"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => updateAccessibility({ textSize: sz })}
                  className={`rounded-xl border-2 px-3 py-2 font-bold capitalize ${
                    accessibility.textSize === sz
                      ? "border-purple-500 bg-purple-50 text-purple-800"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {sz === "xlarge" ? "Extra Large" : sz}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border-2 border-slate-200 p-3">
              <span className="font-bold text-slate-700">Closed Captions</span>
              <input
                type="checkbox"
                checked={accessibility.captionsEnabled}
                onChange={(e) =>
                  updateAccessibility({ captionsEnabled: e.target.checked })
                }
                className="h-5 w-5 accent-blue-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border-2 border-slate-200 p-3">
              <span className="font-bold text-slate-700">Reduced Motion</span>
              <input
                type="checkbox"
                checked={accessibility.reducedMotion}
                onChange={(e) =>
                  updateAccessibility({ reducedMotion: e.target.checked })
                }
                className="h-5 w-5 accent-blue-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border-2 border-slate-200 p-3">
              <span className="font-bold text-slate-700">High Contrast</span>
              <input
                type="checkbox"
                checked={accessibility.highContrast}
                onChange={(e) =>
                  updateAccessibility({ highContrast: e.target.checked })
                }
                className="h-5 w-5 accent-blue-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border-2 border-slate-200 p-3">
              <span className="font-bold text-slate-700">Mute Speech</span>
              <input
                type="checkbox"
                checked={accessibility.audioMuted}
                onChange={(e) =>
                  updateAccessibility({ audioMuted: e.target.checked })
                }
                className="h-5 w-5 accent-rose-600"
              />
            </label>
          </div>

          <div>
            <div className="mb-1 flex justify-between font-bold text-slate-700">
              <span>Narration Speed</span>
              <span>{accessibility.speechRate.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.3}
              step={0.05}
              value={accessibility.speechRate}
              onChange={(e) =>
                updateAccessibility({ speechRate: Number(e.target.value) })
              }
              className="w-full accent-blue-600"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
