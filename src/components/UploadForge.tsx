import {
  BookOpen,
  Crown,
  FileText,
  Play,
  RotateCcw,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useRef, useState } from 'react';
import type { QuestSaveSummary } from '../hooks/useQuestEngine';
import { parseStudyDocument } from '../lib/docParser';
import { SAMPLE_QUEST } from '../lib/sampleQuest';
import type { QuestData } from '../lib/types';

interface UploadForgeProps {
  onStartQuest: (quest: QuestData, skipPrologue?: boolean) => void;
  history: QuestSaveSummary[];
  muted: boolean;
  onToggleMute: () => void;
}

export function UploadForge({
  onStartQuest,
  history,
  muted,
  onToggleMute,
}: UploadForgeProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loadingStage, setLoadingStage] = useState<1 | 2 | 3 | null>(null);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [activeInfoTab, setActiveInfoTab] = useState<'forge' | 'story' | 'rules'>('forge');

  const isLoading = loadingStage !== null;

  const handleFile = async (file: File) => {
    setErrorText(null);
    setLoadingStage(1);
    setStatusText(`Extracting study content from ${file.name}…`);

    try {
      const parsed = await parseStudyDocument(file);
      setLoadingStage(2);
      setStatusText(
        `Mapping ${parsed.totalUnits} topic unit${parsed.totalUnits === 1 ? '' : 's'} into ${parsed.sections.length} Sage chapter${parsed.sections.length === 1 ? '' : 's'}…`,
      );

      const response = await fetch('/api/generate-quest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: parsed.fileName,
          totalUnits: parsed.totalUnits,
          sections: parsed.sections,
        }),
      });

      setLoadingStage(3);
      const text = await response.text();
      if (!response.ok || text.trim().startsWith('<')) {
        throw new Error(`[${response.status}] ${text.trim().slice(0, 200)}`);
      }
      const payload = (JSON.parse(text)) as QuestData & { error?: string };
      if (payload.error) {
        throw new Error(payload.error || 'Quest generation failed. Please try again.');
      }

      setLoadingStage(null);
      setStatusText(null);
      onStartQuest(payload, false);
    } catch (err) {
      setLoadingStage(null);
      setStatusText(null);
      setErrorText(
        err instanceof Error ? err.message : 'Could not process this study document.',
      );
    }
  };

  return (
    <div className="relative z-10 min-h-screen w-full flex flex-col justify-between">
      {/* Three-Zone Top Bar */}
      <header
        className="w-full px-6 md:px-12 py-4 flex items-center justify-between gap-8 border-b border-white/10"
        style={{ backgroundColor: 'rgba(9, 11, 18, 0.84)' }}
      >
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveInfoTab('forge');
          }}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-wide text-[#F4EFE6] whitespace-nowrap shrink-0"
        >
          <Crown className="w-5 h-5 text-[#D4AF37]" />
          <span>Crown of Knowledge</span>
        </a>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#A3ABB8]">
          {[
            { id: 'forge', label: 'Quest Forge' },
            { id: 'story', label: 'Storyline' },
            { id: 'rules', label: 'Combat Rules' },
          ].map((tab) => {
            const active = activeInfoTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveInfoTab(tab.id as 'forge' | 'story' | 'rules')}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-[#F4EFE6]' : 'hover:text-[#F4EFE6]'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-1 h-[1.5px] bg-[#D4AF37]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="p-2.5 rounded-lg border border-white/15 text-[#A3ABB8] hover:text-[#F4EFE6] hover:border-white/30 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => onStartQuest(SAMPLE_QUEST, false)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#D4AF37] text-[#090B12] hover:bg-[#E7C658] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Play Sample Quest (Cell Biology)
          </button>
        </div>
      </header>

      {/* Main Split Stage: Editorial Left Forge + Unobstructed 3D Realm Right */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-6 md:px-12 py-8 md:py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <motion.section
          key={activeInfoTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 rounded-2xl border border-[#D4AF37]/20 p-7 md:p-10"
          style={{ backgroundColor: 'rgba(11, 14, 23, 0.90)' }}
        >
          {activeInfoTab === 'forge' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-medium tracking-wide text-[#D4AF37]">
                  PDF · DOCX · PPTX · 100% Concept Coverage
                </p>

                <h1
                  className="font-display mt-3 text-3xl md:text-[2.5rem] font-bold leading-[1.15] text-[#F4EFE6]"
                  style={{ textWrap: 'balance' }}
                >
                  Turn Your Study Notes Into a 3D Fantasy Rescue Quest
                </h1>

                <p className="mt-4 text-[15px] md:text-base leading-relaxed text-[#B6BECC]">
                  Upload lecture slides or study guides. Every substantive topic becomes a
                  sequential Demon trial guarding Queen Aurelia—requiring true domain mastery to
                  shatter the Shadow Citadel.
                </p>
              </div>

              {/* Architectural Drop Zone (Zero Card-in-Card Clutter) */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const dropped = e.dataTransfer.files[0];
                  if (dropped && !isLoading) {
                    void handleFile(dropped);
                  }
                }}
                className={`relative rounded-xl border transition-colors p-6 md:p-7 text-center ${
                  dragging
                    ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                    : 'border-white/15 bg-white/[0.02] hover:border-[#D4AF37]/50'
                }`}
              >
                {/* Gold Corner Reticle Ticks */}
                <span className="pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-[#D4AF37]/60" />
                <span className="pointer-events-none absolute top-2 right-2 w-2.5 h-2.5 border-t border-r border-[#D4AF37]/60" />
                <span className="pointer-events-none absolute bottom-2 left-2 w-2.5 h-2.5 border-b border-l border-[#D4AF37]/60" />
                <span className="pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-[#D4AF37]/60" />

                <input
                  ref={inputRef}
                  type="file"
                  accept=".pdf,.docx,.pptx,.txt,.md"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleFile(file);
                    e.target.value = '';
                  }}
                />

                <Upload className="w-7 h-7 mx-auto text-[#D4AF37]" />

                <p className="mt-3 text-sm md:text-base font-semibold text-[#F4EFE6]">
                  {isLoading ? statusText : 'Drop a .pdf, .docx, or .pptx study file'}
                </p>

                {isLoading ? (
                  <div className="mt-4 max-w-xs mx-auto space-y-2">
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#D4AF37] transition-all duration-300"
                        style={{ width: `${(loadingStage ?? 1) * 33.3}%` }}
                      />
                    </div>
                    <p className="text-xs font-mono-tabular text-[#949EAE]">
                      Step {loadingStage} of 3 · Stripping headers & forging Demon trials
                    </p>
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-[#949EAE]">
                    Cleanly extracts substantive concepts and builds sequential Sage chapters.
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => inputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#090B12] text-sm font-semibold hover:bg-[#E7C658] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    {isLoading ? 'Forging Quest…' : 'Upload Study File'}
                  </button>

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => onStartQuest(SAMPLE_QUEST, false)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/20 text-[#E2E8F0] text-sm font-medium hover:border-[#D4AF37]/60 hover:text-[#F4EFE6] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Try Cell Biology Sample
                  </button>
                </div>
              </div>

              {errorText && (
                <p className="text-sm text-[#FDA4AF]" role="alert">
                  {errorText}
                </p>
              )}

              {history.length > 0 && (
                <div className="pt-5 border-t border-white/10">
                  <div className="flex items-center justify-between text-xs text-[#949EAE]">
                    <span>Recent Expeditions</span>
                    <span className="font-mono-tabular">{history.length} saved</span>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {history.slice(0, 2).map((item) => (
                      <div
                        key={`${item.documentName}-${item.updatedAt}`}
                        className="flex items-center justify-between gap-4 text-xs text-[#CBD5E1] py-1.5 border-b border-white/5 last:border-none"
                      >
                        <span className="truncate font-medium">{item.questTitle}</span>
                        <span className="text-[#949EAE] whitespace-nowrap shrink-0 font-mono-tabular">
                          {item.completedChapters}/{item.totalChapters} Chapters · {item.gems} Gems
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeInfoTab === 'story' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-medium text-[#D4AF37]">Four-Act Narrative Arc</p>
                <h2 className="font-display mt-2 text-2xl font-bold text-[#F4EFE6]">
                  The Abduction of Queen Aurelia
                </h2>
              </div>

              <div className="space-y-4 text-sm leading-relaxed text-[#B6BECC]">
                <div className="pb-3 border-b border-white/10">
                  <p className="font-semibold text-[#D4AF37]">01. The Royal Wedding</p>
                  <p className="mt-1">
                    King Aldric and Queen Aurelia celebrate beneath golden palace arches and
                    drifting rose petals.
                  </p>
                </div>
                <div className="pb-3 border-b border-white/10">
                  <p className="font-semibold text-[#D4AF37]">02. The Abduction</p>
                  <p className="mt-1">
                    Demon Lord Malakor darkens the sky, seals Queen Aurelia inside a floating
                    violet crystal prison, and flees toward the Shadow Citadel.
                  </p>
                </div>
                <div className="pb-3 border-b border-white/10">
                  <p className="font-semibold text-[#D4AF37]">03. Journey to the Sages</p>
                  <p className="mt-1">
                    Each Ancient Sage represents a chapter of your study notes across the Emerald
                    Forest, Ember Bridge, and Violet Citadel.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#D4AF37]">04. The Demon Gauntlet</p>
                  <p className="mt-1">
                    Before the first Demon Gate, King Aldric draws his glowing blade to reclaim
                    the Queen at dawn.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveInfoTab('forge')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#090B12] text-sm font-semibold hover:bg-[#E7C658] transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                Back to Quest Forge
              </button>
            </div>
          )}

          {activeInfoTab === 'rules' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-medium text-[#D4AF37]">Gauntlet Mechanics</p>
                <h2 className="font-display mt-2 text-2xl font-bold text-[#F4EFE6]">
                  3-Lifeline Condition & Gem Armory
                </h2>
              </div>

              <div className="space-y-4 text-sm leading-relaxed text-[#B6BECC]">
                <div className="pb-3 border-b border-white/10">
                  <p className="font-semibold text-[#F4EFE6]">Three Lifelines Per Chapter</p>
                  <p className="mt-1">
                    King Aldric begins every chapter with 3 Lifelines. Each wrong answer triggers a
                    Demon counterattack; hitting 0 Lifelines resets the chapter back to Demon 1.
                  </p>
                </div>
                <div className="pb-3 border-b border-white/10">
                  <p className="font-semibold text-[#F4EFE6]">+10 Gems Per Chapter Clear</p>
                  <p className="mt-1">
                    Clearing all Demons in a chapter earns +10 Gems to spend mid-battle on Sage
                    Hint (3 Gems), Royal Elixir (5 Gems), and Forge Sunblade (10 Gems).
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#F4EFE6]">Domain-Direct Trials</p>
                  <p className="mt-1">
                    Every trial tests real subject mechanisms and concepts directly—never page
                    numbers or document trivia.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveInfoTab('forge')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#090B12] text-sm font-semibold hover:bg-[#E7C658] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Return to Upload
              </button>
            </div>
          )}
        </motion.section>

        {/* Right half open for the framed 3D characters */}
        <div className="hidden lg:flex lg:col-span-6 flex-col items-end justify-end self-end pb-2 pointer-events-none">
          <div className="text-right">
            <p className="font-display text-sm tracking-wide text-[#D4AF37]">
              Royal Courtyard · Shadow Citadel
            </p>
            <p className="mt-0.5 text-xs text-[#A3ABB8]">
              Move pointer to inspect the live 3D scene
            </p>
          </div>
        </div>
      </main>

      {/* Bottom 3-Column Feature Strip */}
      <footer
        className="w-full px-6 md:px-12 py-4 border-t border-white/10"
        style={{ backgroundColor: 'rgba(9, 11, 18, 0.80)' }}
      >
        <div className="max-w-[1380px] mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-[#949EAE]">
          <div className="flex items-center gap-2">
            <span className="font-mono-tabular text-[#D4AF37]">01</span>
            <span>Four-beat skippable 3D prologue & golden reunion finale</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono-tabular text-[#D4AF37]">02</span>
            <span>Three-lifeline chapter gauntlet across Emerald, Ember & Violet realms</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono-tabular text-[#D4AF37]">03</span>
            <span>+10 Gems per chapter for Hints, Elixirs & 3D Sunblade upgrades</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
