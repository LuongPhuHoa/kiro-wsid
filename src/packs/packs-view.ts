// The Starter packs view (functional spec W2, W3, W4): five pack switches, the kind filter and
// the all-packs-off note. It keeps no data of its own; u2-core-logic keeps the saved choices and
// this view reaches it only through the message channel.

import type {
  AppFrame,
  KindChoice,
  MessageChannel,
  PackSummary,
  PreferencesReply,
} from '../contracts';
import {
  chipGroup,
  el,
  kindNote,
  statusNote,
  switchControl,
  type ChipGroup,
  type ChipOption,
  type SwitchControl,
} from '../main-flow/controls';
import { PACK_NOTES } from './notes';

export interface ViewDeps {
  frame: AppFrame;
  channel: MessageChannel;
}

const KIND_OPTIONS: ChipOption<KindChoice>[] = [
  { value: 'all', label: 'All' },
  { value: 'eat', label: 'Eat' },
  { value: 'watch', label: 'Watch' },
  { value: 'play', label: 'Play' },
];

const KINDS: readonly string[] = ['all', 'eat', 'watch', 'play'];

function actionCountText(count: number): string {
  return count === 1 ? '1 action' : `${count} actions`;
}

export function renderPacksView(root: HTMLElement, deps: ViewDeps): void {
  const { frame, channel } = deps;

  const heading = el('h1', { tabindex: -1, testid: 'packs-heading' }, 'Starter packs');
  const noteSlot = el('div', { class: 'note-slot', testid: 'packs-note-slot' });
  const packList = el('ul', { class: 'switch-list', testid: 'pack-list' });
  const filterSlot = el('div', { class: 'filter-slot', testid: 'kind-filter-slot' });
  root.append(
    el(
      'section',
      { class: 'view-section view-packs' },
      heading,
      el('p', { class: 'view-intro' }, PACK_NOTES.intro),
      noteSlot,
      packList,
      filterSlot,
    ),
  );

  // What is shown, and what is saved (the value a failed save goes back to).
  const shown = new Map<string, boolean>();
  const saved = new Map<string, boolean>();
  const switches = new Map<string, SwitchControl>();
  let savedKind: KindChoice = 'all';
  let kindFilter: ChipGroup<KindChoice> | undefined;
  let allOffNote: HTMLElement | undefined;
  let filterShows: 'filter' | 'note' | undefined;

  const showNote = (text: string): void => {
    noteSlot.replaceChildren(statusNote(text, 'packs-status-note'));
    frame.announce(text);
  };
  const clearNote = (): void => noteSlot.replaceChildren();

  /** The filter, or the all-packs-off note in its place (W3). */
  const paintFilter = (): void => {
    if (!kindFilter) return;
    const allOff = shown.size === 0 || [...shown.values()].every((on) => !on);
    const next = allOff ? 'note' : 'filter';
    if (next === filterShows) return;
    filterShows = next;
    if (allOff) {
      allOffNote ??= kindNote({ text: PACK_NOTES.allOff, testid: 'packs-off-note' });
      filterSlot.replaceChildren(allOffNote);
    } else {
      filterSlot.replaceChildren(kindFilter.element);
    }
  };

  const changePack = async (packId: string, on: boolean): Promise<void> => {
    shown.set(packId, on);
    paintFilter();
    try {
      await channel.request('preferences/set', { key: 'pack', packId, on });
      saved.set(packId, on);
      clearNote();
    } catch {
      const back = saved.get(packId) ?? !on;
      shown.set(packId, back);
      switches.get(packId)?.setOn(back);
      paintFilter();
      showNote(PACK_NOTES.packNotSaved);
    }
  };

  const changeKind = async (value: KindChoice): Promise<void> => {
    try {
      await channel.request('preferences/set', { key: 'kind', value });
      savedKind = value;
      clearNote();
    } catch {
      kindFilter?.setValue(savedKind);
      showNote(PACK_NOTES.kindNotSaved);
    }
  };

  const load = async (): Promise<void> => {
    let packs: PackSummary[];
    let prefs: PreferencesReply | undefined;
    try {
      packs = (await channel.request('library/packs/list', {})).packs;
    } catch {
      packs = [];
    }
    try {
      prefs = await channel.request('preferences/get', {});
    } catch {
      prefs = undefined;
    }

    for (const pack of packs) {
      const on = prefs?.packs.find((entry) => entry.packId === pack.id)?.on ?? true;
      shown.set(pack.id, on);
      saved.set(pack.id, on);
      const control = switchControl({
        label: pack.name,
        testid: `pack-switch-${pack.id}`,
        on,
        onChange: (next) => void changePack(pack.id, next),
      });
      switches.set(pack.id, control);
      packList.appendChild(
        el(
          'li',
          { class: 'switch-item' },
          control.element,
          el('span', { class: 'switch-count' }, actionCountText(pack.actionCount)),
        ),
      );
    }

    const kind = prefs?.kind.kind;
    savedKind = kind !== undefined && KINDS.includes(kind) ? kind : 'all';
    kindFilter = chipGroup<KindChoice>({
      name: 'kind',
      label: PACK_NOTES.filterLabel,
      options: KIND_OPTIONS,
      value: savedKind,
      onChange: (value) => void changeKind(value),
    });
    paintFilter();

    if (!prefs || prefs.unreadable.includes('preferences')) showNote(PACK_NOTES.unreadable);
  };

  void load();
}
