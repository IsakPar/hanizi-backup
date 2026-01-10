# 📋 HanziMaster Pre-Launch TODO List

> Last Updated: January 10, 2026 (Remote Announcements System Complete!)

---

## 📊 Summary

| Priority | Tasks | Effort Estimate |
|----------|-------|-----------------|
| 🔴 RED (Critical) | 6 | ~12h |
| 🟠 ORANGE (Important) | 6 | ~12h |
| 🟡 YELLOW (Nice to have) | 10+ | ~20h |
| **TOTAL** | **~22 tasks** | **~44h (~1 week)** |

---

## ✅ Already Completed (Verified in Codebase)

### Core Systems
| Feature | Status | Evidence |
|---------|--------|----------|
| Smart Layer (full metrics engine) | ✅ | `services/metrics/` |
| Confidence, Mastery, Gaps Detection | ✅ | `engine/mastery.ts`, `engine/insights.ts` |
| Monthly Wrapped & Insights | ✅ | `hooks/useProfileStats.ts` |
| Speech Practice + Tone Grading | ✅ | `services/tone-grading/`, `SpeechPracticeV2Block.tsx` |
| Content Compiler + Audio Preloading | ✅ | `services/content-compiler/` |
| Block Mapper (all 17 blocks, modularized) | ✅ | `services/content/block-mapper/` |
| Content Services (cache, downloader, resolver) | ✅ | `services/content/` |
| Queue Builder + Smart Distractors | ✅ | `services/queue-builder/` |
| Practice Session (Flashcard, Quiz, Typing) | ✅ | `components/vocabulary/practice/` |
| AI Tutor Generation Overlay | ✅ | `components/ai-tutor/GenerationOverlay.tsx` |
| AI Tutor Context (full metrics!) | ✅ | `context/AITutorContext.tsx` |
| AI Tutor Services (api, compiler, transformer) | ✅ | `services/ai-tutor/` |
| useAITutorTracking hook | ✅ | `hooks/useAITutorTracking.ts` |
| XP in Summary blocks | ✅ | `SummaryBlockContent.xpEarned` |
| Profile (wrap, share, insights, settings) | ✅ | `screens/ProfileScreen.tsx` |
| Learn Screen (units, lessons, progress) | ✅ | `screens/LearnScreen.tsx` |

### App Version & Remote Announcements
| Feature | Status | Evidence |
|---------|--------|----------|
| App Version Utility | ✅ | `utils/appVersion.ts` |
| Remote Announcements Service | ✅ | `services/announcements/` |
| Announcement Modal | ✅ | `components/announcements/AnnouncementModal.tsx` |
| Announcements Context | ✅ | `context/AnnouncementsContext.tsx` |
| Version Display in Profile | ✅ | `screens/ProfileScreen.tsx` |
| Version-Targeted Messaging | ✅ | `isVersionInRange()` filter |

### Authentication & Backend
| Feature | Status | Evidence |
|---------|--------|----------|
| Better Auth Backend API | ✅ | `hanzimaster-backend-v2/src/routes/mobile/` |
| Mobile Auth Schema (ma_* tables) | ✅ | `src/schema/mobile-auth.ts` |
| D1 Database Created | ✅ | `wrangler.jsonc` → `database_id: "fd22b9a6..."` |
| Migration File | ✅ | `drizzle-mobile-auth/0000_init_mobile_auth.sql` |
| Mobile Auth Routes (/api/mobile/auth/*) | ✅ | `src/routes/mobile/auth.ts` |
| Mobile User Routes (/api/mobile/user/*) | ✅ | `src/routes/mobile/user.ts` |
| Mobile Billing Routes (/api/mobile/billing/*) | ✅ | `src/routes/mobile/billing.ts` |
| Mobile Auth Service + Context | ✅ | `services/auth/`, `context/AuthContext.tsx` |
| Auth Screen (signup/login/skip) | ✅ | `screens/auth/AuthScreen.tsx` |
| Usage Tracking Service (backend) | ✅ | `routes/mobile/user.ts` → usage endpoints |
| Anonymous User Support | ✅ | `/api/mobile/auth/anonymous` |

### Paywall & Monetization
| Feature | Status | Evidence |
|---------|--------|----------|
| PaywallScreen UI | ✅ | `screens/PaywallScreen.tsx` (739 lines) |
| UsageLimitModal | ✅ | `components/paywall/UsageLimitModal.tsx` |
| UpgradePrompt | ✅ | `components/paywall/UpgradePrompt.tsx` |
| useUsageGate hook | ✅ | `hooks/useUsageGate.ts` |
| Usage Gate - AI Tutor | ✅ | Wired in `AITutorScreen.tsx` |
| Usage Gate - Stories | ✅ | Wired in `StoriesScreen.tsx` |
| Usage Badges on Screens | ✅ | SealBadge in both screens |
| RevenueCat SDK Installed | ✅ | `package.json` → `react-native-purchases` |
| RevenueCat Service | ✅ | `services/purchases/index.ts` |
| RevenueCat Config | ✅ | `services/purchases/config.ts` |
| Backend Webhook Ready | ✅ | `/api/mobile/billing/webhooks/revenuecat` |

### Stories System - COMPLETE! ✅
| Feature | Status | Evidence |
|---------|--------|----------|
| services/stories/types.ts | ✅ | Story bundle, catalog, storage types |
| services/stories/api.ts | ✅ | API client (showcase, download, validate, track) |
| services/stories/storage.ts | ✅ | SQLite + file cache, 30-day validation |
| services/stories/transformer.ts | ✅ | Bundle → LessonBlock[] |
| services/stories/index.ts | ✅ | Barrel exports |
| Backend: /validate endpoint | ✅ | `routes/stories-mobile.ts` |
| StoryPlayerScreen | ✅ | Download, validate, play with LessonRenderer |
| StoriesScreen wired to API | ✅ | Real showcase, downloads, player modal |
| useStoryRecommendations hook | ✅ | Personalized vocab-based recommendations |
| Python /recommend/personalized | ✅ | `vocab-validator/app/main.py` |
| Recommendations UI | ✅ | Tiered display in StoriesScreen |

### Onboarding (All 6 Flows Complete!)
| Feature | Status | Evidence |
|---------|--------|----------|
| Initial Onboarding (Welcome, Name, Account) | ✅ | `screens/onboarding/InitialOnboarding.tsx` |
| Vocabulary Screen Onboarding | ✅ | `screens/VocabularyScreen.tsx` |
| Learn Screen Onboarding | ✅ | `screens/LearnScreen.tsx` |
| AI Tutor Onboarding (with demo!) | ✅ | `screens/AITutorScreen.tsx` |
| Stories Screen Onboarding | ✅ | `screens/StoriesScreen.tsx` |
| Profile Onboarding (with mock data!) | ✅ | `screens/ProfileScreen.tsx` |
| OnboardingContext | ✅ | `context/OnboardingContext.tsx` |
| SpotlightOverlay | ✅ | `components/onboarding/SpotlightOverlay.tsx` |
| OnboardingTooltip | ✅ | `components/onboarding/OnboardingTooltip.tsx` |
| ScreenOnboarding Orchestrator | ✅ | `components/onboarding/ScreenOnboarding.tsx` |

### Skip Ahead (Placement Testing) - MOSTLY COMPLETE!
| Feature | Status | Evidence |
|---------|--------|----------|
| ExperienceScreen ("Studied before?") | ✅ | `screens/onboarding/ExperienceScreen.tsx` |
| LevelSelectorScreen (HSK 1-6 picker) | ✅ | `screens/onboarding/LevelSelectorScreen.tsx` |
| PlacementTestScreen (quiz UI) | ✅ | `screens/onboarding/PlacementTestScreen.tsx` |
| PlacementResultsScreen (pass/fail) | ✅ | `screens/onboarding/PlacementResultsScreen.tsx` |
| OnboardingContext: startLevel, bootstrappedLevels | ✅ | `context/OnboardingContext.tsx` |
| setStartLevel() function | ✅ | `context/OnboardingContext.tsx` |

### Listening Block - PARTIALLY COMPLETE
| Feature | Status | Evidence |
|---------|--------|----------|
| ListeningBlockContent type | ✅ | `types/lesson.ts` (all modes defined) |
| ListeningBlock component (player_only, MCQ) | ✅ | `components/lesson/blocks/ListeningBlock.tsx` (380 lines) |
| select_meaning mode | ✅ | Implemented |
| select_hanzi mode | ✅ | Implemented |
| player_only mode | ✅ | Implemented |

---

## 🔐 Architecture: Better Auth (MIT License)

> **Choice:** Better Auth - truly open-source, no vendor lock-in
> **Infrastructure:** Cloudflare Workers + D1 (Edge performance, no PostgreSQL)

### Freemium Model

| Feature | Free | Master |
|---------|------|--------|
| All HSK Vocabulary | ✅ Unlimited | ✅ Unlimited |
| All HSK Lessons | ✅ Unlimited | ✅ Unlimited |
| AI Tutor Lessons | 5/month | Unlimited* |
| Stories | 5/month | Unlimited* |
| Cloud Sync | ✅ (with account) | ✅ |
| **Monthly Total** | **10** | **4000** |

> *Fair use policy: 2000/month PER SERVICE (abuse protection only).

---

## 🔴 RED - Critical (Must Have for Launch)

### Authentication (Remaining)

| ID | Task | Notes | Est. | Status |
|----|------|-------|------|--------|
| auth-1 | Set `MOBILE_AUTH_SECRET` secret | `wrangler secret put MOBILE_AUTH_SECRET` | 5min | ❌ |
| auth-2 | Configure Apple Sign-In | Apple Dev Portal + backend secrets | 3h | ❌ |
| auth-3 | Configure Google Sign-In | Google Console + backend secrets | 2h | ❌ |

### Skip Ahead (Remaining)

| ID | Task | Notes | Est. | Status |
|----|------|-------|------|--------|
| skip-1 | Backend: `/api/placement` endpoints | Serve tests from R2, record results | 3h | ❌ |
| skip-2 | Create HSK 1-6 placement tests (content) | JSON files or portal editor | 4h | ❌ |
| skip-3 | `bootstrapMetrics()` function | Set assumed mastery for lower HSK | 2h | ❌ |

### Listening Block (Remaining)

| ID | Task | Notes | Est. | Status |
|----|------|-------|------|--------|
| listen-1 | Drag & drop listening variant | Hear → Arrange words | 4h | ❌ |

### Paywall (Blocked)

| ID | Task | Notes | Est. | Status |
|----|------|-------|------|--------|
| paywall-1 | RevenueCat Dashboard Setup | ⏸️ Waiting for Small Business Program | - | ⏸️ BLOCKED |
| paywall-2 | App Store Connect Products | ⏸️ Waiting for Small Business Program | - | ⏸️ BLOCKED |

---

## 🟠 ORANGE - Important (Should Have)

### Core Learning Loop - ✅ COMPLETE!

| ID | Task | Notes | Est. | Status |
|----|------|-------|------|--------|
| tutor-1 | AI Tutor: Wire to real API | ✅ `api.ts`, `compiler.ts` | - | ✅ |
| tutor-2 | AI Tutor: Play Lesson | ✅ Modal with LessonRenderer in App.tsx | - | ✅ |
| lesson-1 | useLessonTracking hook | ✅ `useAITutorTracking.ts` | - | ✅ |
| lesson-2 | XP: Global counter | ✅ `useXP.ts` hook + ProfileScreen display | - | ✅ |

### Settings & Help

| ID | Task | Notes | Est. | Status |
|----|------|-------|------|--------|
| help-1 | Add "Help & Tutorial" section in Profile | Menu item | 1h | ❌ |
| help-2 | Redo Onboarding screen | List of screens, tap to replay | 3h | ❌ |
| help-3 | OnboardingContext reset per screen | Allow re-triggering | 1h | ❌ |
| settings-1 | Delete account (GDPR) | **Required by law** | 2h | ❌ |

### Stories System - ✅ COMPLETED!

| ID | Task | Notes | Est. | Status |
|----|------|-------|------|--------|
| story-1 | Port services/stories/ | 5 files | 1.5h | ✅ |
| story-2 | StoryPlayerScreen | Full story playback | 1h | ✅ |
| story-3 | Backend /validate endpoint | 30-day fair use | 15min | ✅ |
| story-4 | useStoryRecommendations | Personalized recs | 30min | ✅ |
| story-5 | Wire StoriesScreen | Real API + recs UI | 30min | ✅ |

### Notifications

| ID | Task | Notes | Est. | Status |
|----|------|-------|------|--------|
| notif-1 | Push notification setup | FCM/APNs | 4h | ❌ |
| notif-2 | Streak reminders | Daily at user's time | 2h | ❌ |
| notif-3 | Usage reset notification | "Your AI Tutor is ready!" | 1h | ❌ |

---

## 🟡 YELLOW - Nice to Have (Post-Launch OK)

### Handwriting Practice

| ID | Task | Notes |
|----|------|-------|
| hand-1 | Port services/handwriting/ | 5 files from legacy |
| hand-2 | Port components/handwriting/ | 7 components |
| hand-3 | WritingPracticeScreen | Main screen |

### Profile Analytics Charts

| ID | Task | Notes |
|----|------|-------|
| profile-1 | RetentionChart | Memory retention viz |
| profile-2 | SkillRadar | Spider chart |
| profile-3 | VocabFunnel | Learning funnel |

### Listening Block (Extended)

| ID | Task | Notes |
|----|------|-------|
| listen-2 | Fill gap listening variant | Hear → Fill blank |
| listen-3 | Comprehension listening variant | Hear → Answer questions |

### Other

| ID | Task |
|----|------|
| crash-1 | Sentry/Crashlytics integration |
| legal-1 | Privacy Policy page |
| legal-2 | Terms of Service page |
| store-1 | App Store screenshots |

### Terms of Service - Key Clauses

| ID | Clause | Description |
|----|--------|-------------|
| tos-1 | **Fair Use Policy** | Master tier: 2000 AI Tutor + 2000 Stories per month |
| tos-2 | **Content Ownership** | All content belongs to HanziMaster |
| tos-3 | **User Data** | Progress data may be used to improve service |
| tos-4 | **Rate Limits** | We reserve the right to limit usage to prevent abuse |

---

## 🔧 Environment Secrets (Cloudflare Workers)

Run these commands to set up secrets:

```bash
# Mobile Auth
wrangler secret put MOBILE_AUTH_SECRET

# Apple Sign-In (when ready)
wrangler secret put APPLE_CLIENT_ID
wrangler secret put APPLE_KEY_ID
wrangler secret put APPLE_TEAM_ID
wrangler secret put APPLE_PRIVATE_KEY

# Google Sign-In (when ready)
wrangler secret put GOOGLE_CLIENT_ID
wrangler secret put GOOGLE_CLIENT_SECRET

# RevenueCat (when Small Business Program approved)
wrangler secret put REVENUECAT_PUBLIC_API_KEY
wrangler secret put REVENUECAT_SECRET_API_KEY
wrangler secret put REVENUECAT_WEBHOOK_SECRET
```

---

## ✅ Pre-Launch Checklist

### Auth
- [x] Better Auth API deployed (Cloudflare Workers) ✅
- [x] D1 Database created ✅
- [x] Migration file ready ✅
- [ ] MOBILE_AUTH_SECRET set
- [ ] Apple Sign-In configured
- [ ] Google Sign-In configured
- [ ] Session persistence tested

### Usage & Monetization
- [x] Usage gate wired to AI Tutor ✅
- [x] Usage gate wired to Stories ✅
- [x] Usage badges displayed ✅
- [x] PaywallScreen built ✅
- [x] RevenueCat SDK installed ✅
- [x] Backend webhook ready ✅
- [ ] RevenueCat Dashboard configured (blocked)
- [ ] Premium upgrade flow tested
- [ ] Restore purchases works

### Skip Ahead
- [x] ExperienceScreen ✅
- [x] LevelSelectorScreen ✅
- [x] PlacementTestScreen ✅
- [x] PlacementResultsScreen ✅
- [x] OnboardingContext updated ✅
- [ ] Backend placement endpoints
- [ ] HSK placement test content
- [ ] bootstrapMetrics() function

### Listening Block
- [x] Type definitions ✅
- [x] player_only mode ✅
- [x] MCQ modes (select_meaning, select_hanzi) ✅
- [ ] Drag & drop variant

### Onboarding
- [x] All 6 flows complete ✅
- [ ] Redo onboarding feature

### Legal
- [ ] Privacy Policy
- [ ] Terms of Service
- [ ] GDPR delete account

### Store
- [ ] Screenshots
- [ ] Preview video
- [ ] App description

---

---

## 🎉 Today's Progress (Jan 9, Evening)

### Stories System - Phase 1, 2, 3 Complete!
- ✅ `services/stories/` (types, api, storage, transformer, index) - **~860 LOC**
- ✅ `StoryPlayerScreen.tsx` - **220 LOC**
- ✅ Backend `/validate` endpoint for 30-day fair use
- ✅ `useStoryRecommendations` hook - **160 LOC**
- ✅ Python `/recommend/personalized` endpoint - **100 LOC**
- ✅ StoriesScreen wired with real API + recommendations UI - **+150 LOC**

### AI Tutor Lesson Playback - Complete!
- ✅ Wired `App.tsx` to open AI lessons in modal
- ✅ Uses existing `LessonRenderer` for playback
- ✅ Tracking via `useAITutorTracking` hook
- ✅ Completion updates `AITutorContext` metrics

### Global XP Counter - Complete!
- ✅ `useXP.ts` hook with AsyncStorage persistence
- ✅ Auto-adds XP from `LessonRenderer` on completion
- ✅ XP displayed in ProfileScreen hero stats

**Total: ~1,700 lines of production code in ~4 hours!**

---

*Generated for HanziMaster mobile app - Updated January 9, 2026 (Evening)*
