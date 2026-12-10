import type { FocusTarget } from '../contracts';
import type { FocusMoment } from '../main-flow/flow';

const TIME_TAB_STOP = '[data-testid="time-row"] [role="radio"][tabindex="0"]';

/**
 * The focus table of the functional spec (W11), in one place. Each moment names the elements to
 * try, in order; the first one found takes focus. A step only names its moment.
 *
 *  open        the chosen chip of the Time row, or the first one when none is chosen
 *  context     the first time chip (Rest, Change context, Stop after a reload)
 *  suggestion  the Start button of the card
 *  timer       the Pause button (Resume when the timer is paused)
 *  ended       Done
 *  extended    the Pause button, after "5 more minutes"
 *  stop        the Start button of the card, else the time chip
 *  done        Another one
 */
export const FOCUS_TABLE: Record<FocusMoment, string[]> = {
  open: [TIME_TAB_STOP],
  context: ['[data-testid="time-chip-5"]'],
  suggestion: ['[data-testid="start-button"]'],
  timer: ['[data-testid="pause-button"]', '[data-testid="resume-button"]'],
  ended: ['[data-testid="done-button"]'],
  extended: ['[data-testid="pause-button"]'],
  stop: ['[data-testid="start-button"]', TIME_TAB_STOP],
  done: ['[data-testid="another-one-button"]'],
};

const FIRST_CONTROL = 'button:not([hidden]), a[href], input, select, textarea, [tabindex="0"]';

export interface FocusManager {
  /** Focus the target of a moment inside `scope`. */
  moment(moment: FocusMoment, scope: HTMLElement): void;
  /** Focus a target of the frame contract (C4) inside `scope`. */
  target(target: FocusTarget, scope: HTMLElement): void;
  element(node: HTMLElement | null): void;
}

export function createFocusManager(): FocusManager {
  const focusNode = (node: HTMLElement | null): void => {
    if (!node) return;
    // A heading is focusable by script only, never a tab stop.
    if (!node.hasAttribute('tabindex') && !node.matches(FIRST_CONTROL)) node.tabIndex = -1;
    node.focus();
  };
  return {
    element: focusNode,
    moment(moment, scope) {
      for (const selector of FOCUS_TABLE[moment]) {
        const found = scope.querySelector<HTMLElement>(selector);
        if (found) {
          focusNode(found);
          return;
        }
      }
    },
    target(target, scope) {
      if (target === 'heading') focusNode(scope.querySelector<HTMLElement>('h1'));
      else if (target === 'first-control')
        focusNode(scope.querySelector<HTMLElement>(FIRST_CONTROL));
      else {
        const name = target.named.replace(/["\\]/g, '\\$&');
        focusNode(scope.querySelector<HTMLElement>(`[data-testid="${name}"]`));
      }
    },
  };
}
