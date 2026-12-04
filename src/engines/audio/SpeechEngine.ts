import type { Language } from "@/content/schemas";

export interface CaptionListener {
  (caption: { text: string; language: Language; speaking: boolean }): void;
}

/**
 * Browser Web Speech API narration engine supporting English and Filipino/Tagalog
 * with synchronized closed-caption emission and automatic voice fallback.
 */
export class SpeechEngine {
  private muted = false;
  private rate = 0.96;
  private language: Language = "en";
  private listeners = new Set<CaptionListener>();
  private captionTimeout: ReturnType<typeof setTimeout> | null = null;

  public subscribe(listener: CaptionListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setRate(rate: number): void {
    this.rate = Math.min(1.4, Math.max(0.65, rate));
  }

  public setLanguage(lang: Language): void {
    this.language = lang;
  }

  private emit(text: string, speaking: boolean): void {
    for (const listener of this.listeners) {
      listener({ text, language: this.language, speaking });
    }
  }

  private pickVoice(lang: Language): SpeechSynthesisVoice | null {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    if (lang === "fil") {
      const filVoice = voices.find((v) =>
        /^(fil|tl|tgl)/i.test(v.lang) || /filipino|tagalog/i.test(v.name)
      );
      if (filVoice) return filVoice;
    }

    const enVoice =
      voices.find((v) => /^en-(PH|US|GB)/i.test(v.lang)) ??
      voices.find((v) => /^en/i.test(v.lang));
    return enVoice ?? voices[0];
  }

  public speak(text: string, langOverride?: Language): void {
    const targetLang = langOverride ?? this.language;
    if (this.captionTimeout) {
      clearTimeout(this.captionTimeout);
      this.captionTimeout = null;
    }

    // Always emit caption even when muted or TTS unavailable
    this.emit(text, !this.muted);

    if (
      this.muted ||
      typeof window === "undefined" ||
      !("speechSynthesis" in window)
    ) {
      this.captionTimeout = setTimeout(() => this.emit(text, false), 4200);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = targetLang === "fil" ? "fil-PH" : "en-US";
      utterance.rate = this.rate;
      utterance.pitch = 1.05;

      const voice = this.pickVoice(targetLang);
      if (voice) utterance.voice = voice;

      utterance.onend = () => this.emit(text, false);
      utterance.onerror = () => this.emit(text, false);
      window.speechSynthesis.speak(utterance);
    } catch {
      this.captionTimeout = setTimeout(() => this.emit(text, false), 3500);
    }
  }

  public stop(): void {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    this.emit("", false);
  }
}

export const globalSpeechEngine = new SpeechEngine();
