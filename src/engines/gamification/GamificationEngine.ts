import type { ModuleId } from "@/content/schemas";

export interface BadgeDefinition {
  id: string;
  title: string;
  titleFil: string;
  description: string;
  icon: string;
  moduleId?: ModuleId;
  xpThreshold?: number;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: "first-discovery",
    title: "Curious Explorer",
    titleFil: "Masigasig na Mananaliksik",
    description: "Completed your very first interactive learning activity!",
    icon: "🌟",
    xpThreshold: 25,
  },
  {
    id: "anatomy-ace",
    title: "Body Systems Detective",
    titleFil: "Detektib ng Katawan",
    description: "Explored human organs and completed an Anatomy challenge.",
    icon: "🫀",
    moduleId: "anatomy",
  },
  {
    id: "math-wizard",
    title: "Air Math Wizard",
    titleFil: "Salamangkero ng Matematika",
    description: "Solved equations, fractions, or shapes with Math Lab.",
    icon: "🧮",
    moduleId: "math",
  },
  {
    id: "globe-trotter",
    title: "World Navigator",
    titleFil: "Nabigador ng Mundo",
    description: "Explored countries and volcanoes on the 3D Earth.",
    icon: "🌍",
    moduleId: "geography",
  },
  {
    id: "animal-creator",
    title: "Wildlife Animator",
    titleFil: "Tagabuhay ng Hayop",
    description: "Brought an animal drawing to life in Animal Science.",
    icon: "🦁",
    moduleId: "animals",
  },
  {
    id: "physics-inventor",
    title: "Young Physicist",
    titleFil: "Batang Pisiko",
    description: "Experimented with forces, magnets, or orbits in Physics Lab.",
    icon: "🚀",
    moduleId: "physics",
  },
  {
    id: "air-artist",
    title: "Sky Painter",
    titleFil: "Pintor sa Hangin",
    description: "Created and saved an artwork in Air Canvas Studio.",
    icon: "🎨",
    moduleId: "arts",
  },
  {
    id: "puzzle-master",
    title: "Pattern Master",
    titleFil: "Eksperto sa Palaisipan",
    description: "Solved a spatial or pattern puzzle in Cognitive Games.",
    icon: "🧩",
    moduleId: "puzzles",
  },
];

export interface LevelInfo {
  level: number;
  title: string;
  currentXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progressPct: number;
}

const LEVEL_TITLES = [
  "Seedling Explorer",
  "Curious Star",
  "Discovery Scout",
  "Young Scientist",
  "Innovation Trailblazer",
  "Master Scholar",
];

export function computeLevelFromXP(totalXp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const perLevel = 150;
  const level = Math.floor(safeXp / perLevel) + 1;
  const xpIntoLevel = safeXp % perLevel;
  return {
    level,
    title: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)],
    currentXp: safeXp,
    xpIntoLevel,
    xpForNextLevel: perLevel,
    progressPct: Math.round((xpIntoLevel / perLevel) * 100),
  };
}

export function recommendDifficulty(
  recentScoresPct: number[]
): "easy" | "standard" | "challenge" {
  if (recentScoresPct.length === 0) return "standard";
  const avg =
    recentScoresPct.reduce((sum, s) => sum + s, 0) / recentScoresPct.length;
  if (avg >= 85) return "challenge";
  if (avg < 55) return "easy";
  return "standard";
}

export function getDailyChallenge(date = new Date()): {
  moduleId: ModuleId;
  title: string;
  prompt: string;
  bonusXp: number;
} {
  const pool: Array<{
    moduleId: ModuleId;
    title: string;
    prompt: string;
    bonusXp: number;
  }> = [
    {
      moduleId: "anatomy",
      title: "Heartbeat Check",
      prompt: "Point to the chest in Human Anatomy Explorer and inspect the Circulatory layer!",
      bonusXp: 40,
    },
    {
      moduleId: "geography",
      title: "Island Spotlight",
      prompt: "Summon the 3D Earth, locate the Philippines, and erupt Mount Mayon!",
      bonusXp: 40,
    },
    {
      moduleId: "math",
      title: "Air Math Builder",
      prompt: "Write an addition equation like 5 + 3 or slice a virtual pizza into quarters!",
      bonusXp: 40,
    },
    {
      moduleId: "animals",
      title: "Draw a Habitat Friend",
      prompt: "Sketch a frog or butterfly and inspect its complete life cycle!",
      bonusXp: 40,
    },
    {
      moduleId: "physics",
      title: "Gravity & Orbits",
      prompt: "Compare Earth vs Moon gravity or heat ice into steam in Physics Lab!",
      bonusXp: 40,
    },
  ];
  const dayIndex =
    (date.getFullYear() * 366 + date.getMonth() * 31 + date.getDate()) %
    pool.length;
  return pool[dayIndex];
}
