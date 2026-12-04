# LikhaLab — System Architecture & Design Specification

## 1. Platform Overview

**LikhaLab** (*Likha* = "Create" + *Lab*) is a local-first, privacy-preserving, webcam-enabled interactive learning platform designed for elementary students (Grades 1–6) and classroom educators.

All real-time computer vision, gesture recognition, handwriting/sketch inference, 3D rendering, physics simulation, and speech narration execute **locally inside the user's browser** using WebRTC, WebAssembly (MediaPipe Tasks Vision), WebGL (Three.js / TensorFlow.js), and the Web Speech / Web Audio APIs. Student webcam frames are never recorded or uploaded by default.

---

## 2. Modular Subsystem Architecture (12 Decoupled Layers)

| Subsystem | Location | Responsibility |
|---|---|---|
| **1. Computer Vision Engine** | `src/engines/cv/` | Manages WebRTC camera permissions, adaptive video resolution, mirrored selfie canvas alignment, lazy-loading local MediaPipe Hand/Pose/Face Landmarkers, and FPS-adaptive inference budgeting. |
| **2. Gesture Recognition Engine** | `src/engines/gesture/GestureRecognizer.ts` | Computes scale-invariant hand geometry (palm-normalized pinch distance, curl ratios, radial thumb abduction, horizontal wrist velocity, two-hand framing rectangles) and One-Euro smoothed cursor tracking. |
| **3. Gesture State Manager** | `src/engines/gesture/GestureStateManager.ts` | Implements finite-state transitions (`IDLE`, `POINTING`, `PINCHING`, `TWO_HAND_MANIPULATING`, `FRAMING`, `CONFIRMED`, `PAUSED`), debounce windows, exit hysteresis, and per-gesture cooldown timers. |
| **4. Interactive Rendering Engine** | `src/engines/rendering/` | Drives live AR anatomical SVG/Canvas alignment, Natural Earth GeoJSON point-in-polygon globe mapping & textures, and real-time 2D physics/optics/thermodynamic simulations. |
| **5. Learning Module Engine** | `src/app/learn/*`, `src/components/modules/*` | Pluggable self-contained workspaces (`anatomy`, `math`, `geography`, `animals`, `physics`, `arts`, `puzzles`) subscribing to unified `GestureSnapshot` + Mouse/Touch/Keyboard input events. |
| **6. Educational Content Management** | `src/content/` | Zod-validated curriculum schemas aligned with Philippine DepEd Most Essential Learning Competencies (MELCs) for Grades 1–6 plus bilingual English/Filipino narration strings. |
| **7. AI Recognition Services** | `src/engines/ai/` | Browser-side TensorFlow.js CNN classifiers (`MathOCRService` for digits/operators + geometric shape analysis; `AnimalSketchService` trained on Quick, Draw! doodle bitmaps with low-confidence confirmation) plus grounded `LearningAssistant`. |
| **8. Audio and Narration Engine** | `src/engines/audio/` | Web Speech API narration (`en-US` / `fil-PH` voice selection with live closed-caption emission) and procedural Web Audio API sound synthesis for educational feedback and animal calls. |
| **9. Gamification Engine** | `src/engines/gamification/` | XP progression curves, subject mastery levels, unlockable themes/badges, daily learning quests, adaptive quiz difficulty, and downloadable SVG/printable completion certificates. |
| **10. Student Progress Analytics** | `src/db/repository.ts`, `src/app/api/analytics/` | Tracks mastery across DepEd competencies, identifies low-mastery topics requiring reteaching, and generates JSON/CSV progress reports. |
| **11. Teacher Dashboard** | `src/app/teacher/` | Grade/subject filtering, full-screen Classroom Presentation Mode, teaching guides, competency analytics, custom lesson/quiz authoring, and Guest Demo mode. |
| **12. Authentication & Database Services** | `src/db/`, `src/app/api/auth/` | Zero-config `node:sqlite` ACID relational database (with 1:1 `postgres-schema.sql` parity for Supabase/PostgreSQL deployment) and role-aware Student/Teacher/Guest session handling. |

---

## 3. Project Folder Structure

```text
public/
├── mediapipe/wasm/          # Local MediaPipe Tasks Vision WASM runtime
└── models/
    ├── mediapipe/           # Local hand_landmarker.task, pose_landmarker_lite.task, face_landmarker.task
    ├── math-ocr/            # Trained TensorFlow.js CNN for 0-9, +, -, ×, ÷, =
    └── animal-sketch/       # Trained TensorFlow.js CNN for 8 animal doodle classes

src/
├── app/                     # Next.js App Router pages & REST API routes
├── components/
│   ├── layout/              # Global shell, navbar, accessibility modal, live captions
│   ├── vision/              # Shared VisionStage (camera, AR canvas, gesture HUD, calibration)
│   ├── companion/           # Tala the Tarsier AI learning companion
│   ├── gamification/        # XP toasts, quizzes, badges, certificates
│   └── modules/             # Subject workspaces (Anatomy, Math, Earth, Animals, Physics, Arts, Puzzles)
├── content/                 # Zod schemas, DepEd MELCs registry, bilingual lesson/quiz datasets
├── db/                      # node:sqlite database engine, repository layer, Postgres/Supabase DDL
└── engines/                 # Pure TypeScript CV, Gesture, AI, Audio, Gamification, Rendering engines
```

---

## 4. Universal Gesture Recognition & State Machine

### 4.1 Scale-Invariant Metrics & Smoothing
- Every hand landmark (`21` points) is smoothed using an adaptive **One-Euro Filter** (`minCutoff = 1.4`, `beta = 0.035`, `dCutoff = 1.0`) to eliminate webcam jitter when hovering while preserving instant response during fast air writing or swipes.
- Distances are normalized against the hand's **palm scale** (`dist(wrist[0], middle_mcp[9])`) so pinch and curl detection remain invariant regardless of how close or far the student sits from the camera.

### 4.2 Supported Gestures & Interaction Rules

| Gesture ID | Detection Condition | Debounce / Hysteresis | Cooldown | Primary Action |
|---|---|---|---|---|
| `INDEX_POINT` | Index extended (`tip`–`wrist` > `1.15 × pip`–`wrist`), middle/ring/pinky curled | `60 ms` | `0 ms` (continuous) | Hover cursor / select target |
| `PINCH` | Normalized `dist(thumbTip[4], indexTip[8]) / palmScale < 0.36` | `50 ms` enter, release `> 0.48` | `0 ms` | Grab, activate, start air-drawing |
| `RELEASE_PINCH` | Transition out of `PINCH` (`> 0.48`) | `50 ms` | `0 ms` | Drop object / finalize stroke |
| `TWO_HAND_PINCH` | Both hands simultaneously in `PINCH` | `80 ms` | `0 ms` | Summon / lock two-hand object |
| `HANDS_APART` | Continuous `ΔinterHandDist > +0.015` during `TWO_HAND_PINCH` | Continuous | `0 ms` | Enlarge / zoom in |
| `HANDS_CLOSER` | Continuous `ΔinterHandDist < -0.015` during `TWO_HAND_PINCH` | Continuous | `0 ms` | Shrink / zoom out |
| `OPEN_PALM` | All 5 digits extended away from palm | `160 ms` | `700 ms` | Release / reset / clear |
| `HORIZONTAL_SWIPE` | Wrist X velocity `|vx| > 0.85 norm/s` over `180 ms` sliding window | `90 ms` | `550 ms` | Rotate globe / navigate |
| `TWO_HAND_FRAME` | Both hands form orthogonal thumb+index L-shapes spanning `width > 0.16, height > 0.14` | `260 ms` | `1200 ms` | Capture puzzle frame / crop region |
| `THUMBS_UP` | Thumb tip above IP & MCP joints; other 4 fingers curled | `180 ms` | `900 ms` | Confirm action / answer |
| `CLOSED_FIST` | All 4 non-thumb fingers curled (`tip` closer to wrist than PIP) + thumb tucked | `200 ms` | `900 ms` | Pause active interaction |

### 4.3 Input Parity & Accessibility Fallback
- Every module consumes an identical `InteractionController` stream combining **Webcam Gestures**, **Mouse/Pointer**, **Touchscreen**, and **Keyboard shortcuts** (`Space` = pinch/action, `Arrow` keys = rotate/navigate, `Enter` = confirm, `Esc` = release/pause).
- Left-handed and right-handed interaction are treated identically; primary active hand switches dynamically to whichever hand raises first or exhibits higher detection confidence.

---

## 5. Database & Educational Content Schemas

### 5.1 Relational Tables (`node:sqlite` + PostgreSQL parity)
- `users`: `id`, `name`, `role` (`student` | `teacher` | `guest`), `grade_level` (`1–6`), `preferred_language` (`en` | `fil`), `created_at`
- `lesson_progress`: `id`, `user_id`, `module_id`, `lesson_id`, `competency_code`, `xp_earned`, `score_pct`, `completed`, `time_spent_sec`, `updated_at`
- `quiz_attempts`: `id`, `user_id`, `module_id`, `lesson_id`, `competency_code`, `correct_count`, `total_count`, `difficulty_level`, `mode` (`timed` | `untimed`), `created_at`
- `user_badges`: `id`, `user_id`, `badge_id`, `awarded_at`
- `custom_lessons`: `id`, `teacher_id`, `module_id`, `title`, `grade_level`, `competency_code`, `objectives_json`, `guide_text`, `quiz_json`, `created_at`
- `saved_artworks`: `id`, `user_id`, `kind` (`animal_drawing` | `air_canvas`), `title`, `recognized_label`, `confidence`, `image_data_url`, `created_at`

### 5.2 Educational Content Schema (`src/content/schemas.ts`)
All lessons and competencies validate strictly against `zod` schemas containing `id`, `moduleId`, `title`, `titleFil`, `gradeRange`, `depedCode` (Philippine DepEd MELCs alignment), `objectives`, `bilingualSummary`, `teacherGuide`, and `quizQuestions`.
