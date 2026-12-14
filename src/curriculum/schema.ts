import { z } from 'zod';

/** Languages the content architecture supports. Only English is complete (see docs/STATUS.md). */
export const LANGUAGES = ['en', 'hi', 'mr'] as const;
export type Language = (typeof LANGUAGES)[number];

/** Localised text: English required, other languages optional and fall back to English. */
export const LocalizedTextSchema = z.object({
  en: z.string().min(1),
  hi: z.string().optional(),
  mr: z.string().optional(),
});
export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export const ClassLevelSchema = z.union([z.literal(8), z.literal(9), z.literal(10), z.literal(11), z.literal(12)]);
export type ClassLevel = z.infer<typeof ClassLevelSchema>;
export const CLASS_LEVELS: readonly ClassLevel[] = [8, 9, 10, 11, 12];

export const MappingStatusSchema = z.enum(['unverified', 'verified']);

export const BoardSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Whether chapter ↔ official syllabus mapping has been checked against the board's published document. */
  mappingStatus: MappingStatusSchema,
  syllabusSource: z.string().optional(),
});
export type Board = z.infer<typeof BoardSchema>;

export const ChapterSchema = z.object({
  id: z.string().regex(/^c\d{1,2}-[a-z0-9-]+$/),
  classLevel: ClassLevelSchema,
  title: z.string().min(1),
  strand: z.enum(['number', 'algebra', 'geometry', 'trigonometry', 'calculus', 'statistics', 'probability', 'discrete', 'mensuration', 'vectors']),
  /** Per-board mapping. Absent ⇒ unmapped. */
  boardMappings: z.record(z.string(), MappingStatusSchema).default({}),
  lessonIds: z.array(z.string()).default([]),
  generatorIds: z.array(z.string()).default([]),
});
export type Chapter = z.infer<typeof ChapterSchema>;

const WorkedExampleSchema = z.object({
  problem: z.string(),
  steps: z.array(z.string()).min(1),
  answer: z.string(),
});

const ApplicationSchema = z.object({
  field: z.string(),
  description: z.string(),
  /** Reference supporting the claim, when a documented real-world use is described. */
  source: z.string().optional(),
});

export const VisualizationIdSchema = z.enum([
  'pythagoras', 'quadratic', 'unit-circle', 'calculus', 'probability-sim', 'bayes', 'statistics', 'sequences',
]);
export type VisualizationId = z.infer<typeof VisualizationIdSchema>;

/** The standard 19-part learning structure. */
export const LessonSchema = z.object({
  id: z.string(),
  title: z.string(),
  kind: z.enum(['topic', 'theorem']),
  classLevels: z.array(ClassLevelSchema).min(1),
  chapterIds: z.array(z.string()),
  /** 'complete' = all 19 sections authored. 'reference' = statement-level summary only. */
  completeness: z.enum(['complete', 'reference']),
  languagesAvailable: z.array(z.enum(LANGUAGES)).min(1),
  introduction: z.string(),
  learningObjectives: z.array(z.string()).min(1),
  whyLearn: z.string(),
  prerequisites: z.array(z.string()),
  conceptualExplanation: z.string(),
  definition: z.string(),
  formulas: z.array(z.object({ latex: z.string(), name: z.string(), variables: z.array(z.object({ symbol: z.string(), meaning: z.string() })) })),
  derivation: z.array(z.string()),
  proof: z.object({
    statement: z.string(),
    assumptions: z.array(z.string()),
    steps: z.array(z.string()),
    alternativeProofs: z.array(z.string()).default([]),
    /** Interactive animations illustrate; only `proof` steps are logical proofs. */
    visualNote: z.string(),
  }).optional(),
  visualization: VisualizationIdSchema.optional(),
  realWorldApplications: z.array(ApplicationSchema),
  industryApplications: z.array(ApplicationSchema),
  examples: z.object({
    beginner: z.array(WorkedExampleSchema),
    intermediate: z.array(WorkedExampleSchema),
    advanced: z.array(WorkedExampleSchema),
  }),
  commonMistakes: z.array(z.string()),
  generatorIds: z.array(z.string()),
  summary: z.array(z.string()),
});
export type Lesson = z.infer<typeof LessonSchema>;
export type WorkedExample = z.infer<typeof WorkedExampleSchema>;

/** Compact reference entry for the theorem library (used when a full lesson is not yet written). */
export const TheoremReferenceSchema = z.object({
  id: z.string(),
  name: z.string(),
  area: z.enum(['geometry', 'algebra', 'probability', 'calculus', 'trigonometry']),
  classLevels: z.array(ClassLevelSchema),
  statement: z.string(),
  conditions: z.array(z.string()),
  /** KaTeX formula(s). */
  formula: z.string(),
  proofIdea: z.string(),
  application: z.string(),
  lessonId: z.string().optional(),
});
export type TheoremReference = z.infer<typeof TheoremReferenceSchema>;
