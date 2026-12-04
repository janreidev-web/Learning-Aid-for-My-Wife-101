# LikhaLab — Known Technical Limitations & Practical Fallbacks

LikhaLab prioritizes honest, verifiable client-side functionality. Below are the exact scope boundaries and practical fallbacks for advanced capabilities:

1. **Handwriting & Equation Recognition (`MathOCRService`)**
   - **Capability**: Recognizes single-digit and multi-digit numbers (`0–9`) and core arithmetic symbols (`+`, `-`, `×`, `÷`, `=`) using a real client-side TensorFlow.js Convolutional Neural Network trained on augmented handwritten strokes, plus deterministic geometric analysis for `triangle`, `square`, `rectangle`, and `circle`.
   - **Limitation**: Complex cursive text, multi-line vertical fractions written freehand, or tightly overlapping strokes can lower softmax confidence (`< 0.60`).
   - **Fallback**: Displays top predictions with confidence scores, supports instant one-tap / thumbs-up confirmation or character correction, and provides direct digital tile/keypad entry and draggable virtual manipulatives (apples, pizza slices, number puzzles).

2. **Animal Sketch Classification (`AnimalSketchService`)**
   - **Capability**: Classifies student sketches across 8 supported animals (`lion`, `bird`, `fish`, `butterfly`, `frog`, `cat`, `elephant`, `turtle`) using a real TensorFlow.js CNN trained on human doodle samples from the Quick, Draw! dataset. Preserves the student's actual drawn artwork inside an animated habitat stage!
   - **Limitation**: Very abstract doodles or animals outside the 8 trained categories may receive low confidence or map to the visually closest supported animal.
   - **Fallback**: Whenever top confidence is `< 0.55` or top-2 predictions are within `0.15`, LikhaLab pauses and asks the student to confirm ("Did you draw a **Frog** or a **Turtle**?") using a Thumbs Up gesture or button click.

3. **3D Anatomical & Animal Models**
   - **Capability**: Renders responsive, pose/face/hand-aligned anatomical layers (Skeletal, Muscular, Circulatory, Respiratory, Digestive, Nervous) directly onto the student's live webcam feed via HTML5 Canvas/SVG projection, plus an interactive anatomical body explorer diagram when camera is off. Animal creations preserve and animate the student's real drawing over rich Three.js / Canvas habitats.
   - **Limitation**: External photorealistic `.glb` rigged medical/animal assets are not bundled to keep initial load lightweight for school laptops; procedural vector & 3D canvas rigs are used instead.

4. **Animal Audio & Bilingual Speech (`en` / `fil`)**
   - **Capability**: Uses browser Web Speech API (`en-US` and `fil-PH` / `tl-PH`) with synchronized live Closed Captions, plus procedural Web Audio API sound synthesis for feedback chimes, volcano rumble, and animal-inspired acoustic envelopes.
   - **Limitation**: Availability of a native Filipino (`fil-PH`) neural voice depends on the user's operating system/browser TTS voices installed locally.
   - **Fallback**: Automatically falls back to the best available local voice while always displaying both English and Filipino text & live closed captions on screen.

5. **AI Learning Companion ("Tala")**
   - **Capability**: Provides Socratic hints, grade-adapted explanations, quiz practice, and bilingual responses strictly grounded in the active lesson's teacher-approved DepEd curriculum dataset.
   - **Limitation**: When no external LLM API key (`OPENAI_API_KEY` or `GEMINI_API_KEY`) is configured in `.env.local`, responses come from a deterministic curriculum-grounded reasoning engine rather than open-ended generative LLM inference.
   - **Fallback**: Users always receive accurate, zero-hallucination, age-appropriate curriculum hints and explanations offline; configuring an API key optionally enables conversational LLM responses grounded with the same curriculum context.

6. **Database Persistence**
   - **Capability**: Persists student progress, quizzes, custom teacher lessons, badges, and saved artworks out-of-the-box using Node's built-in `node:sqlite` (`data/likhalab.db`), with a matching `src/db/postgres-schema.sql` for PostgreSQL / Supabase deployment.
   - **Limitation**: Ephemeral serverless deployments without persistent filesystem storage should connect `src/db/postgres-schema.sql` to Supabase/PostgreSQL.
