// The timer ring: one SVG circle that is never resized, the time text and a status line.
// The ring only shows the numbers it is given; it keeps no clock and sets no interval.
// It "breathes" with a CSS animation of transform and opacity only (NFR2.3); the stylesheet
// stops it under reduced motion and when the root carries `data-still`.

import { el, setText, svgEl } from './controls';
import { clockText } from './labels';

export type RingState = 'running' | 'paused' | 'ended' | 'open-ended';

export interface TimerRing {
  element: HTMLElement;
  setState(state: RingState): void;
  /** One text update. The time is a whole number of seconds, left or counted up. */
  setSeconds(seconds: number): void;
  setStatus(text: string): void;
}

export function createRing(): TimerRing {
  const time = el('span', { class: 'ring-time', testid: 'timer-time' }, '00:00');
  const status = el('span', { class: 'ring-status', testid: 'timer-status' });
  const element = el(
    'div',
    {
      class: 'ring',
      role: 'timer',
      'aria-label': 'Time',
      'data-state': 'running',
      testid: 'timer-ring',
    },
    el(
      'div',
      { class: 'ring-breath' },
      svgEl(
        'svg',
        { class: 'ring-svg', viewBox: '0 0 200 200', 'aria-hidden': 'true', focusable: 'false' },
        svgEl('circle', { class: 'ring-circle', cx: 100, cy: 100, r: 92, fill: 'none' }),
      ),
    ),
    el('div', { class: 'ring-text' }, time, status),
  );
  return {
    element,
    setState: (state) => element.setAttribute('data-state', state),
    setSeconds: (seconds) => setText(time, clockText(seconds)),
    setStatus: (text) => setText(status, text),
  };
}
