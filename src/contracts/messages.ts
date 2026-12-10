// C2 and C3: message topics and their payloads.

export type TimeChoice = '5' | '15' | '30' | '60' | 'open';
export type EnergyChoice = 'low' | 'medium' | 'high';
export type ModeChoice = 'focus' | 'unwind' | 'bored' | 'change-of-pace';
export type KindChoice = 'all' | 'eat' | 'watch' | 'play';
export type FitKind = 'exact' | 'only-fit' | 'closest-fit';
export type RelaxedAxis = 'mode' | 'energy' | 'time';
export type ReasonChip = 'too-tired' | 'not-in-the-mood' | 'not-possible-now';
export type TimerState = 'running' | 'paused' | 'ended' | 'open-ended' | 'stopped';

export type ActionKind = 'eat' | 'watch' | 'play' | 'none';
export type ThemeOverride = 'device' | 'light' | 'dark';
export type UnreadableRecord =
  'preferences' | 'personal-actions' | 'active-session' | 'completion-records';
/** The four parts of the person's own day (BR6.2 of u3-timer-and-history). */
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

/** The timer as `timer/get` replies. The timer fields are present only when `active` is true. */
export interface TimerGetReply {
  active: boolean;
  state?: TimerState;
  openEnded?: boolean;
  actionId?: string;
  actionName?: string;
  /** Empty or absent for the person's own action. */
  packId?: string;
  /** A countdown only. */
  secondsLeft?: number;
  /** An open-ended timer only. */
  elapsedSeconds?: number;
  /** Record names that could not be read when loaded. Named once, then empty again. */
  unreadable: UnreadableRecord[];
}

/** What a `timer/state` notice carries. Numbers and plain values only; never display text. */
export interface TimerStateNotice {
  state: TimerState;
  openEnded?: boolean;
  actionId?: string;
  actionName?: string;
  packId?: string;
  secondsLeft?: number;
  elapsedSeconds?: number;
}

/** What a `timer/tick` notice carries once a second while a timer runs. Numbers only. */
export interface TimerTickNotice {
  state: TimerState;
  openEnded: boolean;
  secondsLeft?: number;
  elapsedSeconds?: number;
}

export interface SuggestedAction {
  id: string;
  name: string;
  durationMinutes: number;
  reason: string;
  /** Empty text for a personal action, which belongs to no pack. */
  packId: string;
}

/** One action as the library lists it. Display text only: show it as text, never as markup. */
export interface ActionItem {
  id: string;
  name: string;
  durationMinutes: number;
  energy: EnergyChoice;
  /** Empty for a personal action that fits every mode. */
  modes: ModeChoice[];
  kind: ActionKind;
  reason: string;
  packId?: string;
}

export interface PackSummary {
  id: string;
  name: string;
  actionCount: number;
}

/** The whole saved preferences, as `preferences/get` and `preferences/set` reply. */
export interface PreferencesReply {
  context: { time?: TimeChoice; energy: EnergyChoice; mode: ModeChoice };
  packs: { packId: string; on: boolean }[];
  kind: { kind: KindChoice };
  theme: { themeOverride: ThemeOverride; stillMotion: boolean };
  /** Record names that could not be read when loaded. Named once, then empty again. */
  unreadable: UnreadableRecord[];
}

/** One change to one preference. The notice key is `time`, `energy`, `mode`, `pack`, `kind`, `themeOverride` or `stillMotion`. */
export type PreferenceChange =
  | { key: 'time'; value: TimeChoice }
  | { key: 'energy'; value: EnergyChoice }
  | { key: 'mode'; value: ModeChoice }
  | { key: 'pack'; packId: string; on: boolean }
  | { key: 'kind'; value: KindChoice }
  | { key: 'themeOverride'; value: ThemeOverride }
  | { key: 'stillMotion'; value: boolean };

export interface PersonalActionFields {
  name: string;
  durationMinutes: number;
  energy: EnergyChoice;
  modes?: string[];
  kind?: ActionKind;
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
    reply: PreferencesReply;
  };
  'preferences/set': {
    request: PreferenceChange;
    reply: PreferencesReply;
  };
  'preferences/changed': { notice: { key: string } };
  'library/packs/list': {
    request: Record<string, never>;
    reply: { packs: PackSummary[] };
  };
  'library/personal-action/save': {
    request: PersonalActionFields;
    reply: { id: string };
  };
  'library/personal-action/list': {
    request: Record<string, never>;
    reply: { actions: ActionItem[]; unreadable: UnreadableRecord[] };
  };
  'library/personal-action/update': {
    request: { id: string } & Partial<PersonalActionFields>;
    reply: { id: string };
  };
  'library/personal-action/delete': {
    request: { id: string };
    reply: { removed: boolean };
  };
  'library/personal-action/changed': {
    notice: { id: string; change: 'added' | 'updated' | 'deleted' };
  };
  // C3 timer and history
  'timer/start': {
    /** `seconds` is a whole number from 0 (open-ended) to 14400. */
    request: { actionId: string; seconds: number; actionName?: string; packId?: string };
    reply: { state: TimerState };
  };
  'timer/control': {
    request: { command: 'pause' | 'resume' | 'stop' | 'extend' };
    reply: { state: TimerState };
  };
  /** The first call of a visit restores the saved timer; one `timer/state` notice follows its reply. */
  'timer/get': {
    request: Record<string, never>;
    reply: TimerGetReply;
  };
  'timer/state': { notice: TimerStateNotice };
  'timer/tick': { notice: TimerTickNotice };
  'history/record': {
    request: { finishedAt: string; packId?: string };
    reply: { saved: boolean; id: string };
  };
  'insights/request': {
    request: Record<string, never>;
    reply: {
      hasData: boolean;
      mostFinishedTimeOfDay?: TimeOfDay;
      /** A pack id, or the fixed value `my-actions` for the person's own actions. */
      mostFinishedPackId?: string;
      unreadable: UnreadableRecord[];
    };
  };
}

export type TopicName = keyof Topics;
