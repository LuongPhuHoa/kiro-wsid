// The shared controls of contract C4: ChoiceChipGroup, SwitchControl, PrimaryButton,
// SecondaryButton, KindNote and StatusNote. Plain functions that return elements.

import { el, setText } from './dom';

// ---- ChoiceChipGroup --------------------------------------------------------------------

export interface ChipOption<T extends string> {
  value: T;
  label: string;
}

export interface ChipGroupProps<T extends string> {
  /** Used for the row's test ids: `<name>-row` and `<name>-chip-<value>`. */
  name: string;
  /** The visible row label (Time, Energy, Mode). */
  label: string;
  options: ChipOption<T>[];
  value?: T;
  onChange: (value: T) => void;
}

export interface ChipGroup<T extends string> {
  element: HTMLElement;
  getValue(): T | undefined;
  setValue(value: T | undefined): void;
}

/** A radio group: one tab stop, arrow keys inside it, and a check mark on the chosen chip. */
export function chipGroup<T extends string>(props: ChipGroupProps<T>): ChipGroup<T> {
  const { options } = props;
  let value = props.value;
  const labelId = `${props.name}-label`;
  const radios = new Map<T, HTMLButtonElement>();
  const group = el('div', { class: 'chips', role: 'radiogroup', 'aria-labelledby': labelId });

  const paint = (): void => {
    const stop = value ?? options[0]?.value;
    for (const [optionValue, radio] of radios) {
      radio.setAttribute('aria-checked', optionValue === value ? 'true' : 'false');
      radio.tabIndex = optionValue === stop ? 0 : -1;
    }
  };

  const choose = (next: T, moveFocus: boolean): void => {
    const changed = next !== value;
    value = next;
    paint();
    if (moveFocus) radios.get(next)?.focus();
    if (changed) props.onChange(next);
  };

  options.forEach((option, index) => {
    const radio = el(
      'button',
      {
        type: 'button',
        class: 'chip',
        role: 'radio',
        testid: `${props.name}-chip-${option.value}`,
      },
      el('span', { class: 'chip-mark', 'aria-hidden': 'true' }, '\u2713'),
      el('span', { class: 'chip-text' }, option.label),
    );
    radio.addEventListener('click', () => choose(option.value, false));
    radio.addEventListener('keydown', (event) => {
      const last = options.length - 1;
      let target: number | undefined;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        target = index === last ? 0 : index + 1;
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        target = index === 0 ? last : index - 1;
      } else if (event.key === 'Home') {
        target = 0;
      } else if (event.key === 'End') {
        target = last;
      }
      if (target === undefined) return;
      event.preventDefault();
      choose(options[target].value, true);
    });
    radios.set(option.value, radio);
    group.appendChild(radio);
  });
  paint();

  const element = el(
    'div',
    { class: 'chip-row', testid: `${props.name}-row` },
    el('span', { class: 'row-label', id: labelId }, props.label),
    group,
  );
  return {
    element,
    getValue: () => value,
    setValue: (next) => {
      value = next;
      paint();
    },
  };
}

// ---- Buttons ----------------------------------------------------------------------------

export interface ButtonProps {
  label: string;
  testid: string;
  /** May return a promise: the button is busy until it settles and ignores presses meanwhile. */
  onPress: () => void | Promise<void>;
  /** The quiet look. Stays focusable and still reports the press. */
  quiet?: boolean;
  /** Said to assistive technology while the button is quiet. */
  quietReason?: string;
}

export interface Button {
  element: HTMLButtonElement;
  setLabel(label: string): void;
  setBusy(busy: boolean): void;
  setQuiet(quiet: boolean): void;
}

function makeButton(variant: 'primary' | 'secondary', props: ButtonProps): Button {
  let label = props.label;
  let quiet = props.quiet === true;
  let busy = false;
  const element = el(
    'button',
    { type: 'button', class: `btn btn-${variant}`, testid: props.testid },
    label,
  );

  const paint = (): void => {
    element.classList.toggle('is-quiet', quiet);
    element.classList.toggle('is-busy', busy);
    if (quiet || busy) element.setAttribute('aria-disabled', 'true');
    else element.removeAttribute('aria-disabled');
    if (busy) element.setAttribute('aria-busy', 'true');
    else element.removeAttribute('aria-busy');
    if (quiet && props.quietReason) {
      element.setAttribute('aria-label', `${label}. ${props.quietReason}`);
    } else {
      element.removeAttribute('aria-label');
    }
  };

  const button: Button = {
    element,
    setLabel: (next) => {
      label = next;
      setText(element, next);
      paint();
    },
    setBusy: (next) => {
      busy = next;
      paint();
    },
    setQuiet: (next) => {
      quiet = next;
      paint();
    },
  };

  element.addEventListener('click', () => {
    if (busy) return;
    button.setBusy(true);
    let result: void | Promise<void>;
    try {
      result = props.onPress();
    } catch (error) {
      button.setBusy(false);
      throw error;
    }
    if (result && typeof (result as Promise<void>).then === 'function') {
      void (result as Promise<void>).then(
        () => button.setBusy(false),
        () => button.setBusy(false),
      );
    } else {
      button.setBusy(false);
    }
  });
  paint();
  return button;
}

/** The one filled button of a step. */
export function primaryButton(props: ButtonProps): Button {
  return makeButton('primary', props);
}

/** The outlined button. */
export function secondaryButton(props: ButtonProps): Button {
  return makeButton('secondary', props);
}

// ---- SwitchControl ----------------------------------------------------------------------

export interface SwitchProps {
  label: string;
  testid: string;
  on: boolean;
  onChange: (on: boolean) => void;
}

export interface SwitchControl {
  element: HTMLButtonElement;
  setOn(on: boolean): void;
}

/** An on or off switch. A button with the switch role, so Space and Enter toggle it. */
export function switchControl(props: SwitchProps): SwitchControl {
  let on = props.on;
  const element = el(
    'button',
    { type: 'button', class: 'switch', role: 'switch', testid: props.testid },
    el('span', { class: 'switch-label' }, props.label),
    el(
      'span',
      { class: 'switch-track', 'aria-hidden': 'true' },
      el('span', { class: 'switch-knob' }),
    ),
  );
  const paint = (): void => element.setAttribute('aria-checked', on ? 'true' : 'false');
  element.addEventListener('click', () => {
    on = !on;
    paint();
    props.onChange(on);
  });
  paint();
  return {
    element,
    setOn: (next) => {
      on = next;
      paint();
    },
  };
}

// ---- Notes ------------------------------------------------------------------------------

export interface KindNoteProps {
  text: string;
  testid: string;
  action?: { label: string; testid: string; onPress: () => void };
}

/** One short kind sentence, with an optional action. */
export function kindNote(props: KindNoteProps): HTMLElement {
  const note = el(
    'div',
    { class: 'note kind-note', testid: props.testid },
    el('p', {}, props.text),
  );
  if (props.action) {
    const { label, testid, onPress } = props.action;
    note.appendChild(secondaryButton({ label, testid, onPress }).element);
  }
  return note;
}

/** A plain sentence about something that did not work. Announced by the frame, not by itself. */
export function statusNote(text: string, testid: string): HTMLElement {
  return el('p', { class: 'note status-note', testid }, text);
}
