export type Lang = 'th' | 'en';

export const CATEGORIES = ['general', 'history', 'geography', 'science', 'technology', 'sports', 'entertainment', 'food', 'lifestyle', 'business', 'art'] as const;
export type Category = (typeof CATEGORIES)[number];
export type CategoryChoice = Category | 'random';

export const DIFFICULTIES = ['easy', 'normal', 'hard', 'expert'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export type DifficultyChoice = Difficulty | 'mixed';

/** Where a question came from. `bank` = the built-in fallback bank, never presented as AI. */
export type Origin = 'ai' | 'bank' | 'custom';

export interface Question {
  text: string;
  answer: number;
  unit: string;
  category: Category | null;
  difficulty: Difficulty | null;
  explanation: string;
  source: string;
  integerOnly: boolean;
}
export interface RoundQuestion extends Question {
  origin: Origin;
  /** Set when an AI attempt failed and the bank was used instead. */
  fallbackReason?: 'not_configured' | 'unavailable';
}
export interface LibraryQuestion extends Question {
  id: string;
  tags: string[];
  createdAt: number;
}

export type QuestionMode = 'ai' | 'custom' | 'mixed';
export interface Settings {
  rounds: number;
  mode: QuestionMode;
  language: Lang;
  category: CategoryChoice;
  difficulty: DifficultyChoice;
  allowSelfBet: boolean;
  publicBets: boolean;
  guessSeconds: number;
  betSeconds: number;
}
export const DEFAULT_SETTINGS: Settings = {
  rounds: 6, mode: 'ai', language: 'en', category: 'random', difficulty: 'mixed',
  allowSelfBet: true, publicBets: false, guessSeconds: 0, betSeconds: 0,
};

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;
export const MAX_ROUNDS = 50;
export const MARKERS = 2;
/** How long the estimates stay on show before betting opens by itself. */
export const REVEAL_MS = 8_000;
/** How long locked bets stay on show before the answer is revealed by itself. */
export const SHOWDOWN_MS = 20_000;
export const NAME_MAX = 20;
export const ROUND_OPTIONS = [4, 6, 8, 10, 12, 15, 20];
export const TIMER_OPTIONS = [0, 30, 60, 90, 120, 180];

export type Phase = 'lobby' | 'prepare' | 'guessing' | 'reveal' | 'betting' | 'showdown' | 'results' | 'final';

/** Betting slot id. ALL TOO HIGH is `low` because it sits below every estimate. */
export const ALL_TOO_HIGH = 'low';
export type SlotId = string;
export interface Slot {
  id: SlotId;
  value: number | null;
  playerIds: string[];
}

export interface PlayerScore {
  markersPlaced: number;
  markersWon: number;
  betPoints: number;
  ownerBonus: number;
  exactBonus: number;
  total: number;
}
export interface RoundResult {
  round: number;
  setterId: string;
  question: RoundQuestion;
  slots: Slot[];
  bets: Record<string, SlotId[]>;
  autoLocked: string[];
  /** null when nobody submitted an estimate: the round is void. */
  winningSlot: SlotId | null;
  scores: Record<string, PlayerScore>;
}

export interface PublicPlayer {
  id: string;
  name: string;
  color: number;
  ready: boolean;
  connected: boolean;
  isHost: boolean;
  /** Part of the game being played (late joiners watch until the next game). */
  inGame: boolean;
  left: boolean;
  score: number;
}
export interface PlayerStats {
  playerId: string;
  name: string;
  rank: number;
  total: number;
  perRound: number[];
  winningEstimates: number;
  exactAnswers: number;
  markersPlaced: number;
  markersWon: number;
}
export interface GameRecord {
  endedAt: number;
  rounds: number;
  standings: PlayerStats[];
}

export type PublicQuestion = Pick<Question, 'text' | 'unit' | 'category' | 'difficulty' | 'integerOnly'> & { origin: Origin };

/** What one particular player is allowed to know. Built on the server only. */
export interface RoomView {
  rev: number;
  code: string;
  now: number;
  you: string;
  phase: Phase;
  settings: Settings;
  players: PublicPlayer[];
  /** Setter for each round (preview in the lobby, real schedule in a game). */
  rotation: string[];
  aiAvailable: boolean;
  round: number;
  setterId: string | null;
  deadline: number | null;
  question: PublicQuestion | null;
  /** Present only for the setter before the results. */
  secret: RoundQuestion | null;
  generating: boolean;
  eligible: string[];
  locked: string[];
  myGuess: number | null;
  slots: Slot[] | null;
  autoLocked: string[];
  myBets: SlotId[];
  /** Only when public betting is on, or once every bet is locked. */
  bets: Record<string, SlotId[]> | null;
  result: RoundResult | null;
  standings: PlayerStats[] | null;
  history: GameRecord[];
}

export interface ClientRequest { id: number; type: string; payload?: unknown }
export type ServerMessage =
  | { type: 'reply'; id: number; ok: true; data?: unknown }
  | { type: 'reply'; id: number; ok: false; error: string }
  | { type: 'state'; state: RoomView }
  | { type: 'closed'; reason: 'expired' | 'removed' };
