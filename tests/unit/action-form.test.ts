import { afterEach, describe, expect, it } from 'vitest';
import type { ActionItem } from '../../src/contracts';
import { checkAction, errorsFromFields, type ActionDraft } from '../../src/my-actions/check';
import { createActionForm, type FormProps } from '../../src/my-actions/form';
import { FIELD_ERRORS } from '../../src/my-actions/notes';

const draft = (changes: Partial<ActionDraft> = {}): ActionDraft => ({
  name: 'Read 10 pages',
  duration: '10',
  energy: 'low',
  modes: [],
  kind: 'none',
  ...changes,
});

describe('checkAction', () => {
  it('accepts a valid action and trims the name', () => {
    const result = checkAction(draft({ name: '  Read 10 pages  ', duration: ' 25 ' }));
    expect(result).toEqual({
      ok: true,
      fields: {
        name: 'Read 10 pages',
        durationMinutes: 25,
        energy: 'low',
        modes: [],
        kind: 'none',
      },
    });
  });

  it('refuses an empty name and a zero duration, naming both', () => {
    const result = checkAction(draft({ name: '   ', duration: '0' }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.name).toBe(FIELD_ERRORS.nameEmpty);
      expect(result.errors.durationMinutes).toBe(FIELD_ERRORS.duration);
      expect(result.errors.energy).toBeUndefined();
    }
  });

  it('keeps names to 60 characters and durations to 1 to 240 whole minutes', () => {
    expect(checkAction(draft({ name: 'a'.repeat(60), duration: '240' })).ok).toBe(true);
    expect(checkAction(draft({ name: 'a'.repeat(1), duration: '1' })).ok).toBe(true);
    const long = checkAction(draft({ name: 'a'.repeat(61) }));
    expect(!long.ok && long.errors.name).toBe(FIELD_ERRORS.nameLong);
    for (const duration of ['241', '0', '-5', '10.5', 'abc', '', '1e2', '99999999']) {
      expect(checkAction(draft({ duration })).ok, duration).toBe(false);
    }
  });

  it('asks for an energy when none is chosen', () => {
    const result = checkAction(draft({ energy: undefined }));
    expect(!result.ok && result.errors.energy).toBe(FIELD_ERRORS.energy);
  });

  it('places the fields named by u2-core-logic and ignores unknown ones', () => {
    expect(errorsFromFields(['durationMinutes', 'energy'], 'x')).toEqual({
      durationMinutes: FIELD_ERRORS.duration,
      energy: FIELD_ERRORS.energy,
    });
    expect(errorsFromFields(['name'], ' ').name).toBe(FIELD_ERRORS.nameEmpty);
    expect(errorsFromFields(['name'], 'a'.repeat(61)).name).toBe(FIELD_ERRORS.nameLong);
    expect(errorsFromFields(['modes', 'id'], 'x')).toEqual({});
  });
});

describe('the action form', () => {
  const mounted: HTMLElement[] = [];
  afterEach(() => {
    mounted.splice(0).forEach((node) => node.remove());
  });

  const build = (props: Partial<FormProps> = {}) => {
    const sent: unknown[] = [];
    const form = createActionForm({
      onSave: async (fields) => {
        sent.push(fields);
        return { ok: true };
      },
      onCancel: () => undefined,
      ...props,
    });
    document.body.appendChild(form.element);
    mounted.push(form.element);
    const q = <T extends HTMLElement>(testid: string) =>
      form.element.querySelector<T>(`[data-testid="${testid}"]`) as T;
    return { form, sent, q };
  };
  const wait = () => new Promise((resolve) => setTimeout(resolve, 0));

  it('starts with Medium chosen and More options closed', () => {
    const { q } = build();
    expect(q('energy-chip-medium').getAttribute('aria-checked')).toBe('true');
    expect(q('more-options').getAttribute('aria-expanded')).toBe('false');
    expect(document.getElementById('af-more')?.hidden).toBe(true);
    q('more-options').click();
    expect(q('more-options').getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById('af-more')?.hidden).toBe(false);
  });

  it('opens More options for an action with moods or a kind, filled in', () => {
    const initial: ActionItem = {
      id: 'my-1',
      name: 'Cook eggs',
      durationMinutes: 15,
      energy: 'high',
      modes: ['focus', 'bored'],
      kind: 'eat',
      reason: '',
    };
    const { q } = build({ initial });
    expect((q('action-name') as HTMLInputElement).value).toBe('Cook eggs');
    expect((q('action-duration') as HTMLInputElement).value).toBe('15');
    expect(q('energy-chip-high').getAttribute('aria-checked')).toBe('true');
    expect(q('more-options').getAttribute('aria-expanded')).toBe('true');
    expect((q('mood-focus') as HTMLInputElement).checked).toBe(true);
    expect((q('mood-unwind') as HTMLInputElement).checked).toBe(false);
    expect((q('kind-option-eat') as HTMLInputElement).checked).toBe(true);
  });

  it('shows each error under its field, tied to it, keeps what was typed and focuses the first', async () => {
    const { q, sent } = build();
    (q('action-name') as HTMLInputElement).value = '   ';
    (q('action-duration') as HTMLInputElement).value = '0';
    q('save-action').click();
    await wait();
    expect(sent).toHaveLength(0);
    expect(q('error-name').textContent).toBe(FIELD_ERRORS.nameEmpty);
    expect(q('error-duration').textContent).toBe(FIELD_ERRORS.duration);
    expect(q('action-name').getAttribute('aria-describedby')).toBe(q('error-name').id);
    expect(q('action-duration').getAttribute('aria-describedby')).toBe(q('error-duration').id);
    expect((q('action-duration') as HTMLInputElement).value).toBe('0');
    expect(document.activeElement).toBe(q('action-name'));
    // A later valid save clears the errors.
    (q('action-name') as HTMLInputElement).value = 'Stretch';
    (q('action-duration') as HTMLInputElement).value = '5';
    q('save-action').click();
    await wait();
    expect(sent).toHaveLength(1);
    expect(q('error-name').hidden).toBe(true);
    expect(q('action-name').hasAttribute('aria-describedby')).toBe(false);
  });

  it('places the fields u2-core-logic refuses, or a plain note when it fails otherwise', async () => {
    let outcome: Awaited<ReturnType<FormProps['onSave']>> = {
      ok: false,
      fields: ['durationMinutes'],
    };
    const { q } = build({ onSave: async () => outcome });
    (q('action-name') as HTMLInputElement).value = 'Stretch';
    (q('action-duration') as HTMLInputElement).value = '5';
    q('save-action').click();
    await wait();
    expect(q('error-duration').textContent).toBe(FIELD_ERRORS.duration);
    expect(document.activeElement).toBe(q('action-duration'));
    outcome = { ok: false, note: 'It did not save.' };
    q('save-action').click();
    await wait();
    expect(q('form-note').textContent).toBe('It did not save.');
    expect((q('action-name') as HTMLInputElement).value).toBe('Stretch');
  });

  it('saves once for a double press and for Enter in a field', async () => {
    let calls = 0;
    let release: () => void = () => undefined;
    const { q } = build({
      onSave: () => {
        calls += 1;
        return new Promise((resolve) => {
          release = () => resolve({ ok: true });
        });
      },
    });
    (q('action-name') as HTMLInputElement).value = 'Stretch';
    (q('action-duration') as HTMLInputElement).value = '5';
    q('save-action').click();
    q('save-action').click();
    q('action-name').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(calls).toBe(1);
    expect(q('save-action').getAttribute('aria-busy')).toBe('true');
    release();
    await wait();
    expect(q('save-action').hasAttribute('aria-busy')).toBe(false);
  });

  it('sends the chosen moods and kind', async () => {
    const { q, sent } = build();
    (q('action-name') as HTMLInputElement).value = 'Stretch';
    (q('action-duration') as HTMLInputElement).value = '5';
    q('more-options').click();
    q('mood-unwind').click();
    q('kind-option-play').click();
    q('energy-chip-high').click();
    q('save-action').click();
    await wait();
    expect(sent[0]).toEqual({
      name: 'Stretch',
      durationMinutes: 5,
      energy: 'high',
      modes: ['unwind'],
      kind: 'play',
    });
  });
});
