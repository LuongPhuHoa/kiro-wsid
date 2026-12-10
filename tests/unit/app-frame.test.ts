import { afterEach, describe, expect, it, vi } from 'vitest';
import { el } from '../../src/main-flow/controls';
import { createLatest } from '../../src/main-flow/latest';
import { PREFS_KEY } from './helpers/fake-storage';
import { boot, settle, type Harness } from './helpers/app-harness';

let h: Harness | undefined;

afterEach(() => {
  h?.dispose();
  h = undefined;
  vi.restoreAllMocks();
});

const goTo = async (hash: string) => {
  window.location.hash = hash;
  await new Promise((resolve) => setTimeout(resolve, 20));
};

const showCard = async (harness: Harness) => {
  harness.need('time-chip-15').click();
  await harness.press('main-button');
};

describe('app frame', () => {
  it('shows a mounted view with its heading and moves focus to it', async () => {
    h = await boot();
    h.app.mountView({
      id: 'packs',
      title: 'Starter packs',
      render: (root) => root.appendChild(el('p', { testid: 'packs-body' }, 'Five packs')),
    });
    await goTo('#/packs');
    expect(h.need('view-packs').querySelector('h1')?.textContent).toBe('Starter packs');
    expect(h.get('packs-body')?.textContent).toBe('Five packs');
    expect(document.activeElement).toBe(h.need('view-packs').querySelector('h1'));
    expect(h.need('flow').hidden).toBe(true);
    h.app.moveFocus({ named: 'packs-body' });
    expect(document.activeElement).toBe(h.need('packs-body'));
    h.app.moveFocus('first-control');
    expect(document.activeElement).toBe(h.need('back-link'));
  });

  it('adds a top bar link that routes to its view, and says so kindly when none is mounted', async () => {
    h = await boot();
    h.app.setTopBarLink({ id: 'extra', label: 'Extra place' });
    h.app.setTopBarLink({ id: 'packs', label: 'Packs of ideas' });
    const link = h.need('top-link-extra') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('#/extra');
    expect(h.need('top-link-packs').textContent).toBe('Packs of ideas');
    await goTo('#/extra');
    expect(h.need('view-extra').textContent).toContain('That page is not ready yet.');
    h.app.mountView({ id: 'extra', title: 'Extra', render: (r) => r.append(el('p', {}, 'Here')) });
    await settle();
    expect(h.need('view-extra').textContent).toContain('Here');
  });

  it('returns from a view to the main screen with the step kept', async () => {
    h = await boot();
    await showCard(h);
    const name = h.need('step-heading').textContent;
    await goTo('#/insights');
    expect(h.need('flow').hidden).toBe(true);
    h.need('back-link').click();
    await goTo('');
    expect(h.need('flow').hidden).toBe(false);
    expect(h.need('step-heading').textContent).toBe(name);
    expect(h.get('action-card')).not.toBeNull();
    expect(document.activeElement).toBe(h.need('step-heading'));
  });

  it('lets the theme switch override the device and saves the choice', async () => {
    h = await boot();
    const root = document.documentElement;
    expect(root.hasAttribute('data-theme')).toBe(false);
    h.need('theme-switch').click();
    expect(root.getAttribute('data-theme')).toBe('light');
    h.need('theme-switch').click();
    expect(root.getAttribute('data-theme')).toBe('dark');
    await settle();
    expect((await h.ch.request('preferences/get', {})).theme.themeOverride).toBe('dark');
    h.need('theme-switch').click();
    expect(root.hasAttribute('data-theme')).toBe(false);
    expect(h.need('theme-switch').getAttribute('aria-label')).toBe(
      'Theme: Device. Press to change.',
    );
  });

  it('announces once, from the one polite region', async () => {
    h = await boot();
    h.app.announce('Something happened');
    const live = document.querySelectorAll('[aria-live]');
    expect(live).toHaveLength(1);
    expect(live[0].getAttribute('aria-live')).toBe('polite');
    expect(live[0].textContent).toBe('Something happened');
    h.app.announce('Something else');
    expect(live[0].textContent).toBe('Something else');
    expect(document.querySelector('header')).not.toBeNull();
    expect(document.querySelectorAll('main')).toHaveLength(1);
  });

  it('drops an older reply when the person has moved on', async () => {
    h = await boot();
    await showCard(h);
    let release: (() => void) | undefined;
    h.ch.respond(
      'suggestion/next',
      () =>
        new Promise((resolve) => {
          release = () =>
            resolve({
              action: {
                id: 'late',
                name: 'A late card',
                durationMinutes: 5,
                reason: 'r',
                packId: '',
              },
              fit: 'exact',
            });
        }),
    );
    h.need('try-another-button').click();
    await settle();
    h.need('change-button').click();
    await settle();
    expect(h.get('time-row')).not.toBeNull();
    release?.();
    await settle();
    expect(h.get('action-card')).toBeNull();
    expect(h.get('time-row')).not.toBeNull();
    const latest = createLatest();
    const first = latest.begin();
    const second = latest.begin();
    expect([first(), second()]).toEqual([false, true]);
    latest.invalidate();
    expect(second()).toBe(false);
  });

  it('shows the unreadable note once and announces it once', async () => {
    h = await boot({ before: ({ fake }) => fake.data.set(PREFS_KEY, '{broken') });
    const notes = document.querySelectorAll('[data-testid="status-note"]');
    expect(notes).toHaveLength(1);
    expect(notes[0].textContent).toContain('could not be read');
    expect(h.need('announcer').textContent).toBe(notes[0].textContent);
    expect(h.need('time-chip-5').getAttribute('aria-checked')).toBe('false');
    await showCard(h);
    h.need('change-button').click();
    await settle();
    expect(document.querySelectorAll('[data-testid="status-note"]')).toHaveLength(0);
  });

  it('writes nothing to the console while the app runs', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((name) =>
      vi.spyOn(console, name).mockImplementation(() => undefined),
    );
    h = await boot();
    await showCard(h);
    await h.press('try-another-button');
    await h.press('start-button');
    await h.press('stop-button');
    await h.press('done-button');
    await h.press('rest-button');
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });

  it('replaces the card of an action deleted while a view was open', async () => {
    h = await boot();
    const spy = vi.spyOn(h.ch, 'request');
    await showCard(h);
    const id = h.app.card!.action.id;
    await goTo('#/my-actions');
    h.ch.publish('library/personal-action/changed', { id: 'other', change: 'deleted' });
    h.ch.publish('library/personal-action/changed', { id, change: 'deleted' });
    await goTo('');
    await settle();
    const asked = spy.mock.calls.filter(([topic]) => topic === 'suggestion/request');
    expect(asked).toHaveLength(2);
    expect(h.get('action-card')).not.toBeNull();
  });
});
