// The Context step: three rows of choice chips and the main button (functional spec W2, W3).

import type { PreferenceChange } from '../contracts';
import { askForSuggestion } from './ask';
import { chipGroup, el, kindNote, primaryButton, statusNote } from './controls';
import type { ContextOptions, Flow, StepView } from './flow';
import { ENERGY_OPTIONS, MODE_OPTIONS, TIME_OPTIONS } from './labels';
import { NOTES } from './notes';

const LINES = ['How much time and energy', 'do you have right now?'];

export function renderContext(flow: Flow, options: ContextOptions = {}): StepView {
  const slot = el('div', { class: 'note-slot', testid: 'note-slot' });
  const show = (note: HTMLElement, text: string): void => {
    slot.replaceChildren(note);
    flow.announce(text);
  };

  const save = (change: PreferenceChange): void => {
    flow.channel.request('preferences/set', change).catch(() => {
      show(statusNote(NOTES.notSaved, 'status-note'), NOTES.notSaved);
    });
  };

  const main = primaryButton({
    label: 'Show me one thing',
    testid: 'main-button',
    quiet: flow.choices.time === undefined,
    quietReason: 'Choose a time first',
    onPress: async () => {
      if (flow.choices.time === undefined) {
        show(kindNote({ text: NOTES.pickTime, testid: 'kind-note' }), NOTES.pickTime);
        return;
      }
      await askForSuggestion(flow);
    },
  });

  const time = chipGroup({
    name: 'time',
    label: 'Time',
    options: TIME_OPTIONS,
    value: flow.choices.time,
    onChange: (value) => {
      flow.choices.time = value;
      main.setQuiet(false);
      slot.replaceChildren();
      save({ key: 'time', value });
    },
  });
  const energy = chipGroup({
    name: 'energy',
    label: 'Energy',
    options: ENERGY_OPTIONS,
    value: flow.choices.energy,
    onChange: (value) => {
      flow.choices.energy = value;
      save({ key: 'energy', value });
    },
  });
  const mode = chipGroup({
    name: 'mode',
    label: 'Mode',
    options: MODE_OPTIONS,
    value: flow.choices.mode,
    onChange: (value) => {
      flow.choices.mode = value;
      save({ key: 'mode', value });
    },
  });

  // The question arrives line by line on load only (the entrance); later it is just the heading.
  const heading = el(
    'h1',
    {
      tabindex: -1,
      testid: 'step-heading',
      class: options.entrance ? 'entrance-heading' : undefined,
    },
    ...LINES.flatMap((line, index) => [
      index > 0 ? ' ' : null,
      el('span', { class: 'line' }, line),
    ]),
  );

  const element = el('section', { class: 'step step-context', 'data-step': 'context' }, heading);
  if (options.unreadable) {
    element.appendChild(statusNote(NOTES.unreadable, 'status-note'));
    flow.announce(NOTES.unreadable);
  }
  element.append(
    el(
      'div',
      { class: `rows${options.entrance ? ' entrance-rows' : ''}` },
      time.element,
      energy.element,
      mode.element,
    ),
    el('div', { class: `actions${options.entrance ? ' entrance-rows' : ''}` }, main.element),
    slot,
  );
  if (options.pickTime)
    show(kindNote({ text: NOTES.pickTime, testid: 'kind-note' }), NOTES.pickTime);
  return { element };
}
