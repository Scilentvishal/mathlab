# Mathematical Content Schemas

All curriculum and theorem data are validated at test time using Zod schemas defined in `src/curriculum/schema.ts`.

## 1. `BoardSchema`
| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | Unique board slug (e.g. `cbse`, `maharashtra`) |
| `name` | `string` | Display name |
| `mappingStatus` | `'unverified' \| 'verified'` | Whether chapter mappings have been checked against an official syllabus |
| `syllabusSource` | `string?` | Official syllabus URL or document reference |

## 2. `ChapterSchema`
| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` (`/^c\d{1,2}-[a-z0-9-]+$/`) | Unique chapter identifier (e.g. `c10-triangles`) |
| `classLevel` | `8 \| 9 \| 10 \| 11 \| 12` | Target school class |
| `title` | `string` | Chapter title |
| `strand` | enum | `number`, `algebra`, `geometry`, `trigonometry`, `calculus`, `statistics`, `probability`, `discrete`, `mensuration`, `vectors` |
| `boardMappings` | `Record<string, 'unverified' \| 'verified'>` | Per-board verification status |
| `lessonIds` | `string[]` | Linked lessons in `lessonRegistry.ts` |
| `generatorIds` | `string[]` | Linked practice generators in `generators.ts` |

## 3. `LessonSchema` (19-Part Standard Learning Structure)
| Section | Field | Description |
| --- | --- | --- |
| Metadata | `id`, `title`, `kind`, `classLevels`, `chapterIds`, `completeness`, `languagesAvailable` | Indexing, completeness (`complete` vs `reference`), and translation tracking |
| 1 | `introduction` | Plain-language overview |
| 2 | `learningObjectives` | Array of measurable outcomes |
| 3 | `whyLearn` | Motivation and conceptual importance |
| 4 | `prerequisites` | Required prior concepts |
| 5 | `conceptualExplanation` | Intuition before symbols |
| 6 | `definition` | Precise mathematical definition |
| 7 | `formulas` | Array of `{ latex, name, variables: { symbol, meaning }[] }` |
| 8 | `derivation` | Ordered derivation steps |
| 9 | `proof?` | `{ statement, assumptions, steps, alternativeProofs, visualNote }` — distinguishes logical proofs from visual illustrations |
| 10 | `visualization?` | ID from `VisualizationIdSchema` |
| 11 | `realWorldApplications` | Array of `{ field, description, source? }` |
| 12 | `industryApplications` | Array of `{ field, description, source? }` |
| 13–15 | `examples` | `{ beginner, intermediate, advanced }` worked examples (`{ problem, steps, answer }`) |
| 16 | `commonMistakes` | Pitfalls and misconceptions |
| 17–18 | `generatorIds` | Programmatic practice & timed exam generators |
| 19 | `summary` | Concise revision notes |

## 4. `TheoremReferenceSchema`
Compact structured reference for the Theorem Library: `id`, `name`, `area`, `classLevels`, `statement`, `conditions`, `formula` (KaTeX), `proofIdea`, `application`, and optional `lessonId`.
