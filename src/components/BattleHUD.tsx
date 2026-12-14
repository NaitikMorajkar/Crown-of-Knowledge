import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Gem,
  Heart,
  Lightbulb,
  LogOut,
  RotateCcw,
  Sparkles,
  Sword,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { DemonEncounter, GamePhase, QuestData, StoryChapter } from '../lib/types';

interface BattleHUDProps {
  quest: QuestData;
  phase: GamePhase;
  chapterIndex: number;
  demonIndex: number;
  currentChapter: StoryChapter;
  currentDemon: DemonEncounter | null;
  lifelines: number;
  gems: number;
  bladeTier: number;
  hintRevealed: boolean;
  feedback: {
    status: 'correct' | 'wrong';
    message: string;
    selectedIndex: number;
  } | null;
  chapterResetsCount: number;
  totalWrongAnswers: number;
  muted: boolean;
  onToggleMute: () => void;
  onSubmitAnswer: (index: number) => void;
  onContinueAfterFeedback: () => void;
  onRetryChapter: () => void;
  onProceedToNextChapter: () => void;
  onBuyHint: () => void;
  onBuyElixir: () => void;
  onBuySunblade: () => void;
  onReplayQuest: () => void;
  onExitToUpload: () => void;
}

const OPTION_KEYS = ['A', 'B', 'C', 'D'];
const BLADE_NAMES = ['Steel', 'Sunfire', 'Celestial'];

export function BattleHUD({
  quest,
  phase,
  chapterIndex,
  demonIndex,
  currentChapter,
  currentDemon,
  lifelines,
  gems,
  bladeTier,
  hintRevealed,
  feedback,
  chapterResetsCount,
  totalWrongAnswers,
  muted,
  onToggleMute,
  onSubmitAnswer,
  onContinueAfterFeedback,
  onRetryChapter,
  onProceedToNextChapter,
  onBuyHint,
  onBuyElixir,
  onBuySunblade,
  onReplayQuest,
  onExitToUpload,
}: BattleHUDProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'gauntlet_battle') return;
      if (feedback) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onContinueAfterFeedback();
        }
        return;
      }
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number.parseInt(e.key, 10) - 1;
        onSubmitAnswer(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, feedback, onSubmitAnswer, onContinueAfterFeedback]);

  const totalDemonsInQuest = quest.chapters.reduce((acc, ch) => acc + ch.demons.length, 0);
  const accuracyPct = Math.max(
    0,
    Math.round(
      (totalDemonsInQuest / Math.max(1, totalDemonsInQuest + totalWrongAnswers)) * 100,
    ),
  );

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* Top HUD Bar + Demon Progress Hairline */}
      <div className="pointer-events-auto w-full">
        <header
          className="w-full px-5 md:px-10 py-3 flex flex-wrap items-center justify-between gap-4 border-b border-white/10"
          style={{ backgroundColor: 'rgba(9, 11, 18, 0.88)' }}
        >
          {/* Left: Chapter & Trial Telemetry (Unboxed Editorial Text) */}
          <div className="min-w-0">
            <p className="font-display text-sm md:text-base font-bold text-[#F4EFE6] truncate">
              {currentChapter.sageTitle}
            </p>
            <p className="text-xs text-[#949EAE] truncate">
              Chapter {chapterIndex + 1} of {quest.chapters.length} · {currentChapter.sourceRange}
              {currentDemon && phase === 'gauntlet_battle'
                ? ` · Demon ${demonIndex + 1}/${currentChapter.demons.length} · ${currentDemon.sourceRef}`
                : ''}
            </p>
          </div>

          {/* Right: 3 Lifelines, Gem Wallet, Sunblade Tier, Mute, Exit */}
          <div className="flex items-center gap-4 md:gap-6 shrink-0">
            {/* 3 Lifelines */}
            <div
              className="flex items-center gap-1.5"
              aria-label={`${lifelines} of 3 lifelines remaining`}
            >
              {[0, 1, 2].map((slot) => {
                const alive = slot < lifelines;
                return (
                  <Heart
                    key={slot}
                    className={`w-4 h-4 transition-transform duration-200 ${
                      alive
                        ? 'text-[#EF4444] fill-[#EF4444] scale-100'
                        : 'text-[#475569] scale-90'
                    }`}
                  />
                );
              })}
              <span className="ml-1 text-xs font-mono-tabular text-[#CBD5E1]">{lifelines}/3</span>
            </div>

            {/* Gem Wallet */}
            <div className="flex items-center gap-1.5 text-sm font-mono-tabular text-[#38BDF8]">
              <Gem className="w-4 h-4 text-[#38BDF8]" />
              <span className="font-semibold">{gems}</span>
            </div>

            {/* Blade Tier */}
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono-tabular text-[#D4AF37]">
              <Sword className="w-3.5 h-3.5" />
              <span>
                {BLADE_NAMES[bladeTier - 1] ?? 'Sunblade'} ({bladeTier}/3)
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="p-2 rounded-lg border border-white/15 text-[#A3ABB8] hover:text-[#F4EFE6] transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onExitToUpload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-[#CBD5E1] hover:text-[#F4EFE6] hover:border-white/30 transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Exit
            </button>
          </div>
        </header>

        {/* Chapter Demon Gauntlet Progress Segments */}
        {phase === 'gauntlet_battle' && (
          <div className="w-full px-5 md:px-10 py-1.5 flex items-center gap-1.5 bg-[#090B12]/70 border-b border-white/5">
            {currentChapter.demons.map((d, idx) => {
              const cleared = idx < demonIndex;
              const active = idx === demonIndex;
              return (
                <div
                  key={d.id}
                  className={`h-1 flex-1 rounded-full transition-colors duration-200 ${
                    cleared
                      ? 'bg-[#10B981]'
                      : active
                        ? 'bg-[#D4AF37]'
                        : 'bg-white/15'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Chapter Reset Modal */}
      {phase === 'chapter_reset' && (
        <div className="pointer-events-auto flex-1 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-lg w-full rounded-2xl border border-[#EF4444]/40 p-7 md:p-8 text-center"
            style={{ backgroundColor: 'rgba(11, 14, 23, 0.95)' }}
          >
            <p className="text-xs font-semibold text-[#FCA5A5]">0 Lifelines Remaining</p>
            <h2 className="font-display mt-2 text-2xl font-bold text-[#F4EFE6]">
              Chapter Gauntlet Reset
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
              King Aldric fell before clearing all Demons of {currentChapter.sageTitle}. Rise
              again with 3 fresh Lifelines at the first Demon of this chapter.
            </p>
            <button
              type="button"
              onClick={onRetryChapter}
              className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#D4AF37] text-[#090B12] text-sm font-semibold hover:bg-[#E7C658] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Retry Chapter
            </button>
          </motion.div>
        </div>
      )}

      {/* Chapter Victory Modal (+10 Gems Burst) */}
      {phase === 'chapter_victory' && (
        <div className="pointer-events-auto flex-1 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-lg w-full rounded-2xl border border-[#D4AF37]/45 p-7 md:p-8 text-center"
            style={{ backgroundColor: 'rgba(11, 14, 23, 0.95)' }}
          >
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: [0.6, 1.15, 1], opacity: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center gap-2 text-base font-mono-tabular font-bold text-[#38BDF8]"
            >
              <Gem className="w-5 h-5" />
              <span>+10 Gems Earned</span>
            </motion.div>
            <p className="mt-1.5 text-xs font-semibold text-[#D4AF37]">
              Chapter {chapterIndex + 1} Cleared
            </p>
            <h2 className="font-display mt-2 text-2xl font-bold text-[#F4EFE6]">
              Sage’s Blessing Granted
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
              “{currentChapter.sageBlessingText}”
            </p>
            <div className="mt-4 inline-flex items-center gap-2 text-sm font-mono-tabular text-[#38BDF8]">
              <Gem className="w-4 h-4" />
              <span>Wallet: {gems} Gems</span>
            </div>
            <div className="mt-6">
              <button
                type="button"
                onClick={onProceedToNextChapter}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#D4AF37] text-[#090B12] text-sm font-semibold hover:bg-[#E7C658] transition-colors cursor-pointer"
              >
                Next Chapter
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Golden Queen Rescue Finale Chronicle */}
      {phase === 'rescue_finale' && (
        <div className="pointer-events-auto mt-auto w-full max-w-2xl mx-auto px-4 pb-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl border border-[#D4AF37]/50 p-6 md:p-7 text-center"
            style={{ backgroundColor: 'rgba(11, 14, 23, 0.94)' }}
          >
            <div className="inline-flex items-center justify-center text-[#D4AF37]">
              <Crown className="w-7 h-7" />
            </div>
            <p className="mt-2 text-xs font-semibold text-[#D4AF37]">
              Demon Lord Malakor Defeated · Crystal Prison Shattered
            </p>
            <h2 className="font-display mt-1 text-2xl md:text-3xl font-bold text-[#F4EFE6]">
              Queen Aurelia Rescued
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
              Every concept across {quest.totalSourceUnits} study units was mastered. Sunrise
              returns to the royal courtyard as King Aldric and Queen Aurelia reunite.
            </p>

            {/* 4-Column Tabular Summary Strip */}
            <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-[11px] text-[#949EAE]">Demons Cleared</p>
                <p className="mt-0.5 text-base font-mono-tabular font-semibold text-[#F4EFE6]">
                  {totalDemonsInQuest}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#949EAE]">Accuracy</p>
                <p className="mt-0.5 text-base font-mono-tabular font-semibold text-[#10B981]">
                  {accuracyPct}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#949EAE]">Sunblade Tier</p>
                <p className="mt-0.5 text-base font-mono-tabular font-semibold text-[#D4AF37]">
                  {bladeTier}/3
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#949EAE]">Resets · Gems</p>
                <p className="mt-0.5 text-base font-mono-tabular font-semibold text-[#38BDF8]">
                  {chapterResetsCount} · {gems}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onReplayQuest}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#090B12] text-sm font-semibold hover:bg-[#E7C658] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Replay Quest
              </button>
              <button
                type="button"
                onClick={onExitToUpload}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/20 text-[#F4EFE6] text-sm font-semibold hover:border-[#D4AF37]/60 transition-colors cursor-pointer"
              >
                Upload New Study File
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Bottom Battle Dock (Zero Viewport Occlusion for 3D Duel) */}
      {phase === 'gauntlet_battle' && currentDemon && (
        <div className="pointer-events-auto w-full max-w-[960px] mx-auto px-4 pb-4">
          <div className="flex justify-center mb-1.5">
            <button
              type="button"
              onClick={() => setDockCollapsed((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-t-lg border border-b-0 border-white/15 text-xs font-medium text-[#CBD5E1] hover:text-[#F4EFE6] transition-colors cursor-pointer"
              style={{ backgroundColor: 'rgba(11, 14, 23, 0.92)' }}
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Show Trial Panel
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Hide Trial Panel
                </>
              )}
            </button>
          </div>

          {!dockCollapsed && (
            <motion.div
              key={currentDemon.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl border border-[#D4AF37]/25 p-5 md:p-6"
              style={{ backgroundColor: 'rgba(11, 14, 23, 0.93)' }}
            >
              {/* Demon Header + Trial Counter */}
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span className="font-display text-base md:text-lg font-bold text-[#F4EFE6]">
                    {currentDemon.name}
                  </span>
                  <span className="ml-2 text-xs text-[#A3ABB8]">
                    · {currentDemon.role} · {currentDemon.sourceRef}
                  </span>
                </div>
                <span className="text-xs font-mono-tabular text-[#D4AF37]">
                  Trial {demonIndex + 1} / {currentChapter.demons.length}
                </span>
              </div>

              <p className="mt-2.5 text-sm md:text-[15px] font-medium leading-relaxed text-[#F4EFE6]">
                {currentDemon.question}
              </p>

              {/* Unlocked Sage Hint */}
              {hintRevealed && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16 }}
                  className="mt-3 px-3.5 py-2.5 rounded-lg border border-[#38BDF8]/35 bg-[#38BDF8]/10 text-xs leading-relaxed text-[#BAE6FD]"
                >
                  <span className="font-semibold">Sage Hint:</span> {currentDemon.hint}
                </motion.div>
              )}

              {/* 2x2 Answer Grid */}
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {currentDemon.options.map((opt, idx) => {
                  const isSelected = feedback?.selectedIndex === idx;
                  const isCorrectOpt = idx === currentDemon.correctIndex;

                  let btnStyle =
                    'border-white/15 bg-white/[0.02] text-[#E2E8F0] hover:border-[#D4AF37]/70 hover:bg-white/[0.05] hover:-translate-y-0.5';
                  if (feedback) {
                    if (isCorrectOpt) {
                      btnStyle =
                        'border-[#10B981] bg-[#10B981]/15 text-[#ECFDF5]';
                    } else if (isSelected && feedback.status === 'wrong') {
                      btnStyle =
                        'border-[#EF4444] bg-[#EF4444]/15 text-[#FEE2E2]';
                    } else {
                      btnStyle = 'border-white/10 text-[#64748B] opacity-70';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={feedback !== null}
                      onClick={() => onSubmitAnswer(idx)}
                      className={`text-left px-3.5 py-2.5 rounded-xl border text-xs md:text-sm leading-snug transition-all duration-150 flex items-start gap-3 cursor-pointer disabled:cursor-default ${btnStyle}`}
                    >
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded border border-white/15 bg-white/[0.04] font-mono-tabular text-[11px] font-semibold text-[#D4AF37] shrink-0 mt-0.5">
                        {OPTION_KEYS[idx]}
                      </span>
                      <span className="flex-1">{opt}</span>
                      {feedback && isCorrectOpt && (
                        <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                      )}
                      {feedback && isSelected && feedback.status === 'wrong' && (
                        <X className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Feedback Strip OR Gem Armory Bar */}
              {feedback ? (
                <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <p
                    className={`text-xs md:text-sm font-medium ${
                      feedback.status === 'correct' ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'
                    }`}
                  >
                    {feedback.status === 'correct' ? 'Strike Landed: ' : 'Counterattack: '}
                    {feedback.message}
                  </p>
                  <button
                    type="button"
                    onClick={onContinueAfterFeedback}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#090B12] text-xs font-semibold hover:bg-[#E7C658] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Continue
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[#949EAE]">
                    Gem Armory · Keys 1–4 to answer
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={gems < 3 || hintRevealed}
                      title={
                        hintRevealed
                          ? 'Hint already unlocked'
                          : gems < 3
                            ? 'Requires 3 Gems'
                            : 'Reveal a 1-sentence domain hint'
                      }
                      onClick={onBuyHint}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-[#E2E8F0] hover:border-[#38BDF8]/60 hover:bg-[#38BDF8]/10 transition-colors disabled:opacity-40 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-[#38BDF8]" />
                      {hintRevealed ? 'Hint Revealed' : 'Sage Hint (3 Gems)'}
                    </button>

                    <button
                      type="button"
                      disabled={gems < 5 || lifelines >= 3}
                      title={
                        lifelines >= 3
                          ? 'Lifelines already at maximum (3/3)'
                          : gems < 5
                            ? 'Requires 5 Gems'
                            : 'Restore 1 Lifeline'
                      }
                      onClick={onBuyElixir}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-[#E2E8F0] hover:border-[#EF4444]/60 hover:bg-[#EF4444]/10 transition-colors disabled:opacity-40 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Heart className="w-3.5 h-3.5 text-[#EF4444]" />
                      Royal Elixir (5 Gems)
                    </button>

                    <button
                      type="button"
                      disabled={gems < 10 || bladeTier >= 3}
                      title={
                        bladeTier >= 3
                          ? 'Sunblade already at Celestial Tier 3'
                          : gems < 10
                            ? 'Requires 10 Gems'
                            : 'Upgrade 3D Sunblade & aura'
                      }
                      onClick={onBuySunblade}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-[#E2E8F0] hover:border-[#D4AF37]/60 hover:bg-[#D4AF37]/10 transition-colors disabled:opacity-40 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                      {bladeTier >= 3 ? 'Sunblade Maxed' : 'Forge Sunblade (10 Gems)'}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}
