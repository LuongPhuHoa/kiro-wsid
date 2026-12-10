import type { EnergyChoice, ModeChoice, ReasonChip, TimeChoice } from '../contracts';
import type { ChipOption } from './controls';

export const TIME_OPTIONS: ChipOption<TimeChoice>[] = [
  { value: '5', label: '5 min' },
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
  { value: '60', label: '1 hour' },
  { value: 'open', label: 'Open' },
];

export const ENERGY_OPTIONS: ChipOption<EnergyChoice>[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const MODE_OPTIONS: ChipOption<ModeChoice>[] = [
  { value: 'focus', label: 'Focus' },
  { value: 'unwind', label: 'Unwind' },
  { value: 'bored', label: 'Bored' },
  { value: 'change-of-pace', label: 'Change of pace' },
];

export const REASON_OPTIONS: ChipOption<ReasonChip>[] = [
  { value: 'too-tired', label: 'Too tired' },
  { value: 'not-in-the-mood', label: 'Not in the mood' },
  { value: 'not-possible-now', label: 'Not possible now' },
];

export function labelOf<T extends string>(options: ChipOption<T>[], value: T): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

/** "About 15 min", "About 1 hour", "About 1 hour 30 min". */
export function durationText(minutes: number): string {
  const whole = Math.max(1, Math.round(minutes));
  if (whole < 60) return `About ${whole} min`;
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  const hourText = hours === 1 ? '1 hour' : `${hours} hours`;
  return rest === 0 ? `About ${hourText}` : `About ${hourText} ${rest} min`;
}

/** 14:32, or 1:05:09 from an hour up. */
export function clockText(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return hours > 0 ? `${hours}:${two(minutes)}:${two(seconds)}` : `${two(minutes)}:${two(seconds)}`;
}
