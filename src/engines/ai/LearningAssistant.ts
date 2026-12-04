import { ANATOMY_ORGANS } from "@/content/anatomy-data";
import { ANIMAL_PROFILES } from "@/content/animals-data";
import { BUILTIN_LESSONS, DEPED_COMPETENCIES } from "@/content/deped-competencies";
import { COUNTRIES_DATA, VOLCANO_SITES } from "@/content/geography-data";
import { QUIZ_BANK } from "@/content/quizzes";
import type { GradeLevel, Language, ModuleId } from "@/content/schemas";

export interface CompanionContext {
  moduleId: ModuleId;
  gradeLevel: GradeLevel;
  language: Language;
  activeTopic?: string;
  lastQuestionPrompt?: string;
}

export interface CompanionReply {
  message: string;
  hint?: string;
  practiceQuestion?: {
    prompt: string;
    options: string[];
    correctIndex: number;
    hint: string;
  };
  groundedSource: string;
}

/**
 * Curriculum-grounded Socratic learning companion ("Tala the Tarsier").
 * Never fabricates answers outside verified lesson & DepEd MELCs content.
 */
export function generateGroundedReply(
  userQuery: string,
  ctx: CompanionContext
): CompanionReply {
  const q = userQuery.toLowerCase().trim();
  const lang = ctx.language;
  const lesson = BUILTIN_LESSONS.find((l) => l.moduleId === ctx.moduleId);
  const comp = DEPED_COMPETENCIES.find((c) => c.code === lesson?.depedCode);
  const groundedSource = comp ? `${comp.curriculumTag}: ${comp.code}` : "LikhaLab Curriculum";

  // Hint request: never spoil immediately—offer Socratic nudge first
  if (/(hint|clue|help|tulong|pahiwatig|answer|sagot)/i.test(q)) {
    const matchingQuiz =
      QUIZ_BANK.find(
        (item) =>
          item.moduleId === ctx.moduleId &&
          (!ctx.lastQuestionPrompt ||
            item.prompt[lang].toLowerCase().includes(ctx.lastQuestionPrompt.toLowerCase().slice(0, 18)))
      ) ?? QUIZ_BANK.find((item) => item.moduleId === ctx.moduleId);

    if (matchingQuiz) {
      return {
        message:
          lang === "fil"
            ? `Magandang tanong! Sa halip na ibigay agad ang sagot, pag-isipan natin ang clue na ito: ${matchingQuiz.hint.fil}`
            : `Great curiosity! Instead of giving away the answer right away, think about this clue: ${matchingQuiz.hint.en}`,
        hint: matchingQuiz.hint[lang],
        groundedSource,
      };
    }
  }

  // Practice question request
  if (/(practice|quiz|question|tanong|subok|challenge)/i.test(q)) {
    const candidates = QUIZ_BANK.filter((item) => item.moduleId === ctx.moduleId);
    const chosen = candidates[Math.floor(Date.now() / 1000) % Math.max(1, candidates.length)];
    if (chosen) {
      return {
        message:
          lang === "fil"
            ? "Tara, subukan natin itong practice question para sa iyong baitang!"
            : "Awesome! Let's try a quick practice question tailored to this lesson:",
        practiceQuestion: {
          prompt: chosen.prompt[lang],
          options: chosen.options.map((o) => o[lang]),
          correctIndex: chosen.correctIndex,
          hint: chosen.hint[lang],
        },
        groundedSource: chosen.competencyCode,
      };
    }
  }

  // Topic-matched responses per module
  if (ctx.moduleId === "anatomy") {
    const organ = ANATOMY_ORGANS.find(
      (o) =>
        q.includes(o.id) ||
        o.name.en.toLowerCase().split(" ").some((w) => w.length > 3 && q.includes(w)) ||
        (ctx.activeTopic && o.id === ctx.activeTopic)
    );
    if (organ) {
      const fn = ctx.gradeLevel <= 3 ? organ.functionSimple[lang] : organ.functionDetailed[lang];
      return {
        message:
          lang === "fil"
            ? `${organ.name.fil}: ${organ.definition.fil} ${fn} Alam mo ba? ${organ.funFact.fil}`
            : `${organ.name.en}: ${organ.definition.en} ${fn} Fun fact: ${organ.funFact.en}`,
        hint: organ.gestureHint[lang],
        groundedSource,
      };
    }
  }

  if (ctx.moduleId === "geography") {
    const volcano = VOLCANO_SITES.find((v) => q.includes(v.id) || q.includes(v.name.toLowerCase()));
    if (volcano) {
      return {
        message: `${volcano.name} (${volcano.country}): ${volcano.description[lang]}`,
        groundedSource,
      };
    }
    const country = COUNTRIES_DATA.find(
      (c) => q.includes(c.name.toLowerCase()) || q.includes(c.nameFil.toLowerCase()) || ctx.activeTopic === c.id
    );
    if (country) {
      return {
        message: `${country.flagEmoji} ${lang === "fil" ? country.nameFil : country.name} (${country.continent}): ${country.highlights[lang]} ${country.culturalFact[lang]}`,
        groundedSource,
      };
    }
  }

  if (ctx.moduleId === "animals") {
    const animalKey = Object.keys(ANIMAL_PROFILES).find(
      (k) => q.includes(k) || q.includes(ANIMAL_PROFILES[k].name.fil.toLowerCase()) || ctx.activeTopic === k
    );
    if (animalKey) {
      const a = ANIMAL_PROFILES[animalKey];
      return {
        message: `${a.emoji} ${a.name[lang]} (${a.classification[lang]}): ${a.characteristics[lang]} ${a.funFact[lang]}`,
        groundedSource,
      };
    }
  }

  if (ctx.moduleId === "math") {
    if (/(fraction|pizza|hati|praksyon)/i.test(q)) {
      return {
        message:
          lang === "fil"
            ? "Sa praksyon (fraction), ang itaas na numero (numerator) ay nagsasabi kung ilang hiwa ang kinuha, at ang ibaba (denominator) ay kung ilang pantay na hiwa mayroon sa isang buong pizza!"
            : "In a fraction like 1/4, the bottom number (denominator) tells how many EQUAL slices make 1 whole pizza, and the top number (numerator) counts the slices you selected!",
        groundedSource,
      };
    }
    if (/(triangle|tatsulok|angle|shape|hugis)/i.test(q)) {
      return {
        message:
          lang === "fil"
            ? "Ang tatsulok (triangle) ay may 3 tuwid na gilid at 3 sulok na laging may kabuuang 180°. Subukan mong iguhit sa Geometry tab!"
            : "A triangle always has 3 straight sides and 3 internal angles that add up to 180°. Try drawing one in the Geometry tab to measure your exact angles!",
        groundedSource,
      };
    }
  }

  // Grounded lesson summary fallback
  if (lesson) {
    const conceptsText = lesson.keyConcepts
      .slice(0, 2)
      .map((c) => `• ${c.term}: ${c.simpleExplanation[lang]}`)
      .join(" ");
    return {
      message:
        lang === "fil"
          ? `Narito ako para tumulong sa "${lesson.title.fil}"! ${conceptsText} Maaari kang magtanong tungkol sa paksa o humingi ng "practice question" o "hint".`
          : `I'm Tala, your learning buddy for "${lesson.title.en}"! ${conceptsText} Ask me about any term here, or ask for a "hint" or "practice question"!`,
      groundedSource,
    };
  }

  return {
    message:
      lang === "fil"
        ? "Magaling ang pagsubok mo! Piliin ang anumang bahagi sa screen o humingi ng practice question!"
        : "You're doing wonderfully! Point to any element on screen or ask me for a hint or practice question!",
    groundedSource,
  };
}
