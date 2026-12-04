import { z } from "zod";

export const ModuleIdSchema = z.enum([
  "anatomy",
  "math",
  "geography",
  "animals",
  "physics",
  "arts",
  "puzzles",
]);
export type ModuleId = z.infer<typeof ModuleIdSchema>;

export const LanguageSchema = z.enum(["en", "fil"]);
export type Language = z.infer<typeof LanguageSchema>;

export const GradeLevelSchema = z.number().int().min(1).max(6);
export type GradeLevel = z.infer<typeof GradeLevelSchema>;

export const BilingualTextSchema = z.object({
  en: z.string().min(1),
  fil: z.string().min(1),
});
export type BilingualText = z.infer<typeof BilingualTextSchema>;

export const DepEdCompetencySchema = z.object({
  code: z.string().min(3),
  moduleId: ModuleIdSchema,
  subject: z.string(),
  gradeLevel: GradeLevelSchema,
  quarter: z.number().int().min(1).max(4),
  description: z.string(),
  descriptionFil: z.string(),
  curriculumTag: z.string().default("DepEd MELCs"),
});
export type DepEdCompetency = z.infer<typeof DepEdCompetencySchema>;

export const QuizQuestionSchema = z.object({
  id: z.string(),
  moduleId: ModuleIdSchema,
  competencyCode: z.string(),
  gradeMin: GradeLevelSchema,
  gradeMax: GradeLevelSchema,
  difficulty: z.enum(["easy", "standard", "challenge"]),
  prompt: BilingualTextSchema,
  options: z.array(BilingualTextSchema).min(2).max(4),
  correctIndex: z.number().int().min(0).max(3),
  hint: BilingualTextSchema,
  explanation: BilingualTextSchema,
});
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export const LessonDefinitionSchema = z.object({
  id: z.string(),
  moduleId: ModuleIdSchema,
  title: BilingualTextSchema,
  subtitle: BilingualTextSchema,
  gradeRange: z.tuple([GradeLevelSchema, GradeLevelSchema]),
  depedCode: z.string(),
  objectives: z.array(BilingualTextSchema).min(1),
  teacherGuide: z.string(),
  keyConcepts: z.array(
    z.object({
      term: z.string(),
      simpleExplanation: BilingualTextSchema,
    })
  ),
  estimatedMinutes: z.number().int().min(3).max(60),
});
export type LessonDefinition = z.infer<typeof LessonDefinitionSchema>;

export const CustomLessonPayloadSchema = z.object({
  title: z.string().min(3).max(120),
  moduleId: ModuleIdSchema,
  gradeLevel: GradeLevelSchema,
  competencyCode: z.string().min(2).max(40),
  objectives: z.array(z.string().min(2)).min(1).max(6),
  guideText: z.string().min(5).max(3000),
  quiz: z
    .array(
      z.object({
        prompt: z.string().min(3),
        options: z.array(z.string().min(1)).min(2).max(4),
        correctIndex: z.number().int().min(0).max(3),
        hint: z.string().optional(),
      })
    )
    .max(10),
});
export type CustomLessonPayload = z.infer<typeof CustomLessonPayloadSchema>;
