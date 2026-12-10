// The add and edit form of the My actions view (functional spec W6): Name, Duration in minutes and
// Energy, with Moods and Kind under a "More options" disclosure that is closed by default and open
// for an edited action that has them. Errors sit under their field and are tied to it with
// aria-describedby. What was typed is kept until a save succeeds or Cancel is pressed.

import type {
  ActionItem,
  ActionKind,
  EnergyChoice,
  ModeChoice,
  PersonalActionFields,
} from '../contracts';
import {
  chipGroup,
  el,
  primaryButton,
  secondaryButton,
  statusNote,
  type ChipOption,
} from '../main-flow/controls';
import {
  checkAction,
  errorsFromFields,
  FIELD_ORDER,
  type FieldErrors,
  type FieldKey,
} from './check';
import { ACTION_NOTES } from './notes';

export type SaveOutcome =
  | { ok: true }
  | { ok: false; /** Fields u2-core-logic refused. */ fields?: string[]; note?: string };

export interface FormProps {
  /** The action being edited; absent when adding. */
  initial?: ActionItem;
  /** Sends the checked fields. Resolves when the reply is in; the form is busy meanwhile. */
  onSave: (fields: PersonalActionFields) => Promise<SaveOutcome>;
  onCancel: () => void;
}

export interface ActionForm {
  element: HTMLElement;
  /** Move focus to the Name field. */
  focusName(): void;
}

const ENERGY_OPTIONS: ChipOption<EnergyChoice>[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const MOODS: { value: ModeChoice; label: string }[] = [
  { value: 'focus', label: 'Focus' },
  { value: 'unwind', label: 'Unwind' },
  { value: 'bored', label: 'Bored' },
  { value: 'change-of-pace', label: 'Change of pace' },
];

const KINDS: { value: ActionKind; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'eat', label: 'Eat' },
  { value: 'watch', label: 'Watch' },
  { value: 'play', label: 'Play' },
];

export function createActionForm(props: FormProps): ActionForm {
  const { initial } = props;

  // ---- fields ----------------------------------------------------------------------
  const nameInput = el('input', {
    type: 'text',
    id: 'af-name',
    class: 'field-input',
    autocomplete: 'off',
    testid: 'action-name',
  });
  nameInput.value = initial?.name ?? '';
  const durationInput = el('input', {
    type: 'text',
    id: 'af-duration',
    class: 'field-input field-input-short',
    inputmode: 'numeric',
    autocomplete: 'off',
    testid: 'action-duration',
  });
  durationInput.value = initial ? String(initial.durationMinutes) : '';

  const energy = chipGroup<EnergyChoice>({
    name: 'energy',
    label: 'Energy',
    options: ENERGY_OPTIONS,
    value: initial?.energy ?? 'medium',
    onChange: () => undefined,
  });
  // The chip group names its label after its test id; give this copy its own id so the page keeps
  // one element per id.
  const energyLabel = energy.element.querySelector<HTMLElement>('.row-label');
  const energyGroup = energy.element.querySelector<HTMLElement>('[role="radiogroup"]');
  if (energyLabel && energyGroup) {
    energyLabel.id = 'af-energy-label';
    energyGroup.setAttribute('aria-labelledby', 'af-energy-label');
  }

  const errorEls: Record<FieldKey, HTMLElement> = {
    name: el('p', {
      class: 'field-error',
      id: 'af-name-error',
      hidden: true,
      testid: 'error-name',
    }),
    durationMinutes: el('p', {
      class: 'field-error',
      id: 'af-duration-error',
      hidden: true,
      testid: 'error-duration',
    }),
    energy: el('p', {
      class: 'field-error',
      id: 'af-energy-error',
      hidden: true,
      testid: 'error-energy',
    }),
  };
  const controlOf: Record<FieldKey, HTMLElement> = {
    name: nameInput,
    durationMinutes: durationInput,
    energy: energyGroup ?? energy.element,
  };

  // ---- more options ----------------------------------------------------------------
  const moodBoxes = new Map<ModeChoice, HTMLInputElement>();
  const moodFields = el('fieldset', { class: 'option-group', testid: 'moods-group' });
  moodFields.append(el('legend', {}, 'Moods'));
  moodFields.append(
    el('p', { class: 'option-hint' }, 'Pick any. Pick none and it suits every mood.'),
  );
  for (const mood of MOODS) {
    const box = el('input', { type: 'checkbox', testid: `mood-${mood.value}` });
    box.checked = initial?.modes.includes(mood.value) ?? false;
    moodBoxes.set(mood.value, box);
    moodFields.append(el('label', { class: 'option' }, box, el('span', {}, mood.label)));
  }

  const kindRadios = new Map<ActionKind, HTMLInputElement>();
  const kindFields = el('fieldset', { class: 'option-group', testid: 'kind-group' });
  kindFields.append(el('legend', {}, 'Kind'));
  for (const kind of KINDS) {
    const radio = el('input', {
      type: 'radio',
      name: 'af-kind',
      value: kind.value,
      testid: `kind-option-${kind.value}`,
    });
    radio.checked = (initial?.kind ?? 'none') === kind.value;
    kindRadios.set(kind.value, radio);
    kindFields.append(el('label', { class: 'option' }, radio, el('span', {}, kind.label)));
  }

  const hasMore = (initial?.modes.length ?? 0) > 0 || (initial?.kind ?? 'none') !== 'none';
  const morePanel = el('div', { class: 'more-panel', id: 'af-more' }, moodFields, kindFields);
  morePanel.hidden = !hasMore;
  const more = secondaryButton({
    label: 'More options',
    testid: 'more-options',
    onPress: () => {
      morePanel.hidden = !morePanel.hidden;
      more.element.setAttribute('aria-expanded', morePanel.hidden ? 'false' : 'true');
    },
  });
  more.element.setAttribute('aria-expanded', hasMore ? 'true' : 'false');
  more.element.setAttribute('aria-controls', 'af-more');
  // The shared button repaints its attributes on each press; the disclosure state is ours.
  more.element.classList.add('disclosure');

  // ---- errors and notes ------------------------------------------------------------
  const noteSlot = el('div', { class: 'note-slot', testid: 'form-note-slot' });

  const clearErrors = (): void => {
    noteSlot.replaceChildren();
    for (const key of FIELD_ORDER) {
      errorEls[key].hidden = true;
      errorEls[key].textContent = '';
      controlOf[key].removeAttribute('aria-describedby');
      controlOf[key].removeAttribute('aria-invalid');
    }
  };

  const focusField = (key: FieldKey): void => {
    if (key === 'energy') {
      energy.element.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus();
    } else {
      controlOf[key].focus();
    }
  };

  /** Show each error under its field and focus the first field to fix. Returns how many showed. */
  const showErrors = (errors: FieldErrors): number => {
    let first: FieldKey | undefined;
    for (const key of FIELD_ORDER) {
      const text = errors[key];
      if (!text) continue;
      first ??= key;
      errorEls[key].textContent = text;
      errorEls[key].hidden = false;
      controlOf[key].setAttribute('aria-describedby', errorEls[key].id);
      controlOf[key].setAttribute('aria-invalid', 'true');
    }
    if (first) focusField(first);
    return first ? Object.keys(errors).length : 0;
  };

  const showNote = (text: string): void => {
    noteSlot.replaceChildren(statusNote(text, 'form-note'));
  };

  // ---- buttons ---------------------------------------------------------------------
  const read = () => ({
    name: nameInput.value,
    duration: durationInput.value,
    energy: energy.getValue(),
    modes: MOODS.filter((m) => moodBoxes.get(m.value)?.checked).map((m) => m.value),
    kind: KINDS.find((k) => kindRadios.get(k.value)?.checked)?.value ?? 'none',
  });

  const save = primaryButton({
    label: 'Save',
    testid: 'save-action',
    onPress: async () => {
      clearErrors();
      const checked = checkAction(read());
      if (!checked.ok) {
        showErrors(checked.errors);
        return;
      }
      const outcome = await props.onSave(checked.fields);
      if (outcome.ok) return;
      const placed = outcome.fields?.length
        ? showErrors(errorsFromFields(outcome.fields, nameInput.value))
        : 0;
      if (outcome.note) showNote(outcome.note);
      else if (placed === 0) showNote(ACTION_NOTES.fixFields);
    },
  });
  const cancel = secondaryButton({
    label: 'Cancel',
    testid: 'cancel-action',
    onPress: () => props.onCancel(),
  });

  // Enter in a text field saves, as in any form.
  const enterSaves = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    save.element.click();
  };
  nameInput.addEventListener('keydown', enterSaves);
  durationInput.addEventListener('keydown', enterSaves);

  const field = (label: string, forId: string, control: HTMLElement, error: HTMLElement) =>
    el(
      'div',
      { class: 'field' },
      el('label', { class: 'field-label', for: forId }, label),
      control,
      error,
    );

  const element = el(
    'form',
    { class: 'action-form card', novalidate: true, testid: 'action-form' },
    el('h2', {}, initial ? 'Edit action' : 'Add an action'),
    field('Name', 'af-name', nameInput, errorEls.name),
    field('Duration in minutes', 'af-duration', durationInput, errorEls.durationMinutes),
    el('div', { class: 'field' }, energy.element, errorEls.energy),
    more.element,
    morePanel,
    noteSlot,
    el('div', { class: 'actions' }, save.element, cancel.element),
  );
  // The buttons are not submit buttons; a submit by any other route does nothing.
  element.addEventListener('submit', (event) => event.preventDefault());

  return { element, focusName: () => nameInput.focus() };
}
