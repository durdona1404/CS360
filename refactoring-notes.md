# Refactoring Notes

## Baseline Static Analysis & Code Smells

Running `npm run lint` on the starter repository produced **9 warnings** (0 errors), while `npm test` passed all 4 initial tests.

| Smell | Location (Baseline) | Evidence / Detail |
| --- | --- | --- |
| Duplicated date-difference logic (RF-01) | [src/format.js](src/format.js) lines 1–10; [src/week.js](src/week.js) lines 6–13 | Both `hoursSince` and `isOverdueFor` independently construct `Date` instances, check `Number.isNaN`, and divide by `3600000`. |
| Long, high-complexity function (RF-02) | [src/report.js](src/report.js) lines 28–118 (`buildMaintenanceReport`) | ESLint warnings at `28:8`: `max-lines-per-function` (81, max 40), `max-statements` (44, max 18), and `complexity` (17, max 6). |
| Hard-coded policy & magic numbers (RF-03) | [src/report.js](src/report.js) lines 4–26, 68, 70, 79; [src/week.js](src/week.js) line 13 | Thresholds (`72`, `24`), priority weight (`3`), status ranks, and status labels are mixed directly into calculation logic (`no-magic-numbers` warnings). |
| Unclear names & inline branching (RF-04) | [src/report.js](src/report.js) lines 12 (`st`), 33 (`d`), 34 (`n`), 65 (`x`), 66–74 | Non-descriptive single-letter identifiers and nested `if / else if` chains obscure domain rules. |

---

## Refactors & Benefits

### 1. RF-01 — Deduplicate Hour Calculation (`src/format.js`, `src/week.js`)
- **Refactor:** Named `MILLISECONDS_IN_HOUR = 3_600_000` in `src/format.js` and updated `isOverdueFor` in `src/week.js` to call `hoursSince(createdAt, nowText)` directly.
- **Benefit:** Eliminates duplicated date parsing/NaN validation and ensures any future change to hour calculation happens in one place.

### 2. RF-02 — Pipeline Decomposition (`src/report.js`)
- **Refactor:** Broke `buildMaintenanceReport` into small single-purpose stages:
  - `toReportRecord` & `classifyPriority` (validation, age, and priority classification)
  - `summarizeStatuses` (`.reduce` over requests for status and overdue counts)
  - `byPriorityThenAgeThenStatus` (comparator used with `.toSorted(...)`)
  - `formatSummaryHeader`, `formatRequestRow`, & `formatMaintenanceReport` (output formatting)
- **Benefit:** Each function has shallow nesting, low cyclomatic complexity (`<= 6`), and a single responsibility.

### 3. RF-03 — Centralize Policy Constants (`src/policy.js`, `src/report.js`, `src/week.js`)
- **Refactor:** Created `src/policy.js` exporting `PRIORITY_AGE_THRESHOLDS`, `OVERDUE_THRESHOLD_HOURS`, `PRIORITY_LEVELS`, `PRIORITY_WEIGHTS`, `STATUS_ORDER`, and `STATUS_DISPLAY_NAMES`, and imported them in `src/report.js` and `src/week.js`.
- **Benefit:** Decouples SLA thresholds and display labels from report generation and resolves all `no-magic-numbers` warnings.

### 4. RF-04 — Domain Naming & Priority Predicates (`src/report.js`)
- **Refactor:** Replaced `d`, `n`, `x`, and `st` with `records` / `sortedRecords`, `summary.total`, `priority`, and `status`. Extracted `meetsHighPriorityRule` and `meetsMediumPriorityRule` predicates and replaced the `statusLabel` `if` chain with `resolveStatusText` using `STATUS_DISPLAY_NAMES`.
- **Benefit:** Makes priority rules self-documenting and easier to extend without adding nested branches.

---

## Final Verification

- `npm run lint`: **0 errors, 0 warnings** (`evidence/after-lint.txt` vs `evidence/baseline-lint.txt`)
- `npm test`: **4/4 tests pass** (`evidence/after-test.txt` vs `evidence/baseline-test.txt`)
- `npm start`: Output is identical to baseline (`evidence/after-cli.txt` vs `evidence/baseline-cli.txt`)
