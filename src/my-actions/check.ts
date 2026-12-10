// The form check of the My actions view. It matches the personal action rules of u2-core-logic
// (BR6.1): a name of 1 to 60 characters once trimmed, a whole duration of 1 to 240 minutes and an
// energy. u2-core-logic checks again on save; its InvalidActionError is the backstop.

import type { ActionKind, EnergyChoice, ModeChoice, PersonalActionFields } from '../contracts';
import { FIELD_ERRORS } from './notes';

export type FieldKey = 'name' | 'durationMinutes' | 'energy';

/** The order the fields appear in, so focus goes to the first one to fix. */
export const FIELD_ORDER: readonly FieldKey[] = ['name', 'durationMinutes', 'energy'];

export interface ActionDraft {
  name: string;
  /** The duration as typed. */
  duration: string;
  energy: EnergyChoice | undefined;
  modes: ModeChoice[];
  kind: ActionKind;
}

export type FieldErrors = Partial<Record<FieldKey, string>>;

export type CheckResult =
  { ok: true; fields: PersonalActionFields } | { ok: false; errors: FieldErrors };

const WHOLE_NUMBER = /^\d{1,6}$/;
const ENERGIES: readonly string[] = ['low', 'medium', 'high'];

function nameError(name: string): string | undefined {
  if (name.length < 1) return FIELD_ERRORS.nameEmpty;
  if (name.length > 60) return FIELD_ERRORS.nameLong;
  return undefined;
}

/** Check what was typed. Names every field to fix; nothing is thrown. */
export function checkAction(draft: ActionDraft): CheckResult {
  const errors: FieldErrors = {};
  const name = draft.name.trim();
  const problem = nameError(name);
  if (problem) errors.name = problem;

  const typed = draft.duration.trim();
  const minutes = WHOLE_NUMBER.test(typed) ? Number(typed) : Number.NaN;
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 240) {
    errors.durationMinutes = FIELD_ERRORS.duration;
  }

  if (draft.energy === undefined || !ENERGIES.includes(draft.energy)) {
    errors.energy = FIELD_ERRORS.energy;
  }

  if (Object.keys(errors).length > 0 || draft.energy === undefined) return { ok: false, errors };
  return {
    ok: true,
    fields: {
      name,
      durationMinutes: minutes,
      energy: draft.energy,
      modes: [...draft.modes],
      kind: draft.kind,
    },
  };
}

/** Place the fields named by an InvalidActionError from u2-core-logic as field errors. */
export function errorsFromFields(fields: readonly string[], draftName: string): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of fields) {
    if (field === 'name') errors.name = nameError(draftName.trim()) ?? FIELD_ERRORS.nameEmpty;
    else if (field === 'durationMinutes') errors.durationMinutes = FIELD_ERRORS.duration;
    else if (field === 'energy') errors.energy = FIELD_ERRORS.energy;
  }
  return errors;
}
