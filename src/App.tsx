import { useState } from 'react';
import { BattleHUD } from './components/BattleHUD';
import { PrologueOverlay } from './components/PrologueOverlay';
import { Scene3D } from './components/Scene3D';
import { UploadForge } from './components/UploadForge';
import { useQuestEngine } from './hooks/useQuestEngine';
import { soundFx } from './lib/soundFx';

export default function App() {
  const [muted, setMuted] = useState(false);
  const engine = useQuestEngine();

  const handleToggleMute = () => {
    const next = !muted;
    soundFx.muted = next;
    setMuted(next);
  };

  const activeBiome = engine.currentChapter?.biome ?? 'forest';
  const isMalakorBoss =
    engine.phase === 'prologue_cutscene'
      ? engine.prologueBeat === 2
      : engine.currentDemon?.name.toLowerCase().includes('malakor') ?? false;

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#0B0D14] text-[#F4EFE6]">
      <Scene3D
        phase={engine.phase}
        prologueBeat={engine.prologueBeat}
        biome={activeBiome}
        bladeTier={engine.bladeTier}
        isMalakor={isMalakorBoss}
        remainingDemons={
          engine.currentChapter
            ? Math.max(0, engine.currentChapter.demons.length - 1 - engine.demonIndex)
            : 0
        }
        animEvent={engine.animEvent}
      />

      {engine.phase === 'upload' && (
        <UploadForge
          onStartQuest={engine.startQuest}
          history={engine.history}
          muted={muted}
          onToggleMute={handleToggleMute}
        />
      )}

      {engine.phase === 'prologue_cutscene' && engine.quest && (
        <PrologueOverlay
          questTitle={engine.quest.questTitle}
          beat={engine.prologueBeat}
          muted={muted}
          onToggleMute={handleToggleMute}
          onSelectBeat={engine.setPrologueBeat}
          onNextBeat={engine.advancePrologueBeat}
          onSkip={engine.skipPrologue}
        />
      )}

      {(engine.phase === 'gauntlet_battle' ||
        engine.phase === 'chapter_reset' ||
        engine.phase === 'chapter_victory' ||
        engine.phase === 'rescue_finale') &&
        engine.quest &&
        engine.currentChapter && (
          <BattleHUD
            quest={engine.quest}
            phase={engine.phase}
            chapterIndex={engine.chapterIndex}
            demonIndex={engine.demonIndex}
            currentChapter={engine.currentChapter}
            currentDemon={engine.currentDemon}
            lifelines={engine.lifelines}
            gems={engine.gems}
            bladeTier={engine.bladeTier}
            hintRevealed={engine.hintRevealed}
            feedback={engine.feedback}
            chapterResetsCount={engine.chapterResetsCount}
            totalWrongAnswers={engine.totalWrongAnswers}
            muted={muted}
            onToggleMute={handleToggleMute}
            onSubmitAnswer={engine.submitAnswer}
            onContinueAfterFeedback={engine.continueAfterFeedback}
            onRetryChapter={engine.retryChapter}
            onProceedToNextChapter={engine.proceedToNextChapter}
            onBuyHint={engine.buyHint}
            onBuyElixir={engine.buyElixir}
            onBuySunblade={engine.buySunblade}
            onReplayQuest={() => {
              if (engine.quest) engine.startQuest(engine.quest, false);
            }}
            onExitToUpload={engine.returnToUpload}
          />
        )}
    </div>
  );
}
