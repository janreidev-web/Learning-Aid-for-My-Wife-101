"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import type { GradeLevel, ModuleId } from "@/content/schemas";
import { getDailyChallenge } from "@/engines/gamification/GamificationEngine";

interface ModuleCardMeta {
  id: ModuleId;
  href: string;
  emoji: string;
  title: { en: string; fil: string };
  subject: string;
  description: { en: string; fil: string };
  badgeText: string;
  gradient: string;
  border: string;
  mvp?: boolean;
}

const MODULES: ModuleCardMeta[] = [
  {
    id: "anatomy",
    href: "/learn/anatomy",
    emoji: "🫀",
    title: { en: "Human Anatomy Explorer", fil: "Pagtuklas sa Katawan" },
    subject: "Science • Body Systems",
    description: {
      en: "Point to your heart, nose, temple, or bend your elbow on camera to reveal AR body systems!",
      fil: "Ituro ang puso, ilong, sintido, o siko sa kamera upang makita ang mga sistema ng katawan!",
    },
    badgeText: "Pose + Face + Hand AR",
    gradient: "from-rose-50 to-orange-50",
    border: "border-rose-300",
    mvp: true,
  },
  {
    id: "math",
    href: "/learn/math",
    emoji: "🧮",
    title: { en: "Air Writing Math Lab", fil: "Pagsulat sa Hangin (Math)" },
    subject: "Mathematics • Gr. 1–6",
    description: {
      en: "Pinch to write equations in the air, count fingers live, slice virtual pizzas & inspect shapes!",
      fil: "Magsulat ng numero sa hangin, magbilang ng daliri, at hatiin ang virtual na pizza!",
    },
    badgeText: "TensorFlow.js Math OCR",
    gradient: "from-blue-50 to-sky-50",
    border: "border-blue-300",
    mvp: true,
  },
  {
    id: "geography",
    href: "/learn/geography",
    emoji: "🌍",
    title: { en: "Gesture 3D Earth", fil: "3D Globo sa Kamay" },
    subject: "Geography • Philippines & World",
    description: {
      en: "Pinch both hands to summon & zoom Earth, explore the Philippines & erupt Mount Mayon!",
      fil: "Gamitin ang dalawang kamay upang palakihin ang Daigdig at bisitahin ang Pilipinas!",
    },
    badgeText: "Three.js + Natural Earth",
    gradient: "from-emerald-50 to-teal-50",
    border: "border-emerald-300",
    mvp: true,
  },
  {
    id: "animals",
    href: "/learn/animals",
    emoji: "🦁",
    title: { en: "Animal Drawings Alive", fil: "Buhayin ang Guhit na Hayop" },
    subject: "Animal Science • Life Cycles",
    description: {
      en: "Draw a lion, bird, fish, butterfly, or frog—watch AI recognize & animate your artwork!",
      fil: "Gumuhit ng hayop at panoorin itong gumalaw sa totoong tirahan nito!",
    },
    badgeText: "QuickDraw Sketch CNN",
    gradient: "from-amber-50 to-yellow-50",
    border: "border-amber-300",
    mvp: true,
  },
  {
    id: "physics",
    href: "/learn/physics",
    emoji: "🚀",
    title: { en: "Virtual Science Lab", fil: "Laboratoryo ng Pisika" },
    subject: "Physics & Space • Gr. 2–6",
    description: {
      en: "Experiment with gravity drops, magnets, RGB light mixing, Earth day/night & matter states!",
      fil: "Subukan ang grabidad, magnet, kulay ng ilaw, araw at gabi, at mga planeta!",
    },
    badgeText: "5 Interactive Sims",
    gradient: "from-indigo-50 to-violet-50",
    border: "border-indigo-300",
  },
  {
    id: "arts",
    href: "/learn/arts",
    emoji: "🎨",
    title: { en: "Air Canvas Art Studio", fil: "Pinta sa Hangin Studio" },
    subject: "Arts & Creativity",
    description: {
      en: "Paint with finger pinches, auto-snap shapes, bounce animated stickers & export PNGs!",
      fil: "Magpinta gamit ang daliri, ayusin ang hugis, at i-save ang iyong sining!",
    },
    badgeText: "Export & Gallery",
    gradient: "from-pink-50 to-fuchsia-50",
    border: "border-pink-300",
  },
  {
    id: "puzzles",
    href: "/learn/puzzles",
    emoji: "🧩",
    title: { en: "Cognitive Puzzle Games", fil: "Mga Palaisipan at Laro" },
    subject: "Logic & Spatial Reasoning",
    description: {
      en: "Frame a camera shot into a 4×4 jigsaw puzzle, match cards & solve number patterns!",
      fil: "Kumuha ng larawan gamit ang L-frame at buuin ang 4×4 puzzle!",
    },
    badgeText: "Two-Hand Frame Capture",
    gradient: "from-purple-50 to-fuchsia-50",
    border: "border-purple-300",
  },
];

export default function HomePage() {
  const { user, language, levelInfo, badges, createGuestOrStudent } = useApp();
  const [daily, setDaily] = useState(() => getDailyChallenge(new Date(2026, 0, 1)));
  useEffect(() => {
    const id = requestAnimationFrame(() => setDaily(getDailyChallenge(new Date())));
    return () => cancelAnimationFrame(id);
  }, []);
  const [gradeFilter, setGradeFilter] = useState<"all" | GradeLevel>("all");
  const [showJoin, setShowJoin] = useState(false);
  const [newName, setNewName] = useState("");
  const [newGrade, setNewGrade] = useState<GradeLevel>(3);

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await createGuestOrStudent(newName.trim(), newGrade, "student");
    setNewName("");
    setShowJoin(false);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      {/* Hero Adventure Banner */}
      <section className="playful-card relative mb-8 overflow-hidden border-2 border-amber-300 bg-gradient-to-br from-amber-50 via-white to-sky-50 p-6 sm:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3.5 py-1 text-xs font-extrabold text-amber-900">
              <Sparkles className="h-3.5 w-3.5" />
              {language === "fil"
                ? "Grades 1–6 Interactive AI & Gesture Classroom"
                : "Grades 1–6 Interactive AI & Gesture Classroom"}
            </div>
            <h1 className="font-display text-3xl font-bold leading-tight text-slate-900 sm:text-4xl lg:text-5xl">
              {language === "fil"
                ? `Maligayang pagdating, ${user.name}! Handa na ba mag-eksperimento?`
                : `Welcome, ${user.name}! Move, draw & discover without controllers!`}
            </h1>
            <p className="mt-3 max-w-2xl text-base font-semibold text-slate-600">
              {language === "fil"
                ? "Gamitin ang iyong mga kamay, galaw, at guhit sa harap ng webcam—o gumamit ng mouse at touchscreen anumang oras."
                : "Use your hands, body movement, and drawings with a standard webcam—or switch seamlessly to mouse, touch, and keyboard anytime."}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href={`/learn/${daily.moduleId}`}
                className="tactile-btn flex items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3 text-sm font-extrabold text-white hover:brightness-105"
              >
                <Compass className="h-4 w-4" />
                Daily Quest: {daily.title} (+{daily.bonusXp} XP)
              </Link>

              <Link
                href="/teacher"
                className="flex items-center gap-2 rounded-2xl border-2 border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                <GraduationCap className="h-4 w-4 text-blue-600" />
                Teacher Dashboard
              </Link>

              <button
                type="button"
                onClick={() => setShowJoin((v) => !v)}
                className="flex items-center gap-1.5 rounded-2xl border-2 border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-900 hover:bg-emerald-100"
              >
                <UserPlus className="h-4 w-4" />
                New Student Profile
              </button>
            </div>

            {showJoin && (
              <form
                onSubmit={(e) => void handleQuickCreate(e)}
                className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border-2 border-emerald-200 bg-white p-3 shadow-sm"
              >
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Student first name..."
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-semibold outline-none focus:border-emerald-500"
                />
                <select
                  value={newGrade}
                  onChange={(e) => setNewGrade(Number(e.target.value) as GradeLevel)}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-bold"
                >
                  {[1, 2, 3, 4, 5, 6].map((g) => (
                    <option key={g} value={g}>
                      Grade {g}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-1.5 text-sm font-extrabold text-white hover:bg-emerald-700"
                >
                  Start Learning
                </button>
              </form>
            )}
          </div>

          {/* Right Status & Privacy Card */}
          <div className="space-y-3 lg:col-span-4">
            <div className="rounded-3xl border-2 border-amber-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
                    Explorer Rank
                  </p>
                  <p className="font-display text-xl font-bold text-slate-900">
                    Lv.{levelInfo.level} {levelInfo.title}
                  </p>
                </div>
                <span className="text-3xl">🦉</span>
              </div>
              <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-amber-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all"
                  style={{ width: `${levelInfo.progressPct}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-xs font-bold text-slate-500">
                <span>{levelInfo.xpIntoLevel} / 150 XP to next level</span>
                <span>🏅 {badges.length} Badges</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs font-semibold text-emerald-950">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Privacy-First:</strong> All webcam vision & AI inference runs 100% locally in your browser. Zero video is stored or uploaded.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Grade Filter & Section Title */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            {language === "fil" ? "Mga Interactive Learning Labs" : "Interactive Learning Worlds"}
          </h2>
          <p className="text-sm font-semibold text-slate-600">
            Aligned with Philippine DepEd Elementary MELCs • Grades 1–6
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", 1, 2, 3, 4, 5, 6] as const).map((g) => (
            <button
              key={String(g)}
              type="button"
              onClick={() => setGradeFilter(g)}
              className={`rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                gradeFilter === g
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {g === "all" ? "All Grades" : `Gr.${g}`}
            </button>
          ))}
        </div>
      </div>

      {/* Module Cards Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((mod) => (
          <Link
            key={mod.id}
            href={mod.href}
            className={`group playful-card flex flex-col justify-between bg-gradient-to-br ${mod.gradient} ${mod.border} p-5 transition hover:-translate-y-1 hover:shadow-lg`}
          >
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-3xl shadow-sm">
                  {mod.emoji}
                </span>
                <span className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-extrabold text-slate-700 shadow-xs">
                  {mod.badgeText}
                </span>
              </div>

              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                {mod.subject}
              </p>
              <h3 className="mt-0.5 font-display text-xl font-bold text-slate-900">
                {mod.title[language]}
              </h3>
              <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-700">
                {mod.description[language]}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-900/10 pt-3">
              <span className="text-xs font-extrabold text-slate-600">
                {mod.mvp ? "⭐ Core Discovery Lab" : "✨ Interactive Studio"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-slate-900 shadow-xs transition group-hover:bg-slate-900 group-hover:text-white">
                Explore <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
