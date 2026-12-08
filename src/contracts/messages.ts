// C2 and C3: message topics and their payloads.

export type TimeChoice = '5' | '15' | '30' | '60' | 'open';
export type EnergyChoice = 'low' | 'medium' | 'high';
export type ModeChoice = 'focus' | 'unwind' | 'bored' | 'change-of-pace';
export type KindChoice = 'all' | 'eat' | 'watch' | 'play';
export type FitKind = 'exact' | 'only-fit' | 'closest-fit';
export type RelaxedAxis = 'mode' | 'energy' | 'time';
export type ReasonChip = 'too-tired' | 'not-in-the-mood' | 'not-possible-now';
export type TimerState = 'running' | 'paused' | 'ended' | 'open-ended' | 'stopped';

export interface SuggestedAction {
  id: string;
  name: string;
  durationMinutes: number;
  reason: string;
  packId: string;
}

export interface Topics {
  // C2 core logic
  'suggestion/request': {
    request: { time: TimeChoice; energy: EnergyChoice; mode: ModeChoice; kind?: KindChoice };
    reply: { action: SuggestedAction; fit: FitKind; relaxed?: RelaxedAxis[] };
  };
  'suggestion/next': {
    request: { reasonChip?: ReasonChip };
    reply: { action: SuggestedAction; fit: FitKind; relaxed?: RelaxedAxis[] };
  };
  'preferences/get': {
    request: Record<string, never>;
    reply: Record<string, unknown>;
  };
  'preferences/changed': { notice: { key: string } };
  'library/personal-action/save': {
    request: {
      name: string;
      durationMinutes: number;
      energy: EnergyChoice;
      modes?: string[];
    };
    reply: { id: string };
  };
  // C3 timer and history
  'timer/start': {
    request: { actionId: string; seconds: number };
    reply: { state: TimerState };
  };
  'timer/control': {
    request: { command: 'pause' | 'resume' | 'stop' | 'extend' };
    reply: { state: TimerState };
  };
  'timer/state': { notice: { state: TimerState; secondsLeft?: number; elapsedSeconds?: number } };
  'history/record': {
    request: { finishedAt: string; packId?: string };
    reply: { saved: boolean };
  };
  'insights/request': {
    request: Record<string, never>;
    reply: { mostFinishedTimeOfDay?: string; mostFinishedPackId?: string; hasData: boolean };
  };
}

export type TopicName = keyof Topics;
