// Personal action rules (BR6.1): one check used on save, on update (after the merge)
// and on every item read back from storage. Text is kept as plain text (NFR6.4).

import type { ActionItem, ActionKind, EnergyChoice, ModeChoice } from '../contracts';

export const PERSONAL_REASON = 'One of your own actions.';
const ENERGIES: readonly string[] = ['low', 'medium', 'high'];
const MODES: readonly string[] = ['focus', 'unwind', 'bored', 'change-of-pace'];
const KINDS: readonly string[] = ['eat', 'watch', 'play', 'none'];

export type Checked = { ok: true; value: Omit<ActionItem, 'id'> } | { ok: false; fields: string[] };

/** Check the editable fields of a personal action. Names every field to fix. */
export function checkPersonal(input: unknown): Checked {
  const src = (input !== null && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const fields: string[] = [];

  const name = typeof src.name === 'string' ? src.name.trim() : '';
  if (name.length < 1 || name.length > 60) fields.push('name');

  const d = src.durationMinutes;
  if (typeof d !== 'number' || !Number.isInteger(d) || d < 1 || d > 240)
    fields.push('durationMinutes');

  if (typeof src.energy !== 'string' || !ENERGIES.includes(src.energy)) fields.push('energy');

  let modes: ModeChoice[] = [];
  if (src.modes !== undefined) {
    if (
      Array.isArray(src.modes) &&
      src.modes.every((m) => typeof m === 'string' && MODES.includes(m))
    ) {
      modes = [...new Set(src.modes as ModeChoice[])];
    } else {
      fields.push('modes');
    }
  }

  let kind: ActionKind = 'none';
  if (src.kind !== undefined) {
    if (typeof src.kind === 'string' && KINDS.includes(src.kind)) kind = src.kind as ActionKind;
    else fields.push('kind');
  }

  if (fields.length > 0) return { ok: false, fields };
  return {
    ok: true,
    value: {
      name,
      durationMinutes: d as number,
      energy: src.energy as EnergyChoice,
      modes,
      kind,
      reason: PERSONAL_REASON,
    },
  };
}

/** Read the saved list. An item that fails BR6.1 or has no usable id is dropped; the rest are kept. */
export function readPersonalList(raw: unknown): ActionItem[] {
  const list =
    raw !== null && typeof raw === 'object' ? (raw as { actions?: unknown }).actions : undefined;
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: ActionItem[] = [];
  for (const item of list) {
    const id = (item as { id?: unknown } | null)?.id;
    if (typeof id !== 'string' || id.length === 0 || seen.has(id)) continue;
    const checked = checkPersonal(item);
    if (!checked.ok) continue;
    seen.add(id);
    out.push({ id, ...checked.value });
  }
  return out;
}
