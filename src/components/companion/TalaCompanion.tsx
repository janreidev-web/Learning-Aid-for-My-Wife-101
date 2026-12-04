"use client";

import React, { useState } from "react";
import { HelpCircle, MessageCircle, Send, Sparkles, Volume2, X } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import type { ModuleId } from "@/content/schemas";

interface CompanionMessage {
  sender: "tala" | "student";
  text: string;
  source?: string;
  practice?: {
    prompt: string;
    options: string[];
    correctIndex: number;
    hint: string;
  };
}

export function TalaCompanion({
  moduleId,
  activeTopic,
}: {
  moduleId: ModuleId;
  activeTopic?: string;
}) {
  const { user, language, speak } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedPracticeOpt, setSelectedPracticeOpt] = useState<number | null>(null);
  const [messages, setMessages] = useState<CompanionMessage[]>([
    {
      sender: "tala",
      text:
        language === "fil"
          ? "Kumusta! Ako si Tala ang Tarsier! Magtanong ka sa akin o humingi ng hint!"
          : "Hi there! I'm Tala the Tarsier, your learning buddy! Ask me anything or tap 'Give Hint'!",
      source: "DepEd Curriculum Grounded",
    },
  ]);

  const askTala = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { sender: "student", text: trimmed }]);
    setInput("");
    setLoading(true);
    setSelectedPracticeOpt(null);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: trimmed,
          moduleId,
          gradeLevel: user.grade_level,
          language,
          activeTopic,
        }),
      });
      const data = await res.json();
      const replyText = data.message || "Let's explore together!";
      setMessages((prev) => [
        ...prev,
        {
          sender: "tala",
          text: replyText,
          source: data.groundedSource,
          practice: data.practiceQuestion,
        },
      ]);
      speak(replyText);
    } catch {
      setMessages((prev) => [
        ...prev,
        { sender: "tala", text: "Let's check the lesson card together!" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Mascot Trigger */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="tactile-btn fixed bottom-16 right-4 z-40 flex items-center gap-2 rounded-full border-2 border-amber-400 bg-gradient-to-br from-amber-300 to-orange-400 px-4 py-2.5 text-slate-900 shadow-xl"
        aria-label="Open Tala Learning Companion"
      >
        <span className="text-xl" aria-hidden="true">
          🦉
        </span>
        <span className="font-display text-sm font-bold">
          {language === "fil" ? "Tanungin si Tala" : "Ask Tala"}
        </span>
        <MessageCircle className="h-4 w-4" />
      </button>

      {open && (
        <div className="playful-card fixed bottom-28 right-4 z-50 flex h-[430px] w-[min(92vw,370px)] flex-col overflow-hidden border-2 border-amber-300 shadow-2xl">
          <div className="flex items-center justify-between bg-gradient-to-r from-amber-400 to-orange-400 px-4 py-3 text-slate-900">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-xl shadow">
                🦉
              </div>
              <div>
                <p className="font-display text-sm font-bold leading-tight">
                  Tala the Tarsier AI
                </p>
                <p className="text-[11px] font-bold opacity-85">
                  Grade {user.grade_level} • Curriculum Grounded
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full bg-white/60 p-1 hover:bg-white"
              aria-label="Close Tala"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#FFFBF2] p-3 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  m.sender === "student" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3 py-2 leading-relaxed ${
                    m.sender === "student"
                      ? "bg-blue-600 font-semibold text-white"
                      : "border border-amber-200 bg-white text-slate-800 shadow-sm"
                  }`}
                >
                  <p>{m.text}</p>
                  {m.practice && (
                    <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2">
                      <p className="font-bold text-slate-900">{m.practice.prompt}</p>
                      {m.practice.options.map((opt, oi) => {
                        const chosen = selectedPracticeOpt === oi;
                        const isCorrect = oi === m.practice!.correctIndex;
                        return (
                          <button
                            key={oi}
                            type="button"
                            onClick={() => setSelectedPracticeOpt(oi)}
                            className={`block w-full rounded-lg border px-2.5 py-1.5 text-left font-bold ${
                              chosen
                                ? isCorrect
                                  ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                                  : "border-amber-500 bg-amber-50 text-amber-900"
                                : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                            }`}
                          >
                            {opt}
                            {chosen && (isCorrect ? " ✅ Great!" : ` 💡 Hint: ${m.practice!.hint}`)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {m.sender === "tala" && (
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-slate-400">
                      <span>{m.source}</span>
                      <button
                        type="button"
                        onClick={() => speak(m.text)}
                        className="flex items-center gap-0.5 font-bold text-amber-700 hover:underline"
                      >
                        <Volume2 className="h-3 w-3" /> Listen
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-1.5 border-t border-amber-100 bg-white px-2.5 py-1.5">
            <button
              type="button"
              onClick={() => void askTala("Give me a hint")}
              className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-200"
            >
              <HelpCircle className="h-3 w-3" /> Hint
            </button>
            <button
              type="button"
              onClick={() => void askTala("Give me a practice question")}
              className="flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-1 text-[11px] font-bold text-indigo-900 hover:bg-indigo-200"
            >
              <Sparkles className="h-3 w-3" /> Practice
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askTala(input);
            }}
            className="flex items-center gap-2 border-t border-slate-100 bg-white p-2.5"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === "fil" ? "Magtanong kay Tala..." : "Ask Tala about this lesson..."
              }
              className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-amber-500 p-2 text-white hover:bg-amber-600 disabled:opacity-50"
              aria-label="Send question"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
