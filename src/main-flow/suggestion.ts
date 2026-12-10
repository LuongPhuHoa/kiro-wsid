// The Suggestion step: one card, the optional reasons row and the chosen context
// (functional spec W3, W4, W5).

import { askForNext } from './ask';
import { el, kindNote, primaryButton, secondaryButton } from './controls';
import { finishAction } from './finish';
import type { AskFailure, Card, Flow, StepView } from './flow';
import {
  ENERGY_OPTIONS,
  MODE_OPTIONS,
  REASON_OPTIONS,
  TIME_OPTIONS,
  durationText,
  labelOf,
} from './labels';
import { NOTES, closestFitNote, noFitMessage } from './notes';

function contextSummary(flow: Flow): HTMLElement {
  const { time, energy, mode } = flow.choices;
  const parts = [
    time ? `Time ${labelOf(TIME_OPTIONS, time)}` : null,
    labelOf(ENERGY_OPTIONS, energy),
    labelOf(MODE_OPTIONS, mode),
  ].filter((part): part is string => part !== null);
  return el(
    'div',
    { class: 'context-summary', testid: 'context-summary' },
    el('p', {}, parts.join(' | ')),
    secondaryButton({
      label: 'Change',
      testid: 'change-button',
      onPress: () => flow.goContext(),
    }).element,
  );
}

function reasonsRow(flow: Flow, remove: () => void): HTMLElement {
  const row = el(
    'div',
    {
      class: 'reasons-row',
      role: 'group',
      'aria-labelledby': 'reasons-label',
      testid: 'reasons-row',
    },
    el('span', { class: 'row-label', id: 'reasons-label' }, 'About the last one (optional)'),
  );
  const chips = el('div', { class: 'reason-chips' });
  for (const option of REASON_OPTIONS) {
    chips.appendChild(
      secondaryButton({
        label: option.label,
        testid: `reason-${option.value}`,
        onPress: () => askForNext(flow, option.value),
      }).element,
    );
  }
  chips.appendChild(
    secondaryButton({ label: 'Skip', testid: 'reason-skip', onPress: remove }).element,
  );
  row.appendChild(chips);
  return row;
}

/** The card and what goes with it. */
export function renderSuggestion(flow: Flow, card: Card): StepView {
  const { action } = card;
  const slot = el('div', { class: 'note-slot', testid: 'note-slot' });
  const headingId = 'card-title';

  const start = primaryButton({
    label: 'Start',
    testid: 'start-button',
    onPress: async () => {
      // Open time starts a count-up (0 seconds); every other time counts down the action's length.
      const seconds = flow.choices.time === 'open' ? 0 : Math.round(action.durationMinutes * 60);
      try {
        await flow.channel.request('timer/start', {
          actionId: action.id,
          seconds,
          actionName: action.name.slice(0, 60),
          ...(action.packId ? { packId: action.packId } : {}),
        });
      } catch {
        slot.replaceChildren(kindNote({ text: NOTES.timerNotStarted, testid: 'kind-note' }));
        flow.announce(NOTES.timerNotStarted);
        return;
      }
      flow.goTimer({
        state: seconds === 0 ? 'open-ended' : 'running',
        openEnded: seconds === 0,
        actionId: action.id,
        actionName: action.name,
        packId: action.packId || undefined,
        ...(seconds === 0 ? { elapsedSeconds: 0 } : { secondsLeft: seconds }),
      });
    },
  });
  const another = secondaryButton({
    label: 'Try another',
    testid: 'try-another-button',
    onPress: () => askForNext(flow),
  });
  const done = secondaryButton({
    label: 'Done',
    testid: 'done-button',
    onPress: () => finishAction(flow, { packId: action.packId, fromTimer: false }),
  });

  const cardEl = el(
    'section',
    { class: 'card action-card', 'aria-labelledby': headingId, testid: 'action-card' },
    el('h1', { id: headingId, tabindex: -1, testid: 'step-heading' }, action.name),
    el('p', { class: 'reason', testid: 'card-reason' }, action.reason),
    el('p', { class: 'duration', testid: 'card-duration' }, durationText(action.durationMinutes)),
  );
  if (card.fit === 'only-fit') {
    cardEl.appendChild(el('p', { class: 'fit-note', testid: 'fit-note' }, NOTES.onlyFit));
  } else if (card.fit === 'closest-fit') {
    cardEl.appendChild(
      el(
        'div',
        { class: 'fit-note', testid: 'fit-note' },
        el('p', {}, closestFitNote(card.relaxed)),
        secondaryButton({
          label: 'Change context',
          testid: 'change-context-button',
          onPress: () => flow.goContext(),
        }).element,
      ),
    );
  }
  cardEl.appendChild(el('div', { class: 'actions' }, start.element, another.element, done.element));

  const element = el(
    'section',
    { class: 'step step-suggestion', 'data-step': 'suggestion' },
    cardEl,
  );
  if (card.reasonsRow) {
    const row = reasonsRow(flow, () => {
      card.reasonsRow = false;
      row.remove();
      start.element.focus();
    });
    element.appendChild(row);
  }
  element.append(contextSummary(flow), slot);
  return { element };
}

/** A kind message instead of a card. Every choice is kept. */
export function renderNoFit(flow: Flow, reason: AskFailure): StepView {
  const message = noFitMessage(reason);
  const changeContext = secondaryButton({
    label: 'Change context',
    testid: 'change-context-button',
    onPress: () => flow.goContext(),
  });
  const actions = el('div', { class: 'actions' });
  if (reason === 'all-packs-off') {
    actions.appendChild(
      el(
        'a',
        { class: 'btn btn-primary', href: '#/packs', testid: 'packs-link' },
        'Open starter packs',
      ),
    );
  }
  actions.appendChild(changeContext.element);
  const element = el(
    'section',
    { class: 'step step-suggestion step-nofit', 'data-step': 'suggestion' },
    el(
      'div',
      { class: 'card empty-card', testid: 'empty-card' },
      el('h1', { tabindex: -1, testid: 'step-heading' }, message.heading),
      el('p', { class: 'reason', testid: 'empty-message' }, message.text),
      actions,
    ),
    contextSummary(flow),
  );
  flow.announce(message.heading);
  return { element };
}
