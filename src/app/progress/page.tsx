"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, Image as ImageIcon, Trophy } from "lucide-react";
import { CertificateModal } from "@/components/gamification/CertificateModal";
import { useApp } from "@/components/providers/AppProvider";
import { BUILTIN_LESSONS } from "@/content/deped-competencies";
import { BADGE_DEFINITIONS } from "@/engines/gamification/GamificationEngine";

interface ProgressResponse {
  lessons: Array<{
    module_id: string;
    lesson_id: string;
    competency_code: string;
    xp_earned: number;
    score_pct: number;
    completed: number;
  }>;
  recentAttempts: Array<{
    id: string;
    module_id: string;
    competency_code: string;
    score_pct: number;
    difficulty_level: string;
    mode: string;
    created_at: string;
  }>;
}

interface ArtworkRow {
  id: string;
  kind: string;
  title: string;
  recognized_label?: string;
  image_data_url: string;
  created_at: string;
}

export default function ProgressPage() {
  const { user, language, levelInfo, badges, recommendedDifficulty } = useApp();
  const [data, setData] = useState<ProgressResponse | null>(null);
  const [artworks, setArtworks] = useState<ArtworkRow[]>([]);
  const [certTarget, setCertTarget] = useState<{
    lessonTitle: string;
    moduleName: string;
    scorePct: number;
    depedCode: string;
  } | null>(null);

  useEffect(() => {
    (async () => {
      const [pRes, aRes] = await Promise.all([
        fetch(`/api/progress?userId=${encodeURIComponent(user.id)}`),
        fetch(`/api/artworks?userId=${encodeURIComponent(user.id)}`),
      ]);
      if (pRes.ok) setData(await pRes.json());
      if (aRes.ok) {
        const aJson = await aRes.json();
        setArtworks(aJson.artworks ?? []);
      }
    })();
  }, [user.id]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="playful-card mb-6 flex flex-wrap items-center justify-between gap-4 border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 via-white to-amber-50 p-6">
        <div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-900">
            Student Learning Passport • Grade {user.grade_level}
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">
            {user.name}&apos;s Progress & Badges
          </h1>
          <p className="mt-1 text-sm font-semibold text-slate-600">
            Adaptive Challenge Tier: <strong className="uppercase">{recommendedDifficulty}</strong>
          </p>
        </div>

        <div className="rounded-2xl border-2 border-amber-300 bg-white px-5 py-3 text-center">
          <p className="text-xs font-extrabold uppercase text-amber-700">
            Lv.{levelInfo.level} {levelInfo.title}
          </p>
          <p className="font-display text-3xl font-bold text-slate-900">
            {levelInfo.currentXp} XP
          </p>
        </div>
      </div>

      {/* Achievement Badges */}
      <section className="mb-8">
        <h2 className="mb-3 flex items-center gap-2 font-display text-2xl font-bold text-slate-900">
          <Trophy className="h-6 w-6 text-amber-500" /> Achievement Badges
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {BADGE_DEFINITIONS.map((b) => {
            const unlocked = badges.includes(b.id);
            return (
              <div
                key={b.id}
                className={`playful-card p-4 transition ${
                  unlocked
                    ? "border-amber-300 bg-amber-50/70"
                    : "border-slate-200 bg-slate-50 opacity-60"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{b.icon}</span>
                  <div>
                    <p className="font-display text-sm font-bold text-slate-900">
                      {language === "fil" ? b.titleFil : b.title}
                    </p>
                    <p className="text-xs font-semibold text-slate-600">{b.description}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Subject Mastery & Certificates */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="playful-card p-5 lg:col-span-7">
          <h2 className="mb-3 font-display text-xl font-bold text-slate-900">
            Subject Mastery & Certificates
          </h2>
          <div className="space-y-3">
            {BUILTIN_LESSONS.map((lesson) => {
              const row = data?.lessons.find((l) => l.module_id === lesson.moduleId);
              const pct = row?.score_pct ?? 0;
              return (
                <div
                  key={lesson.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div>
                    <Link
                      href={`/learn/${lesson.moduleId}`}
                      className="font-display text-base font-bold text-blue-700 hover:underline"
                    >
                      {lesson.title[language]}
                    </Link>
                    <p className="text-xs font-semibold text-slate-500">
                      DepEd {lesson.depedCode} • {row?.xp_earned ?? 0} XP • Best Score: {pct}%
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {row?.completed ? (
                      <>
                        <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCertTarget({
                              lessonTitle: lesson.title[language],
                              moduleName: lesson.moduleId.toUpperCase(),
                              scorePct: pct || 100,
                              depedCode: lesson.depedCode,
                            })
                          }
                          className="tactile-btn flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950"
                        >
                          <Award className="h-3.5 w-3.5" /> Certificate
                        </button>
                      </>
                    ) : (
                      <Link
                        href={`/learn/${lesson.moduleId}`}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
                      >
                        Start Lesson
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Saved Artworks & Sketches Gallery */}
        <section className="playful-card p-5 lg:col-span-5">
          <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-bold text-slate-900">
            <ImageIcon className="h-5 w-5 text-pink-600" /> My Saved Creations
          </h2>
          {artworks.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {artworks.map((art) => (
                <div
                  key={art.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={art.image_data_url}
                    alt={art.title}
                    className="h-28 w-full rounded-xl bg-slate-900 object-contain"
                  />
                  <p className="mt-1.5 truncate text-xs font-bold text-slate-800">
                    {art.title}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-2xl bg-slate-50 p-4 text-sm font-semibold text-slate-600">
              No saved drawings yet! Visit <strong>Animal Drawings Alive</strong> or{" "}
              <strong>Air Canvas Studio</strong> to save your first artwork.
            </p>
          )}
        </section>
      </div>

      {certTarget && (
        <CertificateModal
          open={true}
          onClose={() => setCertTarget(null)}
          studentName={user.name}
          lessonTitle={certTarget.lessonTitle}
          moduleName={certTarget.moduleName}
          scorePct={certTarget.scorePct}
          depedCode={certTarget.depedCode}
        />
      )}
    </div>
  );
}
