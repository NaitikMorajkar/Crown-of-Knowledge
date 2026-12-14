import { ArrowRight, Crown, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { motion } from 'motion/react';
import type { PrologueBeat } from '../lib/types';

interface PrologueOverlayProps {
  questTitle: string;
  beat: PrologueBeat;
  muted: boolean;
  onToggleMute: () => void;
  onSelectBeat: (beat: PrologueBeat) => void;
  onNextBeat: () => void;
  onSkip: () => void;
}

const BEAT_COPY: Record<
  PrologueBeat,
  { short: string; kicker: string; title: string; body: string; cta: string }
> = {
  1: {
    short: 'Wedding',
    kicker: 'Act I · Beat 1 of 4',
    title: 'The Royal Wedding',
    body: 'King Aldric and Queen Aurelia stand together in love beneath a sunlit royal arch and floating rose petals.',
    cta: 'Next Scene',
  },
  2: {
    short: 'Abduction',
    kicker: 'Act I · Beat 2 of 4',
    title: 'The Abduction',
    body: 'The sky darkens. Demon Lord Malakor swoops down, seals Queen Aurelia inside a dark-violet crystal prison, and flees toward the Shadow Citadel.',
    cta: 'Next Scene',
  },
  3: {
    short: 'Sages',
    kicker: 'Act I · Beat 3 of 4',
    title: 'Journey to the Sages',
    body: 'King Aldric seeks out the Ancient Sages—keepers of each chapter of your study notes—to gather strength for the rescue.',
    cta: 'Next Scene',
  },
  4: {
    short: 'Gauntlet',
    kicker: 'Act I · Beat 4 of 4',
    title: 'The Demon Gauntlet',
    body: 'Before the first Demon Gate, King Aldric draws his glowing blade. Answer every concept trial to forge a path to the Citadel.',
    cta: 'Begin Gauntlet',
  },
};

const BEATS: PrologueBeat[] = [1, 2, 3, 4];

export function PrologueOverlay({
  questTitle,
  beat,
  muted,
  onToggleMute,
  onSelectBeat,
  onNextBeat,
  onSkip,
}: PrologueOverlayProps) {
  const copy = BEAT_COPY[beat];

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* Subtle Top Cinema Scrim & Header */}
      <header
        className="pointer-events-auto px-6 md:px-10 py-3.5 flex items-center justify-between gap-6 border-b border-white/10"
        style={{ backgroundColor: 'rgba(9, 11, 18, 0.82)' }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Crown className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <p className="font-display text-sm md:text-base font-bold text-[#F4EFE6] truncate">
            {questTitle}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="p-2 rounded-lg border border-white/15 text-[#A3ABB8] hover:text-[#F4EFE6] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onSkip}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/20 text-xs font-semibold text-[#F4EFE6] hover:border-[#D4AF37]/60 whitespace-nowrap cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5 text-[#D4AF37]" />
            Skip Cutscene
          </button>
        </div>
      </header>

      {/* Bottom Interactive Cinema Scrubber & Narrative Dock */}
      <div className="pointer-events-auto w-full max-w-2xl mx-auto px-4 pb-6">
        <motion.div
          key={beat}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-2xl border border-[#D4AF37]/30 p-5 md:p-6"
          style={{ backgroundColor: 'rgba(11, 14, 23, 0.92)' }}
        >
          {/* Clickable 4-Beat Timeline Scrubber */}
          <div className="grid grid-cols-4 gap-2 mb-4">
            {BEATS.map((b) => {
              const isCurrent = b === beat;
              const isPast = b < beat;
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => onSelectBeat(b)}
                  className="text-left group cursor-pointer"
                >
                  <div
                    className={`h-1 rounded-full transition-colors ${
                      isCurrent
                        ? 'bg-[#D4AF37]'
                        : isPast
                          ? 'bg-[#D4AF37]/45'
                          : 'bg-white/15 group-hover:bg-white/30'
                    }`}
                  />
                  <span
                    className={`block mt-1.5 text-[11px] font-medium truncate ${
                      isCurrent ? 'text-[#D4AF37]' : 'text-[#8C95A6] group-hover:text-[#CBD5E1]'
                    }`}
                  >
                    0{b}. {BEAT_COPY[b].short}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-xs font-medium text-[#D4AF37]">{copy.kicker}</p>
          <h2 className="font-display mt-1 text-xl md:text-2xl font-bold text-[#F4EFE6]">
            {copy.title}
          </h2>
          <p className="mt-2 text-sm md:text-[15px] leading-relaxed text-[#CBD5E1]">{copy.body}</p>

          <div className="mt-5 flex items-center justify-between gap-4">
            <span className="text-xs font-mono-tabular text-[#949EAE]">Scene {beat} of 4</span>

            <button
              type="button"
              onClick={onNextBeat}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#090B12] text-sm font-semibold hover:bg-[#E7C658] transition-colors whitespace-nowrap cursor-pointer"
            >
              {copy.cta}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
