// The saved preferences record: its shape, its defaults (BR7.1) and the field-by-field
// check done on every read (BR7.3). Values are parsed as data and never evaluated (NFR6.3).

import type {
  EnergyChoice,
  KindChoice,
  ModeChoice,
  PreferenceChange,
  ThemeOverride,
  TimeChoice,
} from '../contracts';
import { PACK_IDS } from '../library/catalogue';

export interface ContextChoice {
  time?: TimeChoice;
  energy: EnergyChoice;
  mode: ModeChoice;
}
export interface PackSwitch {
  packId: string;
  on: boolean;
}
export interface KindFilter {
  kind: KindChoice;
}
export interface ThemeSetting {
  themeOverride: ThemeOverride;
  stillMotion: boolean;
}
export interface PreferencesRecord {
  context: ContextChoice;
  packs: PackSwitch[];
  kind: KindFilter;
  theme: ThemeSetting;
}

export const TIMES: readonly TimeChoice[] = ['5', '15', '30', '60', 'open'];
export const ENERGIES: readonly EnergyChoice[] = ['low', 'medium', 'high'];
export const MODES: readonly ModeChoice[] = ['focus', 'unwind', 'bored', 'change-of-pace'];
export const KINDS: readonly KindChoice[] = ['all', 'eat', 'watch', 'play'];
export const THEMES: readonly ThemeOverride[] = ['device', 'light', 'dark'];

export function defaultPreferences(): PreferencesRecord {
  return {
    context: { energy: 'medium', mode: 'change-of-pace' },
    packs: PACK_IDS.map((packId) => ({ packId, on: true })),
    kind: { kind: 'all' },
    theme: { themeOverride: 'device', stillMotion: false },
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function oneOf<T extends string>(allowed: readonly T[], v: unknown): T | undefined {
  return typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : undefined;
}

/** Turn whatever was saved into a valid record. A bad or missing field takes its own default only. */
export function readPreferences(raw: unknown): PreferencesRecord {
  const out = defaultPreferences();
  if (!isObject(raw)) return out;

  const context = isObject(raw.context) ? raw.context : {};
  const time = oneOf(TIMES, context.time);
  if (time) out.context.time = time;
  out.context.energy = oneOf(ENERGIES, context.energy) ?? out.context.energy;
  out.context.mode = oneOf(MODES, context.mode) ?? out.context.mode;

  if (Array.isArray(raw.packs)) {
    for (const item of raw.packs) {
      // An unknown pack id is ignored; a pack with no valid switch stays on.
      if (!isObject(item) || typeof item.on !== 'boolean') continue;
      const row = out.packs.find((p) => p.packId === item.packId);
      if (row) row.on = item.on;
    }
  }

  const kind = isObject(raw.kind) ? oneOf(KINDS, raw.kind.kind) : undefined;
  if (kind) out.kind.kind = kind;

  const theme = isObject(raw.theme) ? raw.theme : {};
  out.theme.themeOverride = oneOf(THEMES, theme.themeOverride) ?? out.theme.themeOverride;
  if (typeof theme.stillMotion === 'boolean') out.theme.stillMotion = theme.stillMotion;

  return out;
}

export function cloneRecord(r: PreferencesRecord): PreferencesRecord {
  return {
    context: { ...r.context },
    packs: r.packs.map((p) => ({ ...p })),
    kind: { ...r.kind },
    theme: { ...r.theme },
  };
}

/** Merge one change into a copy of the record. Throws RangeError for a value that is not allowed. */
export function applyChange(
  current: PreferencesRecord,
  change: PreferenceChange,
): PreferencesRecord {
  const next = cloneRecord(current);
  const bad = () => new RangeError(`Value not allowed for preference ${String(change?.key)}`);
  if (!isObject(change)) throw new RangeError('A preference change is needed');
  switch (change.key) {
    case 'time':
      if (!oneOf(TIMES, change.value)) throw bad();
      next.context.time = change.value;
      break;
    case 'energy':
      if (!oneOf(ENERGIES, change.value)) throw bad();
      next.context.energy = change.value;
      break;
    case 'mode':
      if (!oneOf(MODES, change.value)) throw bad();
      next.context.mode = change.value;
      break;
    case 'pack': {
      const row = next.packs.find((p) => p.packId === change.packId);
      if (!row || typeof change.on !== 'boolean') throw bad();
      row.on = change.on;
      break;
    }
    case 'kind':
      if (!oneOf(KINDS, change.value)) throw bad();
      next.kind.kind = change.value;
      break;
    case 'themeOverride':
      if (!oneOf(THEMES, change.value)) throw bad();
      next.theme.themeOverride = change.value;
      break;
    case 'stillMotion':
      if (typeof change.value !== 'boolean') throw bad();
      next.theme.stillMotion = change.value;
      break;
    default:
      throw bad();
  }
  return next;
}
