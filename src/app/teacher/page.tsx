"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  Download,
  FileJson,
  Maximize2,
  PlusCircle,
  Presentation,
  Users,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { BUILTIN_LESSONS } from "@/content/deped-competencies";
import type { ModuleId } from "@/content/schemas";

interface AnalyticsPayload {
  students: Array<{
    id: string;
    name: string;
    gradeLevel: number;
    xp: number;
    completedCount: number;
    avgScore: number;
    attemptsCount: number;
  }>;
  competencies: Array<{
    code: string;
    moduleId: string;
    subject: string;
    gradeLevel: number;
    description: string;
    attempts: number;
    avgScore: number | null;
    needsAttention: boolean;
  }>;
  topicsNeedingReview: Array<{
    code: string;
    subject: string;
    gradeLevel: number;
    description: string;
    avgScore: number | null;
  }>;
}

interface CustomLesson {
  id: string;
  moduleId: string;
  title: string;
  gradeLevel: number;
  competencyCode: string;
  objectives: string[];
  guideText: string;
}

export default function TeacherDashboardPage() {
  const router = useRouter();
  const { user, switchUser, setPresentationMode, language } = useApp();
  const [gradeFilter, setGradeFilter] = useState<string>("all");
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [customLessons, setCustomLessons] = useState<CustomLesson[]>([]);

  // Custom Lesson Form
  const [title, setTitle] = useState("");
  const [moduleId, setModuleId] = useState<ModuleId>("anatomy");
  const [gradeLevel, setGradeLevel] = useState<number>(4);
  const [competencyCode, setCompetencyCode] = useState("S4LT-IIa-b-1");
  const [objectiveText, setObjectiveText] = useState("");
  const [guideText, setGuideText] = useState("");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const q = gradeFilter === "all" ? "" : `?grade=${gradeFilter}`;
    const [aRes, lRes] = await Promise.all([
      fetch(`/api/analytics${q}`),
      fetch(`/api/lessons${q}`),
    ]);
    if (aRes.ok) setAnalytics(await aRes.json());
    if (lRes.ok) {
      const ld = await lRes.json();
      setCustomLessons(ld.custom ?? []);
    }
  }, [gradeFilter]);

  useEffect(() => {
    let active = true;
    const q = gradeFilter === "all" ? "" : `?grade=${gradeFilter}`;
    (async () => {
      const [aRes, lRes] = await Promise.all([
        fetch(`/api/analytics${q}`),
        fetch(`/api/lessons${q}`),
      ]);
      if (!active) return;
      if (aRes.ok) setAnalytics(await aRes.json());
      if (lRes.ok) {
        const ld = await lRes.json();
        setCustomLessons(ld.custom ?? []);
      }
    })();
    return () => {
      active = false;
    };
  }, [gradeFilter]);

  const handleLaunchPresentation = (targetModuleId: string) => {
    setPresentationMode(true);
    router.push(`/learn/${targetModuleId}`);
  };

  const handleCreateCustomLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !objectiveText.trim() || !guideText.trim()) return;
    const res = await fetch("/api/lessons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        teacherId: user.role === "teacher" ? user.id : "teacher-clara",
        title: title.trim(),
        moduleId,
        gradeLevel,
        competencyCode: competencyCode.trim(),
        objectives: objectiveText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        guideText: guideText.trim(),
        quiz: [],
      }),
    });
    if (res.ok) {
      setTitle("");
      setObjectiveText("");
      setGuideText("");
      setSaveMessage("Custom lesson saved to classroom database!");
      setTimeout(() => setSaveMessage(null), 3000);
      await loadData();
    }
  };

  const exportJson = () => {
    if (!analytics) return;
    const blob = new Blob([JSON.stringify(analytics, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "likhalab-analytics-report.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const visibleBuiltIn = BUILTIN_LESSONS.filter((l) =>
    gradeFilter === "all"
      ? true
      : Number(gradeFilter) >= l.gradeRange[0] && Number(gradeFilter) <= l.gradeRange[1]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {/* Top Educator Banner */}
      <div className="playful-card mb-6 flex flex-wrap items-center justify-between gap-4 border-2 border-blue-200 bg-gradient-to-r from-blue-50 via-white to-indigo-50 p-6">
        <div>
          <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-extrabold text-blue-900">
            Philippine DepEd MELCs Aligned • Classroom Control Center
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">
            Teacher Dashboard & Presentation Studio
          </h1>
          <p className="mt-1 text-sm font-semibold text-slate-600">
            Manage grade-level modules, monitor competency mastery, launch full-screen demos, and author custom lessons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void switchUser("guest-explorer")}
            className="rounded-xl border-2 border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-900"
          >
            🎭 Enter Guest Demo Mode
          </button>
          <a
            href={`/api/analytics?format=csv${gradeFilter !== "all" ? `&grade=${gradeFilter}` : ""}`}
            className="tactile-btn flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-extrabold text-white"
          >
            <Download className="h-4 w-4" /> Export CSV Report
          </a>
          <button
            type="button"
            onClick={exportJson}
            className="flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-700"
          >
            <FileJson className="h-4 w-4" /> Export JSON
          </button>
        </div>
      </div>

      {/* Grade Filter */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <span className="text-xs font-extrabold uppercase text-slate-500">
          Filter Grade Level:
        </span>
        {["all", "1", "2", "3", "4", "5", "6"].map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGradeFilter(g)}
            className={`rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
              gradeFilter === g
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            {g === "all" ? "All Grades (1–6)" : `Grade ${g}`}
          </button>
        ))}
      </div>

      {/* Topics Needing Instruction Alert */}
      {analytics && analytics.topicsNeedingReview.length > 0 && (
        <div className="mb-6 rounded-3xl border-2 border-amber-300 bg-amber-50 p-4">
          <p className="flex items-center gap-2 font-display text-base font-bold text-amber-950">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            Topics Recommended for Further Classroom Instruction (&lt; 70% mastery)
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {analytics.topicsNeedingReview.map((t) => (
              <div
                key={t.code}
                className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs"
              >
                <strong>{t.code}</strong> ({t.subject} Gr.{t.gradeLevel}):{" "}
                <span className="font-bold text-rose-600">{t.avgScore}% avg</span> — {t.description}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Classroom Presentation Lessons & Teaching Guides */}
        <section className="space-y-4 lg:col-span-7">
          <div className="playful-card p-5">
            <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-bold text-slate-900">
              <Presentation className="h-5 w-5 text-blue-600" /> Classroom Presentation & Teaching Guides
            </h2>
            <div className="space-y-3">
              {visibleBuiltIn.map((lesson) => (
                <div
                  key={lesson.id}
                  className="rounded-2xl border-2 border-slate-100 bg-slate-50/70 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-extrabold text-blue-800">
                        {lesson.depedCode} • Grades {lesson.gradeRange[0]}–{lesson.gradeRange[1]}
                      </span>
                      <h3 className="mt-1 font-display text-lg font-bold text-slate-900">
                        {lesson.title[language]}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLaunchPresentation(lesson.moduleId)}
                      className="tactile-btn flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white"
                    >
                      <Maximize2 className="h-3.5 w-3.5" /> Full-Screen Present
                    </button>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-slate-700">
                    <strong>Teaching Guide:</strong> {lesson.teacherGuide}
                  </p>
                  <ul className="mt-2 list-disc pl-5 text-xs text-slate-600">
                    {lesson.objectives.map((o, idx) => (
                      <li key={idx}>{o[language]}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* DepEd Competency Matrix */}
          {analytics && (
            <div className="playful-card p-5">
              <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-bold text-slate-900">
                <BookOpen className="h-5 w-5 text-emerald-600" /> DepEd MELCs Competency Monitor
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b-2 border-slate-100 text-slate-500">
                      <th className="py-2 pr-3">Code</th>
                      <th className="py-2 pr-3">Subject & Grade</th>
                      <th className="py-2 pr-3">Competency</th>
                      <th className="py-2 text-right">Avg Mastery</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.competencies.map((c) => (
                      <tr key={c.code} className="border-b border-slate-100">
                        <td className="py-2 pr-3 font-mono font-bold text-indigo-700">
                          {c.code}
                        </td>
                        <td className="py-2 pr-3 font-bold">
                          {c.subject} (Gr.{c.gradeLevel})
                        </td>
                        <td className="py-2 pr-3 text-slate-600">{c.description}</td>
                        <td className="py-2 text-right font-extrabold">
                          {c.avgScore !== null ? (
                            <span
                              className={
                                c.avgScore < 70 ? "text-rose-600" : "text-emerald-700"
                              }
                            >
                              {c.avgScore}%
                            </span>
                          ) : (
                            <span className="text-slate-400">No data</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Right: Student Roster Analytics + Custom Lesson Authoring */}
        <section className="space-y-4 lg:col-span-5">
          {analytics && (
            <div className="playful-card p-5">
              <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-bold text-slate-900">
                <Users className="h-5 w-5 text-blue-600" /> Student Participation & Scores
              </h2>
              <div className="space-y-2.5">
                {analytics.students.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-display text-sm font-bold text-slate-900">
                        {st.name}{" "}
                        <span className="text-slate-500">(Grade {st.gradeLevel})</span>
                      </p>
                      <p className="text-slate-500">
                        {st.completedCount} completed • {st.attemptsCount} quizzes • {st.xp} XP
                      </p>
                    </div>
                    <span className="rounded-full bg-blue-50 px-3 py-1 font-extrabold text-blue-800">
                      {st.avgScore}% avg
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Create Custom Lesson Form */}
          <form
            onSubmit={(e) => void handleCreateCustomLesson(e)}
            className="playful-card border-2 border-indigo-200 p-5"
          >
            <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-bold text-slate-900">
              <PlusCircle className="h-5 w-5 text-indigo-600" /> Create Custom Classroom Lesson
            </h2>
            <div className="space-y-3 text-xs">
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Lesson Title (e.g., Parts of the Digestive System)"
                className="w-full rounded-xl border-2 border-slate-200 px-3 py-2 font-semibold outline-none focus:border-indigo-500"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={moduleId}
                  onChange={(e) => setModuleId(e.target.value as ModuleId)}
                  className="rounded-xl border-2 border-slate-200 px-3 py-2 font-bold"
                >
                  <option value="anatomy">Anatomy</option>
                  <option value="math">Mathematics</option>
                  <option value="geography">Geography 3D Earth</option>
                  <option value="animals">Animal Science</option>
                  <option value="physics">Physics Lab</option>
                  <option value="arts">Arts Studio</option>
                  <option value="puzzles">Puzzles</option>
                </select>
                <select
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(Number(e.target.value))}
                  className="rounded-xl border-2 border-slate-200 px-3 py-2 font-bold"
                >
                  {[1, 2, 3, 4, 5, 6].map((g) => (
                    <option key={g} value={g}>
                      Grade {g}
                    </option>
                  ))}
                </select>
              </div>
              <input
                required
                value={competencyCode}
                onChange={(e) => setCompetencyCode(e.target.value)}
                placeholder="DepEd / Curriculum Code (e.g., S4LT-IIa-b-1)"
                className="w-full rounded-xl border-2 border-slate-200 px-3 py-2 font-mono font-bold outline-none focus:border-indigo-500"
              />
              <textarea
                required
                rows={2}
                value={objectiveText}
                onChange={(e) => setObjectiveText(e.target.value)}
                placeholder="Learning objectives (one per line)"
                className="w-full rounded-xl border-2 border-slate-200 px-3 py-2 font-semibold outline-none focus:border-indigo-500"
              />
              <textarea
                required
                rows={2}
                value={guideText}
                onChange={(e) => setGuideText(e.target.value)}
                placeholder="Teacher classroom notes / activity prompt..."
                className="w-full rounded-xl border-2 border-slate-200 px-3 py-2 font-semibold outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="tactile-btn w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-extrabold text-white hover:bg-indigo-700"
              >
                Save Custom Lesson
              </button>
              {saveMessage && (
                <p className="font-bold text-emerald-700">{saveMessage}</p>
              )}
            </div>

            {customLessons.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="mb-2 text-xs font-extrabold uppercase text-slate-500">
                  Saved Teacher Lessons ({customLessons.length})
                </p>
                <div className="space-y-2">
                  {customLessons.map((cl) => (
                    <div
                      key={cl.id}
                      className="flex items-center justify-between rounded-xl bg-indigo-50 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-indigo-950">{cl.title}</p>
                        <p className="text-[11px] text-indigo-700">
                          Gr.{cl.gradeLevel} • {cl.competencyCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLaunchPresentation(cl.moduleId)}
                        className="rounded-lg bg-white px-2.5 py-1 font-bold text-indigo-800 shadow-xs"
                      >
                        Present
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>
        </section>
      </div>
    </div>
  );
}
