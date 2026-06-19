# AI Workflow Documentation

This document describes how AI tools were used throughout the development of the Workout Logging API, including the prompting strategy, iterative corrections, and rejected suggestions.

## AI Tools Used

- **Claude Code (CLI)** — Primary development tool. Used for brainstorming, design spec writing, implementation planning, code generation, and code review via specialized "skills" (structured workflows).
- **Superpowers Plugin** — A plugin for Claude Code that provides structured development workflows:
  - `brainstorming` — Collaborative design sessions to turn the assignment into a formal spec
  - `writing-plans` — Generating step-by-step implementation plans with TDD
  - `subagent-driven-development` — Dispatching fresh AI agents per task with review gates
  - `code-review` — Multi-dimensional code review (correctness, security, performance)
- **context7 (MCP Server)** — Library documentation lookup for NestJS, Kysely, Prisma, and other dependencies. Used to verify API signatures and configuration patterns against current documentation rather than relying on training data.

## Development Process

### Phase 1: Brainstorming → Design Spec

The project started with the `brainstorming` skill. I provided the assignment PDF and described the tech stack preferences (NestJS + Kysely + Prisma for migrations + PostgreSQL). The AI asked clarifying questions one at a time — database choice, pagination strategy, weight unit handling, 1RM formula selection.

After several rounds of Q&A, the AI proposed 2-3 approaches for each major decision and presented a design with trade-offs. Once approved, it wrote a formal design spec (`docs/superpowers/specs/2026-06-19-workout-logging-api-design.md`).

### Phase 2: Implementation Plan

The `writing-plans` skill converted the design spec into a detailed implementation plan with 9 tasks, each containing exact file paths, code snippets, test cases, and commit messages. The plan followed TDD — write the failing test first, then implement.

### Phase 3: Subagent-Driven Development

Each task was executed by a fresh AI subagent (via `subagent-driven-development`). The workflow:

1. **Dispatch implementer** — A subagent receives only its task brief and necessary context (interfaces from prior tasks, project conventions). It implements, writes tests, and commits.
2. **Task review** — A separate reviewer subagent checks spec compliance and code quality against the diff.
3. **Fix loop** — If the reviewer finds issues, a fix subagent addresses them, and the reviewer re-checks.
4. **Progress tracking** — A ledger file (`.git/sdd/progress.md`) tracks completed tasks with commit ranges.

### Phase 4: Iterative Refinement

Between tasks, I reviewed the code and requested changes. This is where the most valuable human-AI collaboration happened — the AI could generate working code quickly, but code organization and consistency decisions needed human judgment.

## Examples of Wrong/Suboptimal AI Output and Corrections

### Example 1: Inline Interfaces in Service Files

**What the AI did:** The initial implementation of `WorkoutsService` and `PersonalRecordsService` defined TypeScript interfaces inline within the service files:

```typescript
// workouts.service.ts (BEFORE — AI-generated)
interface WorkoutSetRow {
  id: string;
  set_order: number;
  reps: number;
  weight: string;
  weight_unit: string;
  weight_kg: string;
}

@Injectable()
export class WorkoutsService { ... }
```

**Why it was wrong:** This violates separation of concerns. Interfaces should live in dedicated `interfaces/` directories per module so they can be imported by other modules and tested independently. It also makes the service files harder to scan.

**What I corrected:** I asked the AI to create a refactoring task (Task 6.5) to extract all inline interfaces into `src/<module>/interfaces/` directories with barrel exports:

```typescript
// workouts/interfaces/workout-set-row.interface.ts (AFTER — corrected)
export interface WorkoutSetRow {
  id: string;
  set_order: number;
  reps: number;
  weight: string;
  weight_unit: string;
  weight_kg: string;
}

// workouts/interfaces/index.ts
export type { WorkoutSetRow } from './workout-set-row.interface';
```

### Example 2: Constants and Enums Scattered Across Files

**What the AI did:** When implementing the Progress module (Task 7), the AI defined `ProgressPeriod` and `ProgressAggregation` enums inside the DTO file, and `PERIOD_MONTHS` mapping and `INSUFFICIENT_DATA_MESSAGE` constant inside the service file:

```typescript
// progress/dto/query-progress.dto.ts (BEFORE)
export enum ProgressPeriod {
  ONE_MONTH = '1M',
  THREE_MONTHS = '3M',
  SIX_MONTHS = '6M',
}

// progress/progress.service.ts (BEFORE)
const PERIOD_MONTHS: Record<ProgressPeriod, number> = { ... };
const INSUFFICIENT_DATA_MESSAGE = 'Insufficient data for trend analysis';
```

**Why it was wrong:** The project had an established convention of centralizing all enums and constants in `src/common/constants/index.ts`. The AI was following a "keep things close to where they're used" pattern, but this project values centralized, discoverable constants over co-location.

**What I corrected:** I pointed out each misplaced constant ("man, wtf, it should be in const file?") and the AI moved everything to the shared constants file. This required renaming a `ProgressPeriod` interface to `ProgressDateRange` to avoid a name collision with the enum.

### Example 3: Direct dayjs Imports

**What the AI did:** Multiple modules imported dayjs directly from the package:

```typescript
// personal-records.service.ts (BEFORE)
import dayjs from 'dayjs';
```

**Why it was wrong:** dayjs requires plugin registration (UTC, timezone) before use. If any file imports dayjs directly, it might get an instance without the plugins loaded, depending on module resolution order. A centralized `src/common/lib/dayjs.ts` file extends the plugins once and exports the configured instance.

**What I corrected:** I asked for a centralized dayjs setup file. The AI created `src/common/lib/dayjs.ts` and migrated all imports across the codebase.

## Example of Rejected AI Suggestion

### Security Review: IDOR Vulnerability Flag

**What the AI suggested:** During a code review, the AI flagged an IDOR (Insecure Direct Object Reference) vulnerability as "Critical" — any user can query another user's workout data by guessing their userId in the query parameters:

```
GET /api/v1/workouts?userId=<someone-elses-uuid>
```

The reviewer recommended adding authentication middleware with JWT validation and ensuring `userId` comes from the auth token rather than user input.

**Why I rejected it:** The assignment explicitly states there is no need for authentication or user management. Adding auth would exceed the scope and add unnecessary complexity for a take-home test. The IDOR concern is real in production but intentionally out of scope here. I acknowledged the finding and documented it in the "Scaling Considerations" section of the README instead.

## Evidence of Iterative Development

The git history shows 18 commits on the `feat/workout-logging-api` branch, demonstrating incremental development with review gates:

```
7e52d02 feat(insights): add strategy-pattern insights with 4 providers
e4e0288 refactor(progress): move enums and constants to centralized constants file
934320b feat(progress): add progress chart data with aggregation and trends
7b58df4 refactor: centralize dayjs setup with utc and timezone plugins
11eee54 refactor: extract interfaces to dedicated files and integrate dayjs
04e4faf refactor: introduce ApiResponse wrapper for consistent response format
abb8402 feat(prs): add personal records endpoint with Epley 1RM and period comparison
36436c9 refactor: extract WeightUnit enum and pagination constants
3a6db75 feat(workouts): add workout history with cursor pagination and filtering
f902b1c feat(workouts): add workout logging with batch inserts and validation
de9b6ad refactor: add AppException hierarchy with structured error responses
00521d2 feat(exercises): add exercises endpoint with search and muscle group filtering
5588d46 feat: add unit converter, cursor pagination, and paginated response
33c3a9e feat: add exercise seeder with 30 compound and isolation movements
b1a8ea9 feat(database): add Kysely setup with prisma-kysely type generation
8fd0b97 feat(schema): add exercises, workouts, and workout_sets with indexes
```

Key patterns visible in the history:

1. **Feature → Refactor cycles** — New features are followed by refactoring commits (`feat(workouts)` → `refactor: extract WeightUnit`). The AI would implement functionality, then I would review and request structural improvements.
2. **Incremental scope** — Each commit is a self-contained change. The `ApiResponse` wrapper was added as a dedicated refactor after several endpoints existed, rather than being over-engineered upfront.
3. **Test-driven** — Every feature commit includes integration tests. The test suite grew from 0 to 52 passing tests across the project.
4. **Conventional Commits** — All commits follow `type(scope): description` format for readable, parseable history.
