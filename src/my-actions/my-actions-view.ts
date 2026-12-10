// The My actions view (functional spec W5, W6, W7): the list of the person's own actions in the
// order added, the add and edit form, the inline delete confirmation and the empty state. It keeps
// no data of its own; u2-core-logic keeps the actions and this view reaches it through the channel.

import { InvalidActionError } from '../contracts';
import type {
  ActionItem,
  AppFrame,
  EnergyChoice,
  MessageChannel,
  PersonalActionFields,
} from '../contracts';
import { el, kindNote, primaryButton, secondaryButton, statusNote } from '../main-flow/controls';
import { createActionForm, type ActionForm, type SaveOutcome } from './form';
import { ACTION_NOTES, confirmText, deletedText, savedText } from './notes';

export interface ViewDeps {
  frame: AppFrame;
  channel: MessageChannel;
}

const ENERGY_WORDS: Record<EnergyChoice, string> = { low: 'Low', medium: 'Medium', high: 'High' };

/** What a row shows, so an unchanged row is left alone when the list reloads. */
const signature = (a: ActionItem): string => JSON.stringify(a);

export function renderMyActionsView(root: HTMLElement, deps: ViewDeps): void {
  const { frame, channel } = deps;

  let actions: ActionItem[] = [];
  const rows = new Map<string, { li: HTMLElement; sig: string }>();
  let confirming: string | undefined;
  let open: { form: ActionForm; editId?: string } | undefined;
  let reloadToken = 0;

  const heading = el('h1', { tabindex: -1, testid: 'my-actions-heading' }, 'My actions');
  const add = primaryButton({
    label: 'Add an action',
    testid: 'add-action',
    onPress: () => openForm(),
  });
  const noteSlot = el('div', { class: 'note-slot', testid: 'actions-note-slot' });
  const formSlot = el('div', { class: 'form-slot', testid: 'action-form-slot' });
  const emptySlot = el('div', { class: 'empty-slot', testid: 'actions-empty-slot' });
  const list = el('ul', { class: 'action-list', testid: 'action-list' });
  root.append(
    el(
      'section',
      { class: 'view-section view-my-actions' },
      el('div', { class: 'view-head' }, heading, add.element),
      el('p', { class: 'view-intro' }, ACTION_NOTES.intro),
      noteSlot,
      formSlot,
      emptySlot,
      list,
    ),
  );

  const showNote = (text: string): void => {
    noteSlot.replaceChildren(statusNote(text, 'actions-status-note'));
    frame.announce(text);
  };
  const clearNote = (): void => noteSlot.replaceChildren();
  const focus = (testid: string): void => frame.moveFocus({ named: testid });

  // ---- rows ------------------------------------------------------------------------

  const rowText = (a: ActionItem): HTMLElement =>
    el(
      'div',
      { class: 'row-text' },
      el('span', { class: 'action-title', testid: `name-${a.id}` }, a.name),
      el(
        'span',
        { class: 'action-meta' },
        `${a.durationMinutes} min \u00B7 ${ENERGY_WORDS[a.energy]}`,
      ),
    );

  const normalRow = (a: ActionItem): HTMLElement[] => {
    const edit = secondaryButton({
      label: 'Edit',
      testid: `edit-${a.id}`,
      onPress: () => openForm(a),
    });
    edit.element.append(el('span', { class: 'visually-hidden' }, ` ${a.name}`));
    const del = secondaryButton({
      label: 'Delete',
      testid: `delete-${a.id}`,
      onPress: () => askConfirm(a),
    });
    del.element.append(el('span', { class: 'visually-hidden' }, ` ${a.name}`));
    return [rowText(a), el('div', { class: 'row-actions' }, edit.element, del.element)];
  };

  const makeRow = (a: ActionItem): HTMLElement =>
    el('li', { class: 'action-row', tabindex: -1, testid: `row-${a.id}` }, ...normalRow(a));

  const restoreRow = (a: ActionItem): void => {
    const entry = rows.get(a.id);
    if (entry) entry.li.replaceChildren(...normalRow(a));
  };

  const askConfirm = (a: ActionItem): void => {
    const previous = actions.find((x) => x.id === confirming);
    if (previous && previous.id !== a.id) restoreRow(previous);
    confirming = a.id;
    const entry = rows.get(a.id);
    if (!entry) return;
    const yes = primaryButton({
      label: 'Delete',
      testid: `confirm-delete-${a.id}`,
      onPress: () => removeAction(a),
    });
    const keep = secondaryButton({
      label: 'Keep',
      testid: `keep-${a.id}`,
      onPress: () => {
        confirming = undefined;
        restoreRow(a);
        focus(`delete-${a.id}`);
      },
    });
    entry.li.replaceChildren(
      el(
        'p',
        { class: 'confirm-text', role: 'group', testid: `confirm-${a.id}` },
        confirmText(a.name),
      ),
      el('div', { class: 'row-actions' }, yes.element, keep.element),
    );
    focus(`keep-${a.id}`);
  };

  const removeAction = async (a: ActionItem): Promise<void> => {
    try {
      const reply = await channel.request('library/personal-action/delete', { id: a.id });
      confirming = undefined;
      if (!reply.removed) {
        showNote(ACTION_NOTES.gone);
        await reload();
        focus('add-action');
        return;
      }
      const index = actions.findIndex((x) => x.id === a.id);
      const neighbour = actions[index + 1] ?? actions[index - 1];
      await reload(actions.filter((x) => x.id !== a.id));
      clearNote();
      frame.announce(deletedText(a.name));
      focus(neighbour ? `delete-${neighbour.id}` : 'add-action');
    } catch {
      confirming = undefined;
      restoreRow(a);
      showNote(ACTION_NOTES.deleteFailed);
      focus(`delete-${a.id}`);
    }
  };

  /** Bring the rows in line with `next`, touching only the rows that changed. */
  const syncRows = (next: ActionItem[]): void => {
    actions = next;
    const keep = new Set(next.map((a) => a.id));
    for (const [id, entry] of rows) {
      if (!keep.has(id)) {
        entry.li.remove();
        rows.delete(id);
      }
    }
    let after: HTMLElement | null = null;
    for (const a of next) {
      const sig = signature(a);
      let entry = rows.get(a.id);
      if (!entry || entry.sig !== sig) {
        const li = makeRow(a);
        if (entry) {
          entry.li.replaceWith(li);
          if (confirming === a.id) confirming = undefined;
        }
        entry = { li, sig };
        rows.set(a.id, entry);
      }
      const expected: Element | null = after ? after.nextElementSibling : list.firstElementChild;
      if (entry.li !== expected) {
        if (after) after.after(entry.li);
        else list.prepend(entry.li);
      }
      after = entry.li;
    }
    emptySlot.replaceChildren(
      ...(next.length === 0
        ? [kindNote({ text: ACTION_NOTES.empty, testid: 'actions-empty-note' })]
        : []),
    );
  };

  /** Read the list again, or use `local` when the read fails. */
  const reload = async (local?: ActionItem[]): Promise<void> => {
    const token = ++reloadToken;
    try {
      const reply = await channel.request('library/personal-action/list', {});
      if (token !== reloadToken) return;
      syncRows(reply.actions);
      if (reply.unreadable.includes('personal-actions')) showNote(ACTION_NOTES.unreadable);
    } catch {
      if (token !== reloadToken) return;
      if (local) syncRows(local);
      else showNote(ACTION_NOTES.unreadable);
    }
  };

  // ---- form ------------------------------------------------------------------------

  const closeForm = (): void => {
    open = undefined;
    formSlot.replaceChildren();
  };

  function openForm(initial?: ActionItem): void {
    if (open && open.editId === initial?.id) {
      open.form.focusName();
      return;
    }
    const form = createActionForm({
      initial,
      onSave: (fields) => saveAction(fields, initial),
      onCancel: () => {
        closeForm();
        focus(initial ? `edit-${initial.id}` : 'add-action');
      },
    });
    open = { form, editId: initial?.id };
    formSlot.replaceChildren(form.element);
    form.focusName();
  }

  const saveAction = async (
    fields: PersonalActionFields,
    initial: ActionItem | undefined,
  ): Promise<SaveOutcome> => {
    let id: string;
    try {
      id = initial
        ? (await channel.request('library/personal-action/update', { id: initial.id, ...fields }))
            .id
        : (await channel.request('library/personal-action/save', fields)).id;
    } catch (error) {
      if (error instanceof InvalidActionError) {
        if (initial && error.fields.includes('id')) {
          closeForm();
          showNote(ACTION_NOTES.gone);
          await reload();
          focus('add-action');
          return { ok: true };
        }
        return { ok: false, fields: error.fields };
      }
      frame.announce(ACTION_NOTES.saveFailed);
      return { ok: false, note: ACTION_NOTES.saveFailed };
    }
    closeForm();
    clearNote();
    await reload();
    frame.announce(savedText(fields.name));
    focus(`row-${id}`);
    return { ok: true };
  };

  // ---- changes made elsewhere ------------------------------------------------------

  const stop = channel.subscribe('library/personal-action/changed', () => {
    if (!root.isConnected) {
      stop();
      return;
    }
    void reload();
  });

  void reload();
}
