// The Done step (functional spec W7).

import { askForSuggestion } from './ask';
import { el, primaryButton, secondaryButton, statusNote } from './controls';
import type { Flow, StepView } from './flow';
import { NOTES } from './notes';

/** A short warm heading, one quiet line, and Another one or Rest. No streak, score or counter. */
export function renderDone(flow: Flow, finishNotSaved: boolean): StepView {
  const another = primaryButton({
    label: 'Another one',
    testid: 'another-one-button',
    onPress: () => askForSuggestion(flow),
  });
  const rest = secondaryButton({
    label: 'Rest',
    testid: 'rest-button',
    onPress: () => flow.goContext(),
  });
  const element = el(
    'section',
    { class: 'step step-done', 'data-step': 'done' },
    // The one dealt moment of the app: a soft ring blooms behind the heading, once.
    el('span', { class: 'done-bloom', 'aria-hidden': 'true' }),
    el('h1', { tabindex: -1, testid: 'step-heading' }, 'Nicely done.'),
    el('p', { class: 'quiet-line', testid: 'done-line' }, 'A quiet moment. Nothing to count.'),
  );
  if (finishNotSaved) {
    element.appendChild(statusNote(NOTES.finishNotSaved, 'status-note'));
    flow.announce(NOTES.finishNotSaved);
  }
  element.appendChild(el('div', { class: 'actions' }, another.element, rest.element));
  return { element };
}
