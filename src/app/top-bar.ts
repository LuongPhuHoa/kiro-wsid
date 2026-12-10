import type { ThemeOverride } from '../contracts';
import { el } from '../main-flow/controls';

export interface TopBar {
  element: HTMLElement;
  /** Add a link, or change the label of one that is already there. */
  setLink(link: { id: string; label: string }): void;
  setTheme(theme: ThemeOverride): void;
}

const THEME_ORDER: ThemeOverride[] = ['device', 'light', 'dark'];
const THEME_LABEL: Record<ThemeOverride, string> = {
  device: 'Device',
  light: 'Light',
  dark: 'Dark',
};

/** The routes the other Units mount their views on. Their links are there from the start. */
const DEFAULT_LINKS = [
  { id: 'packs', label: 'Starter packs' },
  { id: 'insights', label: 'Insights' },
  { id: 'my-actions', label: 'My actions' },
];

export function createTopBar(options: {
  theme: ThemeOverride;
  onTheme: (next: ThemeOverride) => void;
}): TopBar {
  let theme = options.theme;
  const nav = el('nav', { class: 'top-links', 'aria-label': 'Pages' });
  const links = new Map<string, HTMLAnchorElement>();

  const setLink = (link: { id: string; label: string }): void => {
    const existing = links.get(link.id);
    if (existing) {
      existing.textContent = link.label;
      return;
    }
    const anchor = el(
      'a',
      { class: 'top-link', href: `#/${link.id}`, testid: `top-link-${link.id}` },
      link.label,
    );
    links.set(link.id, anchor);
    nav.appendChild(anchor);
  };
  DEFAULT_LINKS.forEach(setLink);

  const themeButton = el('button', {
    type: 'button',
    class: 'theme-switch',
    testid: 'theme-switch',
  });
  const paint = (): void => {
    themeButton.textContent = `Theme: ${THEME_LABEL[theme]}`;
    themeButton.setAttribute('aria-label', `Theme: ${THEME_LABEL[theme]}. Press to change.`);
  };
  themeButton.addEventListener('click', () => {
    theme = THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length];
    paint();
    options.onTheme(theme);
  });
  paint();

  const element = el(
    'header',
    { class: 'nav top-bar', testid: 'top-bar' },
    el(
      'div',
      { class: 'wrap top-bar-row' },
      el('a', { class: 'skip-link', href: '#app', testid: 'skip-link' }, 'Skip to content'),
      el('a', { class: 'brand', href: '#/', testid: 'brand-link' }, 'What Should I Do'),
      el('div', { class: 'top-tools' }, nav, themeButton),
    ),
  );
  return {
    element,
    setLink,
    setTheme(next) {
      theme = next;
      paint();
    },
  };
}
