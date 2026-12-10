// The Timer step: the ring, the still control and the buttons (functional spec W5, W6, W10).
// The step shows the numbers of `timer/tick` and `timer/state` and keeps no clock of its own.

import { NoActiveSessionError } from '../contracts';
import { el, kindNote, primaryButton, secondaryButton } from './controls';
import { finishAction } from './finish';
import type { Flow, LiveTimer, StepView } from './flow';
import { NOTES } from './notes';
import { createRing, type RingState } from './timer-ring';

type Phase = 'running' | 'paused' | 'ended';

const phaseOf = (live: LiveTimer): Phase =>
  live.state === 'paused' ? 'paused' : live.state === 'ended' ? 'ended' : 'running';

export function renderTimer(flow: Flow, initial: LiveTimer): StepView {
  const name = initial.actionName ?? flow.card?.action.name ?? 'Your timer';
  let phase = phaseOf(initial);
  let openEnded = initial.openEnded ?? initial.state === 'open-ended';
  let packId = initial.packId ?? flow.card?.action.packId ?? '';
  const ring = createRing();
  const slot = el('div', { class: 'note-slot', testid: 'note-slot' });

  /** A press that the timer could not follow: back to Context when no timer is left. */
  const control = async (command: 'pause' | 'resume' | 'stop' | 'extend'): Promise<boolean> => {
    try {
      await flow.channel.request('timer/control', { command });
      return true;
    } catch (error) {
      if (error instanceof NoActiveSessionError) {
        flow.goContext();
      } else {
        slot.replaceChildren(kindNote({ text: NOTES.timerNotChanged, testid: 'kind-note' }));
        flow.announce(NOTES.timerNotChanged);
      }
      return false;
    }
  };

  // One element is Pause and then Resume, so focus stays on it (the focus table).
  const pause = primaryButton({
    label: 'Pause',
    testid: 'pause-button',
    onPress: async () => {
      await control(phase === 'paused' ? 'resume' : 'pause');
    },
  });
  const done = secondaryButton({
    label: 'Done',
    testid: 'done-button',
    onPress: () => finishAction(flow, { packId, fromTimer: true }),
  });
  const stop = secondaryButton({
    label: 'Stop',
    testid: 'stop-button',
    onPress: async () => {
      if (!(await control('stop'))) return;
      // Stop returns to the same card; after a reload the card is not kept, so Context is shown.
      if (flow.card) flow.goSuggestion({ ...flow.card, reasonsRow: false }, false);
      else flow.goContext({ moment: 'stop' });
    },
  });
  const extend = secondaryButton({
    label: '5 more minutes',
    testid: 'extend-button',
    onPress: async () => {
      await control('extend');
    },
  });

  const still = el(
    'button',
    {
      type: 'button',
      class: 'still-control',
      'aria-label': 'Stop the gentle movement',
      'aria-pressed': flow.isStill() ? 'true' : 'false',
      testid: 'still-control',
    },
    el('span', { class: 'still-dot', 'aria-hidden': 'true' }),
  );
  still.addEventListener('click', () => {
    flow.setStill(!flow.isStill());
    still.setAttribute('aria-pressed', flow.isStill() ? 'true' : 'false');
  });

  const paint = (live: LiveTimer): void => {
    phase = phaseOf(live);
    openEnded = live.openEnded ?? live.state === 'open-ended';
    const shown: RingState = phase === 'running' ? (openEnded ? 'open-ended' : 'running') : phase;
    ring.setState(shown);
    const seconds = openEnded ? live.elapsedSeconds : live.secondsLeft;
    if (seconds !== undefined) ring.setSeconds(seconds);
    else if (phase === 'ended') ring.setSeconds(0);
    ring.setStatus(phase === 'paused' ? 'paused' : phase === 'ended' ? 'Time is up.' : '');
    const ended = phase === 'ended';
    pause.element.hidden = ended;
    stop.element.hidden = ended;
    extend.element.hidden = !ended;
    pause.setLabel(phase === 'paused' ? 'Resume' : 'Pause');
    pause.element.setAttribute(
      'data-testid',
      phase === 'paused' ? 'resume-button' : 'pause-button',
    );
    if (live.packId !== undefined) packId = live.packId;
  };

  const update = (live: LiveTimer): void => {
    const before = phase;
    paint(live);
    if (before === phase) return;
    // Announce only a pause, a resume and the end, never the seconds (AC4.1.3).
    if (phase === 'paused') flow.announce('Paused');
    else if (phase === 'ended') {
      flow.announce('Time is up');
      flow.focusMoment('ended');
    } else if (before === 'ended') flow.focusMoment('extended');
    else flow.announce('Resumed');
  };

  paint(initial);
  const element = el(
    'section',
    { class: 'step step-timer', 'data-step': 'timer' },
    el('span', { class: 'ambient ambient-a', 'aria-hidden': 'true' }),
    el('span', { class: 'ambient ambient-b', 'aria-hidden': 'true' }),
    el('h1', { tabindex: -1, testid: 'step-heading' }, name),
    el('div', { class: 'timer-card' }, still, ring.element),
    el('div', { class: 'actions' }, pause.element, done.element, stop.element, extend.element),
    slot,
  );
  return { element, update };
}
