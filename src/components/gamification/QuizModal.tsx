"use client";

import React, { useEffect, useState } from "react";
import { Award, CheckCircle2, Clock, HelpCircle, Sparkles, X } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { QUIZ_BANK } from "@/content/quizzes";
import type { ModuleId } from "@/content/schemas";
import { soundEffects } from "@/engines/audio/SoundEffects";
import { CertificateModal } from "./CertificateModal";

export function QuizModal({
  open,
  onClose,
  moduleId,
  lessonId,
  lessonTitle,
  competencyCode,
}: {
  open: boolean;
  onClose: () => void;
  moduleId: ModuleId;
  lessonId: string;
  lessonTitle: string;
  competencyCode: string;
}) {
  const { user, language, recommendedDifficulty, refreshProgress, speak } = useApp();
  const questions = QUIZ_BANK.filter((q) => q.moduleId === moduleId);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [timedMode, setTimedMode] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [finished, setFinished] = useState(false);
  const [savedScore, setSavedScore] = useState<number | null>(null);
  const [showCert, setShowCert] = useState(false);

  const handleClose = () => {
    setIdx(0);
    setSelected(null);
    setShowHint(false);
    setCorrectCount(0);
    setFinished(false);
    setSavedScore(null);
    setSecondsLeft(30);
    onClose();
  };

  useEffect(() => {
    if (!open || !timedMode || finished || selected !== null) return;
    const t = setTimeout(() => {
      if (secondsLeft <= 1) {
        setSelected(-1);
        setSecondsLeft(0);
      } else {
        setSecondsLeft((s) => s - 1);
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [open, timedMode, finished, selected, secondsLeft]);

  if (!open || questions.length === 0) return null;

  const q = questions[idx];

  const handleChoose = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
    const isRight = optIdx === q.correctIndex;
    if (isRight) {
      setCorrectCount((c) => c + 1);
      soundEffects.playSuccess();
      speak(q.explanation[language]);
    } else {
      soundEffects.playGentleHint();
      speak(q.hint[language]);
    }
  };

  const handleNext = async () => {
    if (idx + 1 < questions.length) {
      setIdx((i) => i + 1);
      setSelected(null);
      setShowHint(false);
      setSecondsLeft(30);
    } else {
      setFinished(true);
      try {
        const res = await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "quiz",
            userId: user.id,
            moduleId,
            lessonId,
            competencyCode,
            correctCount,
            totalCount: questions.length,
            difficultyLevel: recommendedDifficulty,
            mode: timedMode ? "timed" : "untimed",
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setSavedScore(data.scorePct);
          await refreshProgress();
        }
      } catch {
        setSavedScore(Math.round((correctCount / questions.length) * 100));
      }
    }
  };

  const finalPct =
    savedScore ?? Math.round((correctCount / Math.max(1, questions.length)) * 100);

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
      >
        <div className="playful-card w-full max-w-xl p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-extrabold text-indigo-800">
                {competencyCode} • Adaptive: {recommendedDifficulty}
              </span>
              <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
                {lessonTitle} Quiz
              </h2>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-full bg-slate-100 p-2 hover:bg-slate-200"
              aria-label="Close quiz"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {!finished ? (
            <>
              <div className="mb-4 flex items-center justify-between text-xs font-bold text-slate-500">
                <span>
                  Question {idx + 1} of {questions.length}
                </span>
                <label className="flex cursor-pointer items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1">
                  <Clock className="h-3.5 w-3.5 text-amber-600" />
                  <span>Timed Mode</span>
                  <input
                    type="checkbox"
                    checked={timedMode}
                    onChange={(e) => {
                      setTimedMode(e.target.checked);
                      setSecondsLeft(30);
                    }}
                    className="accent-amber-500"
                  />
                  {timedMode && <span className="ml-1 text-amber-700">{secondsLeft}s</span>}
                </label>
              </div>

              <p className="mb-4 text-base font-bold text-slate-900">{q.prompt[language]}</p>

              <div className="space-y-2.5">
                {q.options.map((opt, oi) => {
                  const isChosen = selected === oi;
                  const isCorrect = oi === q.correctIndex;
                  let cls = "border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/40";
                  if (selected !== null) {
                    if (isCorrect) cls = "border-emerald-500 bg-emerald-50 text-emerald-950";
                    else if (isChosen) cls = "border-amber-500 bg-amber-50 text-amber-950";
                  }
                  return (
                    <button
                      key={oi}
                      type="button"
                      disabled={selected !== null}
                      onClick={() => handleChoose(oi)}
                      className={`flex w-full items-center justify-between rounded-2xl border-2 px-4 py-3 text-left text-sm font-bold transition ${cls}`}
                    >
                      <span>{opt[language]}</span>
                      {selected !== null && isCorrect && (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-200"
                >
                  <HelpCircle className="h-4 w-4" />
                  Need a Hint?
                </button>

                {selected !== null && (
                  <button
                    type="button"
                    onClick={() => void handleNext()}
                    className="tactile-btn rounded-xl bg-blue-600 px-5 py-2 text-sm font-extrabold text-white hover:bg-blue-700"
                  >
                    {idx + 1 < questions.length ? "Next Question →" : "See Results ✨"}
                  </button>
                )}
              </div>

              {(showHint || selected !== null) && (
                <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-xs font-semibold text-indigo-950">
                  {selected !== null ? q.explanation[language] : `💡 ${q.hint[language]}`}
                </div>
              )}
            </>
          ) : (
            <div className="py-4 text-center">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-4xl">
                🏆
              </div>
              <h3 className="font-display text-2xl font-bold text-slate-900">
                Wonderful Effort, {user.name}!
              </h3>
              <p className="mt-1 text-sm font-semibold text-slate-600">
                You answered {correctCount} out of {questions.length} ({finalPct}%)!
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowCert(true)}
                  className="tactile-btn flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-emerald-600"
                >
                  <Award className="h-4 w-4" />
                  View Completion Certificate
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-2xl border-2 border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Sparkles className="mr-1 inline h-4 w-4 text-amber-500" />
                  Continue Exploring
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <CertificateModal
        open={showCert}
        onClose={() => setShowCert(false)}
        studentName={user.name}
        lessonTitle={lessonTitle}
        moduleName={moduleId.toUpperCase()}
        scorePct={finalPct}
        depedCode={competencyCode}
      />
    </>
  );
}
