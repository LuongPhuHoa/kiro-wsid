import { afterEach, describe, expect, it, vi } from 'vitest';
import { InvalidActionError } from '../../src/contracts';
import { settle, type Harness } from './helpers/app-harness';
import { PERSONAL_KEY } from './helpers/fake-storage';
import { bootViews, focusedTestId, leaveView, openView, typeInto } from './helpers/views-harness';

let h: Harness | undefined;

afterEach(() => {
  h?.dispose();
  h = undefined;
  vi.restoreAllMocks();
});

async function start(options: Parameters<typeof bootViews>[0] = {}): Promise<Harness> {
  const harness = await bootViews(options);
  h = harness;
  await openView(harness, 'my-actions');
  return harness;
}

/** Add an action through the form. Returns its id from the channel's list. */
async function addAction(
  harness: Harness,
  name: string,
  minutes = '10',
  energy: 'low' | 'medium' | 'high' = 'low',
): Promise<string> {
  await harness.press('add-action');
  typeInto(harness, 'action-name', name);
  typeInto(harness, 'action-duration', minutes);
  // The main screen's Energy row is still in the page, hidden, with the same test ids: use the form's.
  document
    .querySelector<HTMLElement>(`[data-testid="action-form"] [data-testid="energy-chip-${energy}"]`)
    ?.click();
  await settle();
  await harness.press('save-action');
  const { actions } = await harness.ch.request('library/personal-action/list', {});
  const found = actions.find((a) => a.name === name);
  if (!found) throw new Error(`The action ${name} was not saved`);
  return found.id;
}

const listIds = () =>
  [...document.querySelectorAll('[data-testid="action-list"] > li')].map((li) =>
    li.getAttribute('data-testid'),
  );

describe('My actions view', () => {
  it('shows the empty state with the Add button when there are no actions', async () => {
    const harness = await start();
    expect(harness.need('actions-empty-note').textContent).toBe(
      'No actions of your own yet. Add one and it can be suggested.',
    );
    expect(harness.need('add-action')).toBeTruthy();
    expect(harness.need('action-list').children).toHaveLength(0);
    expect(document.querySelectorAll('[data-testid="my-actions-heading"]')).toHaveLength(1);
    expect(document.activeElement).toBe(harness.need('my-actions-heading'));
  });

  it('adds an action: it is listed, announced as saved, and focus lands on its row', async () => {
    const harness = await start();
    const id = await addAction(harness, 'Read 10 pages', '10', 'low');
    expect(harness.get('actions-empty-note')).toBeNull();
    expect(harness.get('action-form')).toBeNull();
    const row = harness.need(`row-${id}`);
    expect(row.textContent).toContain('Read 10 pages');
    expect(row.textContent).toContain('10 min');
    expect(row.textContent).toContain('Low');
    expect(harness.need('announcer').textContent).toBe('Saved Read 10 pages');
    expect(focusedTestId()).toBe(`row-${id}`);
  });

  it('lists actions in the order added and the new one can be suggested at once', async () => {
    const harness = await start();
    const first = await addAction(harness, 'First thing');
    const second = await addAction(harness, 'Second thing', '20', 'high');
    expect(listIds()).toEqual([`row-${first}`, `row-${second}`]);
    // Every pack off and the filter on All: the person's own actions are the only candidates.
    for (const id of [
      'deep-work-warmup',
      'quick-reset',
      'tiny-tidy',
      'creative-spark',
      'weekend-leisure',
    ]) {
      await harness.ch.request('preferences/set', { key: 'pack', packId: id, on: false });
    }
    const reply = await harness.ch.request('suggestion/request', {
      time: '30',
      energy: 'high',
      mode: 'focus',
    });
    expect([first, second]).toContain(reply.action.id);
  });

  it('edits an action in place, keeps its id and opens More options when it has moods or a kind', async () => {
    const harness = await start();
    const id = await addAction(harness, 'Cook eggs');
    await harness.ch.request('library/personal-action/update', {
      id,
      modes: ['focus'],
      kind: 'eat',
    });
    await settle();
    await harness.press(`edit-${id}`);
    expect(focusedTestId()).toBe('action-name');
    expect(harness.need('more-options').getAttribute('aria-expanded')).toBe('true');
    typeInto(harness, 'action-name', 'Cook two eggs');
    await harness.press('save-action');
    const { actions } = await harness.ch.request('library/personal-action/list', {});
    expect(actions).toHaveLength(1);
    expect(actions[0]).toMatchObject({ id, name: 'Cook two eggs', kind: 'eat', modes: ['focus'] });
    expect(harness.need(`row-${id}`).textContent).toContain('Cook two eggs');
    expect(harness.need('announcer').textContent).toBe('Saved Cook two eggs');
  });

  it('refuses an empty name and a zero duration, keeps what was typed and focuses the first field', async () => {
    const harness = await start();
    await harness.press('add-action');
    typeInto(harness, 'action-name', '   ');
    typeInto(harness, 'action-duration', '0');
    await harness.press('save-action');
    expect(harness.need('error-name').textContent).toBe('Give it a name.');
    expect(harness.need('error-duration').textContent).toMatch(/whole number of minutes/);
    expect((harness.need('action-duration') as HTMLInputElement).value).toBe('0');
    expect(focusedTestId()).toBe('action-name');
    const { actions } = await harness.ch.request('library/personal-action/list', {});
    expect(actions).toHaveLength(0);
  });

  it('refuses a name of 61 characters and a duration of 241 minutes', async () => {
    const harness = await start();
    await harness.press('add-action');
    typeInto(harness, 'action-name', 'a'.repeat(61));
    typeInto(harness, 'action-duration', '241');
    await harness.press('save-action');
    expect(harness.need('error-name').textContent).toMatch(/60 characters/);
    expect(harness.need('error-duration').hidden).toBe(false);
    typeInto(harness, 'action-name', 'a'.repeat(60));
    typeInto(harness, 'action-duration', '240');
    await harness.press('save-action');
    expect(harness.get('action-form')).toBeNull();
  });

  it('places the fields of an InvalidActionError from u2-core-logic', async () => {
    const harness = await start();
    harness.ch.respond('library/personal-action/save', () => {
      throw new InvalidActionError('bad', ['durationMinutes']);
    });
    await harness.press('add-action');
    typeInto(harness, 'action-name', 'Stretch');
    typeInto(harness, 'action-duration', '5');
    await harness.press('save-action');
    expect(harness.need('error-duration').hidden).toBe(false);
    expect(focusedTestId()).toBe('action-duration');
    expect((harness.need('action-name') as HTMLInputElement).value).toBe('Stretch');
  });

  it('keeps the form and what was typed, with a plain note, when the save fails', async () => {
    const harness = await start();
    harness.fake.failWrites = true;
    await harness.press('add-action');
    typeInto(harness, 'action-name', 'Stretch');
    typeInto(harness, 'action-duration', '5');
    await harness.press('save-action');
    expect(harness.need('form-note').textContent).toMatch(/could not be saved/);
    expect((harness.need('action-name') as HTMLInputElement).value).toBe('Stretch');
    expect(harness.need('action-form')).toBeTruthy();
    expect(harness.need('action-list').children).toHaveLength(0);
  });

  it('closes the form on Cancel without saving and returns focus to Add or the row Edit', async () => {
    const harness = await start();
    await harness.press('add-action');
    typeInto(harness, 'action-name', 'Never saved');
    await harness.press('cancel-action');
    expect(harness.get('action-form')).toBeNull();
    expect(focusedTestId()).toBe('add-action');
    const id = await addAction(harness, 'Stretch');
    await harness.press(`edit-${id}`);
    await harness.press('cancel-action');
    expect(focusedTestId()).toBe(`edit-${id}`);
    const { actions } = await harness.ch.request('library/personal-action/list', {});
    expect(actions.map((a) => a.name)).toEqual(['Stretch']);
  });

  it('asks inline before deleting, with focus on Keep, and Keep restores the row', async () => {
    const harness = await start();
    const id = await addAction(harness, 'Read 10 pages');
    await harness.press(`delete-${id}`);
    expect(harness.need(`confirm-${id}`).textContent).toBe('Delete Read 10 pages?');
    expect(focusedTestId()).toBe(`keep-${id}`);
    expect(harness.get(`edit-${id}`)).toBeNull();
    await harness.press(`keep-${id}`);
    expect(harness.need(`row-${id}`).textContent).toContain('Read 10 pages');
    expect(focusedTestId()).toBe(`delete-${id}`);
    expect(harness.get(`confirm-${id}`)).toBeNull();
  });

  it('deletes after confirmation, announces it and moves focus to the next row Delete or Add', async () => {
    const harness = await start();
    const a = await addAction(harness, 'First');
    const b = await addAction(harness, 'Second');
    await harness.press(`delete-${a}`);
    await harness.press(`confirm-delete-${a}`);
    expect(harness.get(`row-${a}`)).toBeNull();
    expect(listIds()).toEqual([`row-${b}`]);
    expect(harness.need('announcer').textContent).toBe('Deleted First');
    expect(focusedTestId()).toBe(`delete-${b}`);
    await harness.press(`delete-${b}`);
    await harness.press(`confirm-delete-${b}`);
    expect(focusedTestId()).toBe('add-action');
    expect(harness.need('actions-empty-note')).toBeTruthy();
  });

  it('deletes once for a double press and keeps the row with a note when the delete fails', async () => {
    const harness = await start();
    const id = await addAction(harness, 'Read 10 pages');
    const spy = vi.fn(() => ({ removed: true }));
    harness.ch.respond('library/personal-action/delete', spy);
    await harness.press(`delete-${id}`);
    const confirm = harness.need(`confirm-delete-${id}`);
    confirm.click();
    confirm.click();
    await settle();
    expect(spy).toHaveBeenCalledTimes(1);

    const second = await addAction(harness, 'Another');
    harness.ch.respond('library/personal-action/delete', () => {
      throw new Error('storage');
    });
    await harness.press(`delete-${second}`);
    await harness.press(`confirm-delete-${second}`);
    expect(harness.need(`row-${second}`).textContent).toContain('Another');
    expect(harness.need('actions-status-note').textContent).toMatch(/could not be deleted/);
    expect(focusedTestId()).toBe(`delete-${second}`);
  });

  it('names an unreadable list once and still lets the person add', async () => {
    const harness = await start({
      before: ({ fake }) => fake.data.set(PERSONAL_KEY, '{not json'),
    });
    expect(harness.need('actions-status-note').textContent).toMatch(/could not be read/);
    expect(harness.need('actions-empty-note')).toBeTruthy();
    await leaveView();
    await openView(harness, 'my-actions');
    expect(harness.get('actions-status-note')).toBeNull();
    const id = await addAction(harness, 'Fresh start');
    expect(harness.need(`row-${id}`)).toBeTruthy();
  });

  it('shows a name with angle brackets as text', async () => {
    const harness = await start();
    const id = await addAction(harness, '<img src=x onerror=alert(1)> & <b>bold</b>');
    const row = harness.need(`row-${id}`);
    expect(row.querySelector('img, b')).toBeNull();
    expect(row.textContent).toContain('<img src=x onerror=alert(1)> & <b>bold</b>');
  });

  it('keeps the list current when another part changes it while the view is open', async () => {
    const harness = await start();
    await harness.ch.request('library/personal-action/save', {
      name: 'From elsewhere',
      durationMinutes: 7,
      energy: 'medium',
    });
    await settle();
    expect(document.body.textContent).toContain('From elsewhere');
  });

  it('reloads the list with a note when the action is already gone', async () => {
    const harness = await start();
    const id = await addAction(harness, 'Read 10 pages');
    harness.ch.respond('library/personal-action/delete', () => ({ removed: false }));
    await harness.press(`delete-${id}`);
    await harness.press(`confirm-delete-${id}`);
    expect(harness.need('actions-status-note').textContent).toMatch(/no longer there/);
    expect(focusedTestId()).toBe('add-action');
  });

  it('closes an edit with a note when the action was removed meanwhile', async () => {
    const harness = await start();
    const id = await addAction(harness, 'Read 10 pages');
    await harness.press(`edit-${id}`);
    harness.ch.respond('library/personal-action/update', () => {
      throw new InvalidActionError('gone', ['id']);
    });
    await harness.press('save-action');
    expect(harness.get('action-form')).toBeNull();
    expect(harness.need('actions-status-note').textContent).toMatch(/no longer there/);
  });

  it('answers Save and Delete within 100 milliseconds', async () => {
    const harness = await start();
    await harness.press('add-action');
    typeInto(harness, 'action-name', 'Quick one');
    typeInto(harness, 'action-duration', '5');
    let begin = performance.now();
    await harness.press('save-action');
    expect(harness.get('action-form')).toBeNull();
    expect(performance.now() - begin).toBeLessThan(100);
    const { actions } = await harness.ch.request('library/personal-action/list', {});
    const id = actions[0].id;
    await harness.press(`delete-${id}`);
    begin = performance.now();
    await harness.press(`confirm-delete-${id}`);
    expect(harness.get(`row-${id}`)).toBeNull();
    expect(performance.now() - begin).toBeLessThan(100);
  });
});
