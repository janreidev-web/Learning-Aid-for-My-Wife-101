"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { GradeLevel, Language, ModuleId } from "@/content/schemas";
import { soundEffects } from "@/engines/audio/SoundEffects";
import { globalSpeechEngine } from "@/engines/audio/SpeechEngine";
import { BADGE_DEFINITIONS, computeLevelFromXP } from "@/engines/gamification/GamificationEngine";

export type ControlMode = "hybrid" | "camera" | "pointer";

export interface AccessibilitySettings {
  textSize: "normal" | "large" | "xlarge";
  reducedMotion: boolean;
  highContrast: boolean;
  captionsEnabled: boolean;
  audioMuted: boolean;
  speechRate: number;
}

export interface ActiveUser {
  id: string;
  name: string;
  role: "student" | "teacher" | "guest";
  grade_level: GradeLevel;
  preferred_language: Language;
}

interface ToastBanner {
  id: number;
  title: string;
  subtitle?: string;
  icon: string;
}

interface AppContextValue {
  user: ActiveUser;
  allUsers: ActiveUser[];
  switchUser: (userId: string) => Promise<void>;
  createGuestOrStudent: (name: string, grade: GradeLevel, role: "student" | "guest") => Promise<void>;
  language: Language;
  setLanguage: (lang: Language) => void;
  controlMode: ControlMode;
  setControlMode: (mode: ControlMode) => void;
  accessibility: AccessibilitySettings;
  updateAccessibility: (patch: Partial<AccessibilitySettings>) => void;
  totalXp: number;
  levelInfo: ReturnType<typeof computeLevelFromXP>;
  badges: string[];
  recommendedDifficulty: "easy" | "standard" | "challenge";
  refreshProgress: () => Promise<void>;
  awardProgress: (input: {
    moduleId: ModuleId;
    lessonId: string;
    competencyCode: string;
    xpDelta: number;
    scorePct?: number;
    completed?: boolean;
    timeSpentSec?: number;
    toastLabel?: string;
  }) => Promise<void>;
  speak: (text: string) => void;
  presentationMode: boolean;
  setPresentationMode: (val: boolean) => void;
}

const DEFAULT_USER: ActiveUser = {
  id: "student-maya",
  name: "Maya Santos",
  role: "student",
  grade_level: 3,
  preferred_language: "en",
};

const DEFAULT_A11Y: AccessibilitySettings = {
  textSize: "normal",
  reducedMotion: false,
  highContrast: false,
  captionsEnabled: true,
  audioMuted: false,
  speechRate: 0.96,
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ActiveUser>(DEFAULT_USER);
  const [allUsers, setAllUsers] = useState<ActiveUser[]>([DEFAULT_USER]);
  const [language, setLanguageState] = useState<Language>("en");
  const [controlMode, setControlMode] = useState<ControlMode>("hybrid");
  const [accessibility, setAccessibility] = useState<AccessibilitySettings>(DEFAULT_A11Y);
  const [totalXp, setTotalXp] = useState(145);
  const [badges, setBadges] = useState<string[]>(["first-discovery", "anatomy-ace"]);
  const [recommendedDifficulty, setRecommendedDifficulty] = useState<
    "easy" | "standard" | "challenge"
  >("standard");
  const [toasts, setToasts] = useState<ToastBanner[]>([]);
  const [presentationMode, setPresentationMode] = useState(false);

  const pushToast = useCallback((toast: Omit<ToastBanner, "id">) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const fetchProgressFor = useCallback(async (userId: string) => {
    try {
      const res = await fetch(`/api/progress?userId=${encodeURIComponent(userId)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.user) setUser(data.user);
      if (typeof data.totalXp === "number") setTotalXp(data.totalXp);
      if (Array.isArray(data.badges)) setBadges(data.badges);
      if (data.recommendedDifficulty) setRecommendedDifficulty(data.recommendedDifficulty);
    } catch {
      // Offline resilient
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const storedId =
          typeof window !== "undefined" ? localStorage.getItem("likhalab_user_id") : null;
        const usersRes = await fetch("/api/auth");
        if (usersRes.ok) {
          const d = await usersRes.json();
          if (Array.isArray(d.users) && d.users.length > 0) {
            setAllUsers(d.users);
            const active =
              d.users.find((u: ActiveUser) => u.id === storedId) ?? d.users[0];
            setUser(active);
            setLanguageState(active.preferred_language || "en");
            globalSpeechEngine.setLanguage(active.preferred_language || "en");
            await fetchProgressFor(active.id);
          }
        }
      } catch {
        // Ignore initial network failure
      }
    })();
  }, [fetchProgressFor]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const html = document.documentElement;
    html.dataset.textSize = accessibility.textSize;
    html.dataset.reducedMotion = String(accessibility.reducedMotion);
    html.dataset.highContrast = String(accessibility.highContrast);
    globalSpeechEngine.setMuted(accessibility.audioMuted);
    globalSpeechEngine.setRate(accessibility.speechRate);
    soundEffects.setMuted(accessibility.audioMuted);
  }, [accessibility]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    globalSpeechEngine.setLanguage(lang);
  }, []);

  const updateAccessibility = useCallback((patch: Partial<AccessibilitySettings>) => {
    setAccessibility((prev) => ({ ...prev, ...patch }));
  }, []);

  const switchUser = useCallback(
    async (userId: string) => {
      if (typeof window !== "undefined") {
        localStorage.setItem("likhalab_user_id", userId);
      }
      await fetchProgressFor(userId);
      const target = allUsers.find((u) => u.id === userId);
      if (target) {
        setLanguage(target.preferred_language);
      }
    },
    [allUsers, fetchProgressFor, setLanguage]
  );

  const createGuestOrStudent = useCallback(
    async (name: string, grade: GradeLevel, role: "student" | "guest") => {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          role,
          gradeLevel: grade,
          preferredLanguage: language,
        }),
      });
      if (!res.ok) return;
      const { user: created } = await res.json();
      setAllUsers((prev) => [...prev.filter((u) => u.id !== created.id), created]);
      setUser(created);
      if (typeof window !== "undefined") {
        localStorage.setItem("likhalab_user_id", created.id);
      }
      await fetchProgressFor(created.id);
    },
    [fetchProgressFor, language]
  );

  const refreshProgress = useCallback(async () => {
    await fetchProgressFor(user.id);
  }, [fetchProgressFor, user.id]);

  const awardProgress = useCallback(
    async (input: {
      moduleId: ModuleId;
      lessonId: string;
      competencyCode: string;
      xpDelta: number;
      scorePct?: number;
      completed?: boolean;
      timeSpentSec?: number;
      toastLabel?: string;
    }) => {
      try {
        const res = await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "activity",
            userId: user.id,
            ...input,
          }),
        });
        if (!res.ok) return;
        const data = await res.json();
        setTotalXp(data.totalXp);
        if (input.xpDelta > 0) {
          soundEffects.playSuccess();
          pushToast({
            icon: "✨",
            title: `+${input.xpDelta} XP!`,
            subtitle: input.toastLabel ?? "Awesome discovery!",
          });
        }
        if (Array.isArray(data.newlyAwardedBadges) && data.newlyAwardedBadges.length > 0) {
          setBadges((prev) => Array.from(new Set([...prev, ...data.newlyAwardedBadges])));
          for (const bid of data.newlyAwardedBadges) {
            const def = BADGE_DEFINITIONS.find((b) => b.id === bid);
            if (def) {
              pushToast({
                icon: def.icon,
                title: `Badge Unlocked: ${def.title}`,
                subtitle: def.description,
              });
            }
          }
        }
      } catch {
        // Resilient
      }
    },
    [pushToast, user.id]
  );

  const speak = useCallback(
    (text: string) => {
      globalSpeechEngine.speak(text, language);
    },
    [language]
  );

  const levelInfo = computeLevelFromXP(totalXp);

  return (
    <AppContext.Provider
      value={{
        user,
        allUsers,
        switchUser,
        createGuestOrStudent,
        language,
        setLanguage,
        controlMode,
        setControlMode,
        accessibility,
        updateAccessibility,
        totalXp,
        levelInfo,
        badges,
        recommendedDifficulty,
        refreshProgress,
        awardProgress,
        speak,
        presentationMode,
        setPresentationMode,
      }}
    >
      {children}
      {/* Encouraging XP & Badge Toast Stack */}
      <div className="pointer-events-none fixed right-4 top-20 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-3 rounded-2xl border-2 border-amber-300 bg-white px-4 py-3 shadow-lg"
          >
            <span className="text-2xl">{t.icon}</span>
            <div>
              <p className="font-display text-sm font-bold text-slate-800">{t.title}</p>
              {t.subtitle && <p className="text-xs text-slate-600">{t.subtitle}</p>}
            </div>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
