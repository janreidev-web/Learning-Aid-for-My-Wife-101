"use client";

import React, { useEffect, useState } from "react";
import { Captions, Volume2 } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { globalSpeechEngine } from "@/engines/audio/SpeechEngine";

export function CaptionBanner() {
  const { accessibility } = useApp();
  const [caption, setCaption] = useState<{ text: string; speaking: boolean }>({
    text: "",
    speaking: false,
  });

  useEffect(() => {
    return globalSpeechEngine.subscribe((c) => {
      setCaption({ text: c.text, speaking: c.speaking });
    });
  }, []);

  if (!accessibility.captionsEnabled || !caption.text) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-40 w-[min(92vw,720px)] -translate-x-1/2">
      <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border-2 border-slate-700 bg-slate-900/92 px-4 py-2.5 text-white shadow-xl backdrop-blur">
        {caption.speaking ? (
          <Volume2 className="h-5 w-5 shrink-0 animate-pulse text-amber-400" />
        ) : (
          <Captions className="h-5 w-5 shrink-0 text-sky-400" />
        )}
        <p className="text-sm font-semibold leading-snug">{caption.text}</p>
      </div>
    </div>
  );
}
