import { el } from '../main-flow/controls';

export interface Announcer {
  element: HTMLElement;
  announce(text: string): void;
}

/**
 * The one polite live region of the page, and the only place the screens announce from (NFR3.2).
 * It is visually hidden; each announcement replaces the last, so a text is read once.
 */
export function createAnnouncer(): Announcer {
  const element = el('div', {
    class: 'visually-hidden',
    role: 'status',
    'aria-live': 'polite',
    'aria-atomic': 'true',
    testid: 'announcer',
  });
  return {
    element,
    announce(text) {
      element.textContent = '';
      element.textContent = text;
    },
  };
}
