// The fixed sentences of the screens (NFR6.3). A note is chosen by the kind of event and is
// never built from an error message, a record name or any value another Unit sent.

import type { RelaxedAxis } from '../contracts';
import type { AskFailure } from './flow';

export const NOTES = {
  unreadable:
    'Some saved data could not be read, so starter packs are used and nothing is selected.',
  notSaved: 'That choice could not be saved, so it will not be remembered next time.',
  pickTime: 'Choose a time first, then I can pick one thing for you.',
  timerNotStarted: 'The timer could not start. Your choices are still here.',
  timerNotChanged: 'The timer could not change just now. Try again in a moment.',
  finishNotSaved: 'That finish could not be saved, so it is not counted. The timer was stopped.',
  viewMissing: 'That page is not ready yet.',
  onlyFit: 'This is the only fit right now.',
  themeNotSaved: 'That look could not be saved, so it will not be remembered next time.',
  stillNotSaved: 'That setting could not be saved, so it will not be remembered next time.',
} as const;

const AXIS_WORDS: Record<RelaxedAxis, string> = {
  mode: 'mode',
  energy: 'energy',
  time: 'time',
};

/** "Nothing fit exactly, so mode was loosened." */
export function closestFitNote(relaxed: RelaxedAxis[] | undefined): string {
  const words = (relaxed ?? []).map((axis) => AXIS_WORDS[axis]);
  if (words.length === 0) return 'Nothing fit exactly, so this is the closest.';
  const list =
    words.length === 1
      ? words[0]
      : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
  return `Nothing fit exactly, so ${list} ${words.length === 1 ? 'was' : 'were'} loosened.`;
}

export interface NoFitMessage {
  heading: string;
  text: string;
}

export function noFitMessage(reason: AskFailure): NoFitMessage {
  switch (reason) {
    case 'all-packs-off':
      return {
        heading: 'Every starter pack is off.',
        text: 'Turn one on and something will fit.',
      };
    case 'failed':
      return {
        heading: 'Nothing came up this time.',
        text: 'Please try again in a moment. Your choices are kept.',
      };
    case 'time-missing':
    case 'no-match':
      return {
        heading: 'Nothing fits those choices.',
        text: 'Try a different time, energy or mode. Your choices are kept.',
      };
  }
}
