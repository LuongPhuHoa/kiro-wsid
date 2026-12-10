// What the steps know about the frame. The frame (src/app) implements `Flow`; the steps only
// call it. Steps never call one another and never import the logic Units (NFR6.1).

import type {
  EnergyChoice,
  FitKind,
  MessageChannel,
  ModeChoice,
  NoFitReason,
  RelaxedAxis,
  SuggestedAction,
  TimeChoice,
  TimerState,
} from '../contracts';

/** The three saved choices of the Context step. A first visit has no time. */
export interface Choices {
  time?: TimeChoice;
  energy: EnergyChoice;
  mode: ModeChoice;
}

/** The action on screen. Kept in memory only. */
export interface Card {
  action: SuggestedAction;
  fit: FitKind;
  relaxed?: RelaxedAxis[];
  /** True right after Try another: the optional reasons row is shown under the card. */
  reasonsRow: boolean;
}

/** Why no card is shown. `failed` is an unexpected error, never an error message. */
export type AskFailure = NoFitReason | 'failed';

/** The numbers and plain values of a `timer/state` or `timer/tick` notice or a `timer/get` reply. */
export interface LiveTimer {
  state: TimerState;
  openEnded?: boolean;
  actionId?: string;
  actionName?: string;
  packId?: string;
  secondsLeft?: number;
  elapsedSeconds?: number;
}

/** The moments of the focus table (functional spec W11). The frame holds the table. */
export type FocusMoment =
  'open' | 'context' | 'suggestion' | 'timer' | 'ended' | 'extended' | 'stop' | 'done';

export interface StepView {
  element: HTMLElement;
  /** Only the Timer step: a tick or a state notice arrived. */
  update?: (live: LiveTimer) => void;
  dispose?: () => void;
}

export interface ContextOptions {
  /** Show the note that saved data could not be read (once). */
  unreadable?: boolean;
  /** Show the kind note that a time is needed first. */
  pickTime?: boolean;
  /** The heading arrives line by line (the load entrance, once per page load). */
  entrance?: boolean;
  /** Where focus lands. The default is the first time chip. */
  moment?: FocusMoment;
}

/** Sends the newest reply only: an older reply that arrives later is dropped. */
export interface Latest {
  /** Start a request. The returned function says whether it is still the newest. */
  begin(): () => boolean;
  /** Make every request in flight stale (a step changed). */
  invalidate(): void;
}

export interface Flow {
  readonly channel: MessageChannel;
  readonly now: () => number;
  readonly latest: Latest;
  /** The current choices. A step changes them at once and then saves them. */
  choices: Choices;
  /** The action on screen, or none (after a reload). */
  card: Card | null;
  /** True while the gentle movement is stopped, by the person or by the device. */
  isStill(): boolean;
  setStill(still: boolean): void;
  announce(text: string): void;
  /** Move focus to the target of one moment of the focus table, when the main screen shows. */
  focusMoment(moment: FocusMoment): void;
  mount(view: StepView, moment: FocusMoment): void;
  goContext(options?: ContextOptions): void;
  goSuggestion(card: Card, announce?: boolean): void;
  goNoFit(reason: AskFailure): void;
  goTimer(live: LiveTimer, moment?: FocusMoment): void;
  goDone(finishNotSaved?: boolean): void;
}
