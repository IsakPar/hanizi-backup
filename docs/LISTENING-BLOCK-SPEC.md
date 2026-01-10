# 🎧 Listening Comprehension Block

> Critical missing block for language learning

---

## The Gap

We have blocks for:
- ✅ Reading (vocabulary, patterns, reading blocks)
- ✅ Writing (typing, fill blank, scramble)
- ✅ Speaking (speech practice)
- ❌ **Listening** - MISSING!

**Listening comprehension is essential.** Users need to:
1. Hear natural Chinese
2. Understand what was said
3. Prove comprehension through interaction

---

## Block Type: `listening_comprehension`

### Variant A: Drag & Drop Transcription

**User hears a sentence → Drags words to form what they heard**

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                         🔊 [Play Audio]                        │
│                                                                 │
│           "What did you hear? Arrange the words."              │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                                                         │   │
│  │    [  你  ]  [  好  ]  [  吗  ]  [     ]  [     ]      │   │
│  │                                                         │   │
│  └─────────────────────────────────────────────────────────┘   │
│                         Drop zone                               │
│                                                                 │
│  Available words:                                               │
│                                                                 │
│    ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐  ┌─────┐               │
│    │ 好  │  │ 吗  │  │ 你  │  │ 是  │  │ 我  │               │
│    └─────┘  └─────┘  └─────┘  └─────┘  └─────┘               │
│                                                                 │
│                        [Check Answer]                           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Variant B: Multiple Choice

**User hears a sentence → Selects what they heard from options**

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                         🔊 [Play Audio]                        │
│                                                                 │
│              "What did you hear?"                              │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  A.  你好吗？                                           │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  B.  你是谁？                                           │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  C.  你好！                                             │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  D.  你去哪？                                           │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Variant C: Fill the Gap

**User hears a sentence with a gap → Types or selects the missing word**

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                         🔊 [Play Audio]                        │
│                                                                 │
│         "Fill in what you heard in the blank."                 │
│                                                                 │
│              我  _____  去北京。                                │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  A.  想                                                 │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  B.  要                                                 │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  C.  会                                                 │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  D.  能                                                 │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Variant D: Comprehension Question

**User hears a dialogue/passage → Answers questions about content**

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                         🔊 [Play Audio]                        │
│                                                                 │
│  A: 你明天有空吗？                                              │
│  B: 有，你想做什么？                                            │
│  A: 我想去看电影。                                              │
│                                                                 │
│         "What does A want to do tomorrow?"                     │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  A.  Go shopping                                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  B.  Watch a movie                          ✓          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  C.  Eat dinner                                         │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  D.  Study Chinese                                      │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## TypeScript Type Definition

```typescript
// Add to src/types/lesson.ts

export interface ListeningComprehensionBlock extends BaseBlock {
  type: 'listening_comprehension';
  
  // Audio
  audioUrl: string;
  
  // The actual transcript (for answer checking)
  transcript: string;
  transcriptPinyin?: string;
  transcriptEnglish: string;
  
  // Variant determines UI
  variant: 'drag_drop' | 'mcq' | 'fill_gap' | 'comprehension';
  
  // For drag_drop variant
  segments?: string[];                    // Correct order words
  distractorSegments?: string[];          // Extra wrong words
  
  // For mcq variant
  options?: {
    text: string;
    pinyin?: string;
    isCorrect: boolean;
  }[];
  
  // For fill_gap variant
  sentenceWithGap?: string;               // "我 _____ 去北京"
  gapOptions?: string[];
  correctGapAnswer?: string;
  
  // For comprehension variant
  question?: string;
  questionOptions?: {
    text: string;
    isCorrect: boolean;
  }[];
  
  // Playback settings
  maxPlays?: number;                      // Limit replays (default: unlimited)
  playbackSpeed?: number;                 // 0.75, 1.0, 1.25
  showTranscriptAfter?: boolean;          // Show text after answering
}
```

---

## Component Structure

```
src/components/lesson/blocks/
├── ListeningComprehensionBlock.tsx     # Main container
├── listening/
│   ├── DragDropListening.tsx           # Variant A
│   ├── MCQListening.tsx                # Variant B
│   ├── FillGapListening.tsx            # Variant C
│   └── ComprehensionListening.tsx      # Variant D
│   └── AudioPlayer.tsx                 # Shared audio component
```

---

## Audio Player Component

```typescript
interface AudioPlayerProps {
  audioUrl: string;
  maxPlays?: number;
  playbackSpeed?: number;
  onPlayStart?: () => void;
  onPlayEnd?: () => void;
}

// Features:
// - Large play button
// - Waveform visualization (optional)
// - Play count indicator (if limited)
// - Speed control
// - Replay button
```

```
┌─────────────────────────────────────────┐
│                                         │
│              ╭─────────╮                │
│              │         │                │
│              │   ▶️    │                │
│              │         │                │
│              ╰─────────╯                │
│                                         │
│        Plays remaining: 2/3            │
│                                         │
│     🐢 0.75x    ▶️ 1x    🐇 1.25x       │
│                                         │
└─────────────────────────────────────────┘
```

---

## Implementation Priority

| Variant | Priority | Difficulty | Notes |
|---------|----------|------------|-------|
| **MCQ** | P1 | Low | Simplest, reuse quiz logic |
| **Drag & Drop** | P1 | Medium | Similar to scramble block |
| **Fill Gap** | P2 | Low | Similar to fill_blank |
| **Comprehension** | P2 | Medium | Needs dialogue audio |

### MVP: Start with MCQ + Drag & Drop

---

## Block Mapper Addition

```typescript
// In src/services/content/block-mapper/exercises.ts

case 'listening_comprehension':
  return {
    id: generateBlockId(),
    type: 'listening_comprehension',
    audioUrl: buildAudioUrl(r2Block.audioKey),
    transcript: r2Block.transcript,
    transcriptPinyin: r2Block.transcriptPinyin,
    transcriptEnglish: r2Block.transcriptEnglish,
    variant: r2Block.variant || 'mcq',
    // ... map other fields based on variant
  };
```

---

## Audio Collector Addition

```typescript
// In src/services/content-compiler/audio-collector.ts

case 'listening_comprehension':
  if (block.audioUrl) urls.push(block.audioUrl);
  break;
```

---

## Implementation Tasks

| ID | Task | Priority | Est. |
|----|------|----------|------|
| listen-1 | Add `ListeningComprehensionBlock` type | P1 | 1h |
| listen-2 | Create `AudioPlayer` component | P1 | 3h |
| listen-3 | Create `MCQListening` variant | P1 | 2h |
| listen-4 | Create `DragDropListening` variant | P1 | 4h |
| listen-5 | Create main `ListeningComprehensionBlock` | P1 | 2h |
| listen-6 | Update block-mapper | P1 | 1h |
| listen-7 | Update audio-collector | P1 | 30m |
| listen-8 | Create `FillGapListening` variant | P2 | 2h |
| listen-9 | Create `ComprehensionListening` variant | P2 | 3h |

**Total MVP (P1): ~13 hours**
**Total Full: ~18 hours**

---

## Test Content Needed

For each HSK level, create:
- 10+ MCQ listening questions
- 10+ Drag & drop listening questions
- 5+ Comprehension dialogues

**Audio requirements:**
- Clear native speaker
- Appropriate speed for level
- Multiple speakers for dialogues

---

*Last updated: January 2026*
