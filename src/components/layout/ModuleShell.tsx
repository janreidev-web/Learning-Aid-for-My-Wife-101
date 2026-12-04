"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Award, Maximize2, Volume2 } from "lucide-react";
import { TalaCompanion } from "@/components/companion/TalaCompanion";
import { QuizModal } from "@/components/gamification/QuizModal";
import { useApp } from "@/components/providers/AppProvider";
import { BUILTIN_LESSONS } from "@/content/deped-competencies";
import type { ModuleId } from "@/content/schemas";

export function ModuleShell({
  moduleId,
  accentClass,
  icon,
  activeTopic,
  children,
}: {
  moduleId: ModuleId;
  accentClass: string;
  icon: string;
  activeTopic?: string;
  children: React.ReactNode;
}) {
  const { language, speak, presentationMode, setPresentationMode } = useApp();
  const [quizOpen, setQuizOpen] = useState(false);

  const lesson = BUILTIN_LESSONS.find((l) => l.moduleId === moduleId)!;

  return (
    <div className={presentationMode ? "min-h-screen bg-[#FFFBF2] p-4" : "mx-auto max-w-7xl px-4 py-5"}>
      {/* Clean Classroom Module Header */}
      <div
        className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 px-5 py-4 shadow-sm ${accentClass}`}
      >
        <div className="flex items-center gap-3">
          {!presentationMode && (
            <Link
              href="/"
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/85 text-slate-800 shadow-sm transition hover:bg-white"
              aria-label="Back to Classroom Hub"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
          )}
          <span className="text-3xl">{icon}</span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
                {lesson.title[language]}
              </h1>
              <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-800">
                DepEd {lesson.depedCode} • Gr.{lesson.gradeRange[0]}–{lesson.gradeRange[1]}
              </span>
            </div>
            <p className="text-xs font-semibold text-slate-700 sm:text-sm">
              {lesson.subtitle[language]}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => speak(`${lesson.title[language]}. ${lesson.subtitle[language]}`)}
            className="flex items-center gap-1.5 rounded-xl bg-white/90 px-3 py-2 text-xs font-extrabold text-slate-800 shadow-sm hover:bg-white"
          >
            <Volume2 className="h-4 w-4 text-blue-600" />
            {language === "fil" ? "Basahin" : "Narrate"}
          </button>

          <button
            type="button"
            onClick={() => setPresentationMode(!presentationMode)}
            className="flex items-center gap-1.5 rounded-xl bg-white/90 px-3 py-2 text-xs font-extrabold text-slate-800 shadow-sm hover:bg-white"
            title="Full-screen classroom mode"
          >
            <Maximize2 className="h-4 w-4 text-indigo-600" />
            <span className="hidden sm:inline">Present</span>
          </button>

          <button
            type="button"
            onClick={() => setQuizOpen(true)}
            className="tactile-btn flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
          >
            <Award className="h-4 w-4" />
            {language === "fil" ? "Maikling Pagsusulit" : "Lesson Quiz"}
          </button>
        </div>
      </div>

      {children}

      <TalaCompanion moduleId={moduleId} activeTopic={activeTopic} />

      <QuizModal
        open={quizOpen}
        onClose={() => setQuizOpen(false)}
        moduleId={moduleId}
        lessonId={lesson.id}
        lessonTitle={lesson.title[language]}
        competencyCode={lesson.depedCode}
      />
    </div>
  );
}
