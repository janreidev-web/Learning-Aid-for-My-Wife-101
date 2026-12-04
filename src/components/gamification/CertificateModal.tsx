"use client";

import React from "react";
import { Download, Printer, X } from "lucide-react";
import { buildCertificateSVG } from "@/engines/gamification/CertificateGenerator";

export function CertificateModal({
  open,
  onClose,
  studentName,
  lessonTitle,
  moduleName,
  scorePct,
  depedCode,
}: {
  open: boolean;
  onClose: () => void;
  studentName: string;
  lessonTitle: string;
  moduleName: string;
  scorePct: number;
  depedCode: string;
}) {
  if (!open) return null;

  const dateLabel = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const svg = buildCertificateSVG({
    studentName,
    lessonTitle,
    moduleName,
    scorePct,
    depedCode,
    dateLabel,
  });

  const handleDownload = () => {
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `LikhaLab-Certificate-${studentName.replace(/\s+/g, "-")}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="playful-card w-full max-w-3xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Lesson Completion Certificate
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 p-2 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          className="overflow-hidden rounded-2xl border-2 border-amber-200 bg-white"
          dangerouslySetInnerHTML={{ __html: svg }}
        />

        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-2 rounded-xl border-2 border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" /> Print
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="tactile-btn flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2 text-sm font-extrabold text-white hover:bg-amber-600"
          >
            <Download className="h-4 w-4" /> Download Certificate (.SVG)
          </button>
        </div>
      </div>
    </div>
  );
}
