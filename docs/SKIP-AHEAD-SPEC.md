# 🎯 Skip Ahead - Placement Testing System

> For experienced learners migrating from other apps

---

## The Problem

An HSK 3 learner migrating from Duolingo will **churn within seconds** if forced to redo 450+ words they already know. This is our #1 retention risk for experienced learners.

---

## Solution: Cascading Placement Tests

### User Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│  Onboarding: "Have you studied Chinese before?"                │
│                                                                 │
│  ┌─────────────────────┐   ┌─────────────────────┐             │
│  │  🌱 I'm new         │   │  📚 I've studied    │             │
│  │  Start HSK 1        │   │  Take placement     │             │
│  └─────────────────────┘   └─────────────────────┘             │
│                                     │                           │
│                                     ▼                           │
│                       "What level do you think you are?"        │
│                                                                 │
│           HSK 1 │ HSK 2 │ HSK 3 │ HSK 4 │ HSK 5 │ HSK 6        │
│                                     │                           │
│                        User selects HSK 3                       │
│                                     │                           │
│                                     ▼                           │
│                          HSK 3 PLACEMENT TEST                   │
│                            (20-30 minutes)                      │
│                                     │                           │
│                    ┌────────────────┴────────────────┐         │
│                    │                                 │         │
│               PASS (≥80%)                      FAIL (<80%)     │
│                    │                                 │         │
│                    ▼                                 ▼         │
│           ┌───────────────────┐         "Try HSK 2 instead?"   │
│           │ Start HSK 3       │                     │          │
│           │ HSK 1-2 assumed   │                     ▼          │
│           └───────────────────┘          HSK 2 PLACEMENT TEST  │
│                                                     │          │
│                                      ┌──────────────┴──────┐   │
│                                      │                     │   │
│                                 PASS (≥80%)          FAIL      │
│                                      │                     │   │
│                                      ▼                     ▼   │
│                               Start HSK 3*          Start HSK 2│
│                               HSK 1 assumed         Fresh start│
│                                                                │
│  * They PROVED HSK 2 knowledge, so they start the NEXT level  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Key Insight

**If you PASS level N, you START level N+1** (or N if that's what you selected)

| User selects | Test taken | Result | Starts at | Assumed known |
|--------------|------------|--------|-----------|---------------|
| HSK 3 | HSK 3 | PASS | HSK 3 | HSK 1-2 (100%) |
| HSK 3 | HSK 3 | FAIL | - | - |
| HSK 3 → HSK 2 | HSK 2 | PASS | **HSK 3** | HSK 1 (100%) |
| HSK 3 → HSK 2 | HSK 2 | FAIL | HSK 2 | Nothing |

---

## Smart Layer Bootstrap

### Assumption Model

When a user passes HSK N placement:

```
Level N-2 and below:  100% assumed mastered (metric: 85)
Level N-1:            100% assumed mastered (metric: 85)  
Level N:              Clean slate (metric: 0, normal learning)
```

**Example: User passes HSK 3 test**
```
HSK 1:  ████████████████████  100% (metric: 85 for all words)
HSK 2:  ████████████████████  100% (metric: 85 for all words)
HSK 3:  ░░░░░░░░░░░░░░░░░░░░    0% (fresh start, normal weights)
```

### Metrics Schema Addition

```typescript
interface MetricData {
  metric: number;
  practiceCount: number;
  lastPractice: number;
  
  // Bootstrap tracking
  bootstrapped?: boolean;        // Was this word assumed from placement?
  bootstrappedAt?: number;       // Timestamp
  verifiedAt?: number;           // When we confirmed they know it (optional)
}
```

### Weight Normalization

Once a user is bootstrapped and starts their actual level:

- **Bootstrapped levels:** Keep at 85, verify passively over time
- **Current learning level:** Normal weights, normal learning curve

No special weight adjustments needed - they're in "teaching mode" at their actual level.

---

## Test Structure

### Duration
- **20-30 minutes** per level
- Mix of vocab, grammar, and listening

### Block Types Used

| Block Type | Count | Points | Purpose |
|------------|-------|--------|---------|
| `quiz` (vocab MCQ) | 10 | 10 | Core vocabulary |
| `fill_blank` | 5 | 10 | Grammar patterns |
| `translation` | 3 | 10 | Comprehension |
| `listening_comprehension` | 4 | 15 | Listening skills |
| `scramble` | 3 | 10 | Sentence structure |

**Total: 25 questions, ~25 minutes**

### Passing Score
- **≥80%** = Pass
- **<80%** = Fail, offer lower level

### Adaptive Extension (Optional)
If user scores 70-79%:
- "You're close! 5 more questions to confirm"
- Combined score ≥80% = Pass

---

## Backend API

### Endpoints

```
GET  /api/placement/:level     → Get placement test for HSK level
POST /api/placement/submit     → Submit test results
POST /api/placement/bootstrap  → Bootstrap metrics after passing
```

### Data Model

```typescript
interface PlacementTest {
  id: string;
  level: number;                    // HSK 1-6
  version: number;                  // For A/B testing variants
  estimatedMinutes: number;         // 20-30
  passingScore: number;             // 80
  blocks: PlacementBlock[];
}

interface PlacementBlock {
  id: string;
  type: 'quiz' | 'fill_blank' | 'translation' | 'listening_comprehension' | 'scramble';
  points: number;
  data: LessonBlock;               // Reuse existing block types!
}

interface PlacementResult {
  testId: string;
  level: number;
  score: number;
  passed: boolean;
  answers: {
    blockId: string;
    correct: boolean;
    responseMs: number;
  }[];
  completedAt: number;
}
```

---

## Implementation Tasks

| ID | Task | Priority | Est. |
|----|------|----------|------|
| skip-1 | Add `bootstrapped` field to metrics schema | P1 | 1h |
| skip-2 | Create "Studied before?" onboarding screen | P1 | 2h |
| skip-3 | Create level selection screen | P1 | 2h |
| skip-4 | Create PlacementTestScreen (reuse quiz components) | P1 | 4h |
| skip-5 | Create PlacementResultsScreen | P1 | 2h |
| skip-6 | Backend: `/api/placement` endpoints | P1 | 3h |
| skip-7 | Backend: Create HSK 1-6 placement tests | P1 | 4h |
| skip-8 | `bootstrapMetrics()` function | P1 | 2h |
| skip-9 | Passive verification in review queue | P2 | 2h |

**Total: ~22 hours (~3 days)**

---

## Future Enhancements

1. **Retakes** - Allow retake after 7 days of study
2. **Partial credit** - 60-79% gets "HSK 2.5" start position
3. **Analytics** - Track placement accuracy vs actual performance
4. **Test variants** - A/B test different question sets

---

*Last updated: January 2026*
