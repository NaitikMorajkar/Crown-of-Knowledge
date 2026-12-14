import { useCallback, useEffect, useState } from 'react';
import { soundFx } from '../lib/soundFx';
import type {
  BattleAnimEvent,
  DemonEncounter,
  GamePhase,
  PrologueBeat,
  QuestData,
  StoryChapter,
} from '../lib/types';

export interface QuestSaveSummary {
  questTitle: string;
  documentName: string;
  completedChapters: number;
  totalChapters: number;
  gems: number;
  bladeTier: number;
  rescuedQueen: boolean;
  updatedAt: number;
}

const STORAGE_KEY = 'crown_of_knowledge_history_v1';

export function loadSavedHistory(): QuestSaveSummary[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as QuestSaveSummary[];
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveToHistory(entry: QuestSaveSummary) {
  try {
    const existing = loadSavedHistory().filter(
      (item) => item.documentName !== entry.documentName || item.questTitle !== entry.questTitle,
    );
    const updated = [entry, ...existing].slice(0, 5);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

export function useQuestEngine() {
  const [quest, setQuest] = useState<QuestData | null>(null);
  const [phase, setPhase] = useState<GamePhase>('upload');
  const [prologueBeat, setPrologueBeat] = useState<PrologueBeat>(1);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [demonIndex, setDemonIndex] = useState(0);
  const [lifelines, setLifelines] = useState(3);
  const [gems, setGems] = useState(0);
  const [bladeTier, setBladeTier] = useState(1);
  const [hintRevealed, setHintRevealed] = useState(false);
  const [feedback, setFeedback] = useState<{
    status: 'correct' | 'wrong';
    message: string;
    selectedIndex: number;
  } | null>(null);
  const [animEvent, setAnimEvent] = useState<BattleAnimEvent>({ type: 'idle', seq: 0 });
  const [chapterResetsCount, setChapterResetsCount] = useState(0);
  const [totalWrongAnswers, setTotalWrongAnswers] = useState(0);
  const [history, setHistory] = useState<QuestSaveSummary[]>(() => loadSavedHistory());

  const currentChapter: StoryChapter | null = quest ? quest.chapters[chapterIndex] ?? null : null;
  const currentDemon: DemonEncounter | null = currentChapter
    ? currentChapter.demons[demonIndex] ?? null
    : null;

  const triggerAnim = useCallback((type: BattleAnimEvent['type']) => {
    setAnimEvent((prev) => ({ type, seq: prev.seq + 1 }));
  }, []);

  const startQuest = useCallback((newQuest: QuestData, skipPrologue = false) => {
    setQuest(newQuest);
    setChapterIndex(0);
    setDemonIndex(0);
    setLifelines(3);
    setGems(0);
    setBladeTier(1);
    setHintRevealed(false);
    setFeedback(null);
    setChapterResetsCount(0);
    setTotalWrongAnswers(0);
    setPrologueBeat(1);
    setPhase(skipPrologue ? 'gauntlet_battle' : 'prologue_cutscene');
    setAnimEvent({ type: 'idle', seq: 0 });
  }, []);

  const advancePrologueBeat = useCallback(() => {
    if (prologueBeat < 4) {
      setPrologueBeat((prev) => (prev + 1) as PrologueBeat);
    } else {
      setPhase('gauntlet_battle');
    }
  }, [prologueBeat]);

  const skipPrologue = useCallback(() => {
    setPhase('gauntlet_battle');
  }, []);

  const submitAnswer = useCallback(
    (selectedIndex: number) => {
      if (!quest || !currentChapter || !currentDemon || feedback !== null) return;

      if (selectedIndex === currentDemon.correctIndex) {
        soundFx.playSlash();
        triggerAnim('king_slash');
        setFeedback({
          status: 'correct',
          message: currentDemon.passLine,
          selectedIndex,
        });
      } else {
        soundFx.playDemonHit();
        triggerAnim('demon_counter');
        setTotalWrongAnswers((c) => c + 1);
        const nextLifelines = lifelines - 1;
        setLifelines(nextLifelines);
        setFeedback({
          status: 'wrong',
          message:
            nextLifelines > 0
              ? `${currentDemon.name} strikes back! ${nextLifelines} lifeline${nextLifelines === 1 ? '' : 's'} remaining in this chapter.`
              : `${currentDemon.name} shattered your last lifeline! The chapter must be retried from the first Demon.`,
          selectedIndex,
        });
      }
    },
    [quest, currentChapter, currentDemon, feedback, lifelines, triggerAnim],
  );

  const continueAfterFeedback = useCallback(() => {
    if (!quest || !currentChapter || !feedback) return;

    if (feedback.status === 'correct') {
      const isLastDemonInChapter = demonIndex >= currentChapter.demons.length - 1;
      setFeedback(null);
      setHintRevealed(false);

      if (isLastDemonInChapter) {
        const isLastChapter = chapterIndex >= quest.chapters.length - 1;
        const nextGems = gems + currentChapter.rewardGems;
        setGems(nextGems);
        soundFx.playVictoryFanfare();
        triggerAnim('chapter_clear');

        saveToHistory({
          questTitle: quest.questTitle,
          documentName: quest.documentName,
          completedChapters: chapterIndex + 1,
          totalChapters: quest.chapters.length,
          gems: nextGems,
          bladeTier,
          rescuedQueen: isLastChapter,
          updatedAt: Date.now(),
        });
        setHistory(loadSavedHistory());

        if (isLastChapter) {
          setPhase('rescue_finale');
        } else {
          setPhase('chapter_victory');
        }
      } else {
        setDemonIndex((prev) => prev + 1);
      }
    } else {
      setFeedback(null);
      if (lifelines <= 0) {
        setChapterResetsCount((c) => c + 1);
        setPhase('chapter_reset');
      }
    }
  }, [
    quest,
    currentChapter,
    feedback,
    demonIndex,
    chapterIndex,
    gems,
    bladeTier,
    lifelines,
    triggerAnim,
  ]);

  const retryChapter = useCallback(() => {
    setDemonIndex(0);
    setLifelines(3);
    setHintRevealed(false);
    setFeedback(null);
    setPhase('gauntlet_battle');
  }, []);

  const proceedToNextChapter = useCallback(() => {
    if (!quest) return;
    const nextIdx = chapterIndex + 1;
    if (nextIdx < quest.chapters.length) {
      setChapterIndex(nextIdx);
      setDemonIndex(0);
      setLifelines(3);
      setHintRevealed(false);
      setFeedback(null);
      setPhase('gauntlet_battle');
    } else {
      setPhase('rescue_finale');
    }
  }, [quest, chapterIndex]);

  const buyHint = useCallback(() => {
    if (gems < 3 || hintRevealed || !currentDemon || feedback !== null) return;
    soundFx.playGemChime();
    setGems((g) => g - 3);
    setHintRevealed(true);
  }, [gems, hintRevealed, currentDemon, feedback]);

  const buyElixir = useCallback(() => {
    if (gems < 5 || lifelines >= 3 || feedback !== null) return;
    soundFx.playGemChime();
    setGems((g) => g - 5);
    setLifelines((l) => Math.min(3, l + 1));
  }, [gems, lifelines, feedback]);

  const buySunblade = useCallback(() => {
    if (gems < 10 || bladeTier >= 3 || feedback !== null) return;
    soundFx.playGemChime();
    setGems((g) => g - 10);
    setBladeTier((t) => Math.min(3, t + 1));
    triggerAnim('sunblade_upgrade');
  }, [gems, bladeTier, feedback, triggerAnim]);

  const returnToUpload = useCallback(() => {
    setPhase('upload');
    setQuest(null);
    setFeedback(null);
    setHintRevealed(false);
  }, []);

  useEffect(() => {
    if (phase !== 'prologue_cutscene') return;
    const timer = window.setTimeout(() => {
      if (prologueBeat < 4) {
        setPrologueBeat((prev) => (prev + 1) as PrologueBeat);
      }
    }, 6200);
    return () => window.clearTimeout(timer);
  }, [phase, prologueBeat]);

  return {
    quest,
    phase,
    prologueBeat,
    chapterIndex,
    demonIndex,
    lifelines,
    gems,
    bladeTier,
    hintRevealed,
    feedback,
    animEvent,
    chapterResetsCount,
    totalWrongAnswers,
    history,
    currentChapter,
    currentDemon,
    startQuest,
    advancePrologueBeat,
    setPrologueBeat,
    skipPrologue,
    submitAnswer,
    continueAfterFeedback,
    retryChapter,
    proceedToNextChapter,
    buyHint,
    buyElixir,
    buySunblade,
    returnToUpload,
  };
}
