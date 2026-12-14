# Crown of Knowledge — Master Project Blueprint & AI Studio Prompt

## 1. System Prompt / Context for AI Studio
> **Instruction for AI Studio:** Build a full-stack Next.js (App Router + TypeScript) web application called **"Crown of Knowledge"** for the **Ryze Hacks 2026** hackathon. It converts uploaded study documents (`.pdf`, `.docx`, `.pptx`) into a **3D animated fantasy rescue adventure** using **Three.js / React Three Fiber**, **Tailwind CSS**, and **Framer Motion**. Every single concept, page, and slide in the uploaded document must be converted into quiz trials so 100% of the student's material is covered before completing the game.

---

## 2. Core Story & 3D Cutscene Narrative
1. **Act I — Prologue Cutscene (Triggered Immediately Upon File Upload):**
   * **Beat 1 (The Royal Wedding & Love):** A sunlit, golden 3D palace courtyard with floating rose petals where **King Aldric** and **Queen Aurelia** celebrate their marriage, deeply in love.
   * **Beat 2 (The Abduction):** The sky darkens to violet-black. **Demon Lord Malakor** descends from above, traps Queen Aurelia inside a dark floating crystal prison, and flees toward the Shadow Citadel while King Aldric witnesses the entire abduction.
   * **Beat 3 (Journey to the Powerful Sages):** Determined to rescue her, King Aldric travels to **Ancient Sages** (representing each chapter of the uploaded PDF/DOCX/PPTX) to gather strength and power.
2. **Act II — The Demon Gauntlet (Core Gameplay):**
   * Each chapter of the student's uploaded notes is guarded by a **sequential lineup of Demons** (1 Demon per extracted concept/question).
   * A Demon will only step aside and let the King pass if the student **answers its document-based quiz trial correctly**.
   * **The 3-Lifeline Chapter Condition (`❤️ ❤️ ❤️`):**
     * The King begins every chapter with **3 Lifelines**.
     * Each wrong answer triggers a Demon counterattack and deducts **1 Lifeline**.
     * **0 Lifelines = Chapter Reset:** If the King loses all 3 lifelines before clearing the final Demon of that chapter, the chapter fails and resets back to the **very first Demon of that chapter** with 3 fresh lifelines.
3. **Act III — +10 Gems Economy & Queen Rescue Finale:**
   * **Chapter Clear Reward (`+10 Gems 💎`):** Defeating all Demons in a chapter grants the Sage's blessing and awards **+10 Gems** into the player's top-bar wallet.
   * **Gem Power-Up Bar (Usable Mid-Battle):**
     * **Sage Hint (`3 💎`):** Reveals a 1-sentence clue directly from the uploaded notes.
     * **Royal Elixir (`5 💎`):** Restores 1 lost Lifeline (`❤️`, up to max 3).
     * **Sunblade Upgrade (`10 💎`):** Upgrades the King's 3D weapon tier and golden particle aura.
   * **Final Climax (3D Rescue Cutscene):** Defeating **Demon Lord Malakor** at the end of the final chapter shatters the Queen's crystal cage in 3D and plays a golden sunrise reunion cutscene.

---

## 3. Technical Architecture & File Structure

```text
crown-of-knowledge/
├── src/
│   ├── app/
│   │   ├── page.tsx                  # Master state machine (Upload -> Cutscene -> Battle -> Reset/Victory -> Finale)
│   │   └── api/
│   │       └── generate-quest/
│   │           └── route.ts          # LLM endpoint generating 100%-coverage chapters & Demon trials in strict JSON
│   ├── components/
│   │   ├── UploadForge.tsx           # Drag-and-drop PDF/DOCX/PPTX uploader + 1-click "Play Sample Quest" button
│   │   ├── Scene3D.tsx               # React Three Fiber 3D canvas: King, Caged Queen, Demons, Sages, Camera Director
│   │   └── BattleHUD.tsx             # Glassmorphic HUD: Demon progress, 3 Lifelines, Quiz Cards, +10 Gem Wallet & Shop
│   ├── hooks/
│   │   └── useQuestEngine.ts         # State logic for 3-lifeline reset, +10 gem rewards, and chapter progression
│   └── lib/
│       ├── docParser.ts              # Client-side parsers for PDF (pdfjs-dist), DOCX (mammoth), and PPTX (jszip)
│       ├── sampleQuest.ts            # Pre-built multi-chapter demo dataset for instant testing
│       └── types.ts                  # TypeScript interfaces for Chapters, Demons, Cutscene Beats, and Player State
```

---

## 4. Strict Data Schema (`src/lib/types.ts`)

```typescript
export interface DemonEncounter {
  id: string;
  name: string;            // e.g., "Shadow Gatekeeper" or "Demon Lord Malakor"
  role: string;            // e.g., "Guardian of Cellular Respiration"
  question: string;        // Direct or applied quiz question from the uploaded file
  options: [string, string, string, string];
  correctIndex: number;    // 0-3
  hint: string;            // 1-sentence clue from the source text (unlocked via 3 Gems)
  passLine: string;        // 1-sentence narrative reaction when the Demon lets the King pass
}

export interface StoryChapter {
  chapterNumber: number;
  sageTitle: string;       // e.g., "Chapter 1: Sage of Thermodynamics"
  biome: 'forest' | 'bridge' | 'citadel';
  sageBlessingText: string;
  rewardGems: number;      // Always 10
  demons: DemonEncounter[]; // Must cover 100% of concepts in this chapter's pages/slides
}

export type GamePhase =
  | 'upload'
  | 'prologue_cutscene'
  | 'gauntlet_battle'
  | 'chapter_reset'
  | 'chapter_victory'
  | 'rescue_finale';
```

---

## 5. Multi-Format Document Parsing Rules (`src/lib/docParser.ts`)
* **Supported Formats:** `.pdf` (`pdfjs-dist`), `.docx` (`mammoth`), and `.pptx` (`jszip` parsing `ppt/slides/slide*.xml`).
* **100% Coverage Rule:** Extract text from every single page, section, and slide without truncation. Group every 3 pages/slides into a `ParsedSection` chapter and send all chapters to `/api/generate-quest` so every concept in the document becomes a Demon encounter.

---

## 6. 3D Scene & Animation Requirements (`src/components/Scene3D.tsx`)
* **Stylized 3D Models (Built procedurally in Three.js / R3F for 60 FPS browser performance):**
  * **King Aldric:** Articulated royal knight silhouette with golden crown, crimson cape, and glowing sword whose aura scales with `bladeTier`.
  * **Queen Aurelia:** Royal gown and tiara, encased inside a hovering translucent violet crystal prison during abduction and Citadel stages.
  * **Demons:** Towering horned silhouettes with glowing emissive eyes and dark armor that step forward sequentially (`Demon 1/N → Demon N/N`) and dissolve into particles when defeated.
* **Cutscene Camera Director (`useFrame` with `THREE.MathUtils.lerp`):**
  * Smoothly transitions camera angles across the **Wedding Courtyard**, **Abduction Sky**, **Sage Altar**, **Dynamic Battle View** (with sword-slash dash zoom and hit-shake), and **Golden Reunion Finale**.

---

## 7. Hackathon Execution Checklist (Ryze Hacks 2026)
- [ ] **Step 1:** Generate Next.js project with `three`, `@react-three/fiber`, `@react-three/drei`, `framer-motion`, `lucide-react`, `pdfjs-dist`, `mammoth`, and `jszip`.
- [ ] **Step 2:** Implement `docParser.ts` and `/api/generate-quest` with strict JSON schema validation ensuring all PDF/DOCX/PPTX topics become Demon trials.
- [ ] **Step 3:** Build `Scene3D.tsx` with the 4-beat animated 3D prologue cutscene, multi-biome lighting, and sequential Demon gauntlet animations.
- [ ] **Step 4:** Build `BattleHUD.tsx` and `useQuestEngine.ts` enforcing the **3-Lifeline Chapter Reset** rule and **+10 Gems** chapter reward shop.
- [ ] **Step 5:** Add a 1-click **"Play Sample Quest"** button on the landing page, deploy to Vercel, obtain your **Ryze Submission ID** at `ryzeapp.org/hackathon`, and submit the 3-minute demo video on Devpost before **December 17, 2026 at 11:45 PM PST**.