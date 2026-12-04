"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Accessibility,
  GraduationCap,
  Home,
  Languages,
  Sparkles,
  Trophy,
  UserCheck,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { AccessibilityModal } from "./AccessibilityModal";

export function Navbar() {
  const pathname = usePathname();
  const {
    user,
    allUsers,
    switchUser,
    language,
    setLanguage,
    accessibility,
    updateAccessibility,
    levelInfo,
    presentationMode,
    setPresentationMode,
  } = useApp();
  const [showA11y, setShowA11y] = useState(false);

  if (presentationMode) {
    return (
      <div className="fixed right-4 top-3 z-50 flex items-center gap-2">
        <button
          onClick={() => setPresentationMode(false)}
          className="tactile-btn rounded-full border-2 border-slate-800 bg-white px-4 py-2 text-sm font-bold text-slate-900 shadow-md"
        >
          Exit Classroom Presentation
        </button>
      </div>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b-2 border-amber-200/80 bg-[#FFFDF8]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-2 text-white shadow-sm transition hover:brightness-105"
            >
              <Sparkles className="h-5 w-5" />
              <span className="font-display text-lg font-bold tracking-wide">LikhaLab</span>
            </Link>

            <nav className="hidden items-center gap-1.5 md:flex">
              <Link
                href="/"
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold transition ${
                  pathname === "/"
                    ? "bg-amber-100 text-amber-900"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Home className="h-4 w-4" />
                {language === "fil" ? "Silid-Aralan" : "Classroom"}
              </Link>
              <Link
                href="/progress"
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold transition ${
                  pathname === "/progress"
                    ? "bg-emerald-100 text-emerald-900"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Trophy className="h-4 w-4" />
                {language === "fil" ? "Progreso" : "My Progress"}
              </Link>
              <Link
                href="/teacher"
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold transition ${
                  pathname === "/teacher"
                    ? "bg-blue-100 text-blue-900"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <GraduationCap className="h-4 w-4" />
                {language === "fil" ? "Guro" : "Teacher Hub"}
              </Link>
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* XP & Level Pill */}
            <Link
              href="/progress"
              className="flex items-center gap-2 rounded-full border-2 border-amber-300 bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-900"
              title={`Level ${levelInfo.level}: ${levelInfo.title}`}
            >
              <span>⭐ Lv.{levelInfo.level}</span>
              <span className="text-amber-700">{levelInfo.currentXp} XP</span>
            </Link>

            {/* Quick Student/Teacher/Guest Selector */}
            <label className="flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700">
              <UserCheck className="h-3.5 w-3.5 text-blue-600" />
              <select
                aria-label="Active profile"
                value={user.id}
                onChange={(e) => void switchUser(e.target.value)}
                className="bg-transparent outline-none"
              >
                {allUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role === "teacher" ? "Teacher" : `Gr.${u.grade_level}`})
                  </option>
                ))}
              </select>
            </label>

            {/* EN / FIL Toggle */}
            <button
              type="button"
              onClick={() => setLanguage(language === "en" ? "fil" : "en")}
              className="flex items-center gap-1 rounded-xl border-2 border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-extrabold text-indigo-800 hover:bg-indigo-100"
              title="Switch English / Filipino"
            >
              <Languages className="h-3.5 w-3.5" />
              {language === "en" ? "EN" : "FIL"}
            </button>

            {/* Audio Quick Mute */}
            <button
              type="button"
              onClick={() => updateAccessibility({ audioMuted: !accessibility.audioMuted })}
              className={`rounded-xl border-2 p-1.5 transition ${
                accessibility.audioMuted
                  ? "border-rose-200 bg-rose-50 text-rose-600"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
              aria-label={accessibility.audioMuted ? "Unmute audio" : "Mute audio"}
              title={accessibility.audioMuted ? "Unmute Narration" : "Mute Narration"}
            >
              {accessibility.audioMuted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>

            {/* Accessibility Settings */}
            <button
              type="button"
              onClick={() => setShowA11y(true)}
              className="flex items-center gap-1 rounded-xl border-2 border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50"
              aria-label="Accessibility options"
            >
              <Accessibility className="h-4 w-4 text-purple-600" />
              <span className="hidden sm:inline">A11y</span>
            </button>
          </div>
        </div>
      </header>

      <AccessibilityModal open={showA11y} onClose={() => setShowA11y(false)} />
    </>
  );
}
