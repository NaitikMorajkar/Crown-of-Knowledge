export type BiomeType = 'forest' | 'bridge' | 'citadel';

export interface DemonEncounter {
  id: string;
  name: string;
  role: string;
  sourceRef: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  hint: string;
  passLine: string;
}

export interface StoryChapter {
  chapterNumber: number;
  sageTitle: string;
  biome: BiomeType;
  sageBlessingText: string;
  sourceRange: string;
  rewardGems: number;
  demons: DemonEncounter[];
}

export interface QuestData {
  questTitle: string;
  documentName: string;
  totalSourceUnits: number;
  chapters: StoryChapter[];
}

export interface ParsedUnit {
  label: string;
  text: string;
}

export interface ParsedSection {
  sectionIndex: number;
  label: string;
  units: ParsedUnit[];
}

export interface ParsedDocumentResult {
  fileName: string;
  fileType: 'pdf' | 'docx' | 'pptx' | 'txt';
  totalUnits: number;
  sections: ParsedSection[];
}

export type GamePhase =
  | 'upload'
  | 'prologue_cutscene'
  | 'gauntlet_battle'
  | 'chapter_reset'
  | 'chapter_victory'
  | 'rescue_finale';

export type PrologueBeat = 1 | 2 | 3 | 4;

export type BattleAnimEvent =
  | { type: 'idle'; seq: number }
  | { type: 'king_slash'; seq: number }
  | { type: 'demon_counter'; seq: number }
  | { type: 'chapter_clear'; seq: number }
  | { type: 'sunblade_upgrade'; seq: number };
