// AppShell: the frame of the app. It owns which step shows, the saved choices in memory, the
// action on screen, hash routing, the view registry of contract C4, the announcer and the
// focus moves. Steps (src/main-flow) report what the person pressed and never call one another.
// Only the contract types are imported from other Units; the logic Units are reached through
// the message channel (NFR6.1).

import {
  channel as sharedChannel,
  type AppFrame,
  type FocusTarget,
  type MessageChannel,
  type PreferencesReply,
  type ThemeOverride,
  type TimerGetReply,
  type ViewMount,
} from '../contracts';
import { askForSuggestion } from '../main-flow/ask';
import { renderContext } from '../main-flow/context';
import { renderDone } from '../main-flow/done';
import type {
  Card,
  Choices,
  ContextOptions,
  FocusMoment,
  Flow,
  Latest,
  LiveTimer,
  StepView,
} from '../main-flow/flow';
import { createLatest } from '../main-flow/latest';
import { NOTES } from '../main-flow/notes';
import { el, kindNote } from '../main-flow/controls';
import { renderNoFit, renderSuggestion } from '../main-flow/suggestion';
import { renderTimer } from '../main-flow/timer';
import { createAnnouncer, type Announcer } from './announcer';
import { createFocusManager, type FocusManager } from './focus';
import { createTopBar, type TopBar } from './top-bar';

export interface AppOptions {
  /** The `<main>` element the app fills. */
  root: HTMLElement;
  channel?: MessageChannel;
  /** The clock for the time of a finish. Tests move it. */
  now?: () => number;
}

const DEFAULT_CHOICES: Choices = { energy: 'medium', mode: 'change-of-pace' };

/**
 * Mount the dealt moment of the design skill on the screen. It is decoration: when the module
 * cannot load (a test, a blocked file) the screen stays as it is.
 */
async function mountMoment(host: HTMLElement): Promise<void> {
  try {
    const loader = (await import(
      /* @vite-ignore */ new URL('assets/moments/moments.js', document.baseURI).href
    )) as { mount: (element: HTMLElement) => Promise<unknown> };
    await loader.mount(host);
  } catch {
    host.dataset.momentFailed = 'not loaded';
  }
}

/** The route of a `#/name` address; empty for the main screen. */
function routeOf(hash: string): string {
  return hash.replace(/^#\/?/, '').split('/')[0] ?? '';
}

export class AppShell implements AppFrame, Flow {
  readonly channel: MessageChannel;
  readonly now: () => number;
  readonly latest: Latest = createLatest();
  choices: Choices = { ...DEFAULT_CHOICES };
  card: Card | null = null;

  private readonly root: HTMLElement;
  private readonly announcer: Announcer = createAnnouncer();
  private readonly focus: FocusManager = createFocusManager();
  private readonly topBar: TopBar;
  // The one screen of the app: a section with one container, the flow and the view inside it.
  // The flow is the hero text of the screen; the dealt moment (a soft light that follows the
  // pointer) is mounted on its container.
  private readonly flowEl = el('div', { class: 'flow hero-text', testid: 'flow' });
  private readonly viewEl = el('div', { class: 'view', testid: 'view', hidden: true });
  private readonly momentEl = el(
    'div',
    {
      class: 'wrap',
      'data-moment': 'cursor-spotlight',
      'data-moment-opts': '{"rest":[0.5,0.4],"radius":520,"grid":false}',
    },
    this.flowEl,
    this.viewEl,
  );
  private readonly screenEl = el('section', { class: 'screen' }, this.momentEl);
  private readonly views = new Map<string, ViewMount>();
  private readonly offs: Array<() => void> = [];
  private view: StepView | null = null;
  private route = '';
  private savedStill = false;
  private deviceStill = false;
  private theme: ThemeOverride = 'device';
  private unreadablePending = false;
  private entrancePending = true;
  private cardStale = false;
  /** True while the Suggestion step shows the card. */
  private onCard = false;
  private started = false;

  constructor(options: AppOptions) {
    this.root = options.root;
    this.channel = options.channel ?? sharedChannel;
    this.now = options.now ?? Date.now;
    this.topBar = createTopBar({
      theme: 'device',
      onTheme: (next) => this.chooseTheme(next),
    });
  }

  // ---- start and stop -------------------------------------------------------------------

  /** Build the frame, restore the saved choices and timer, and show the first step. */
  async start(): Promise<void> {
    if (this.started) return;
    this.started = true;
    this.root.before(this.topBar.element);
    this.screenEl.append(this.announcer.element);
    this.root.replaceChildren(this.screenEl);
    void mountMoment(this.momentEl);

    this.deviceStill =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.applyStill();

    // Notices are listened for before `timer/get`, whose first call sends one after its reply.
    this.offs.push(
      this.channel.subscribe('timer/state', (notice) => this.onTimer(notice)),
      this.channel.subscribe('timer/tick', (notice) => this.onTimer(notice)),
      this.channel.subscribe('library/personal-action/changed', (notice) => {
        // AC7.1.3: the action on screen was deleted; the card is replaced when the person returns.
        if (notice.change === 'deleted' && this.onCard && this.card?.action.id === notice.id) {
          this.cardStale = true;
        }
      }),
    );
    const onHash = (): void => this.showRoute();
    window.addEventListener('hashchange', onHash);
    this.offs.push(() => window.removeEventListener('hashchange', onHash));

    const prefs = await this.attempt<PreferencesReply>(() =>
      this.channel.request('preferences/get', {}),
    );
    const timer = await this.attempt<TimerGetReply>(() => this.channel.request('timer/get', {}));

    if (prefs) {
      this.choices = {
        time: prefs.context.time,
        energy: prefs.context.energy,
        mode: prefs.context.mode,
      };
      this.theme = prefs.theme.themeOverride;
      this.savedStill = prefs.theme.stillMotion;
    }
    this.topBar.setTheme(this.theme);
    this.applyTheme();
    this.applyStill();
    this.unreadablePending =
      !prefs || !timer || prefs.unreadable.length > 0 || timer.unreadable.length > 0;

    if (timer?.active && timer.state) {
      // The card is not kept across a reload, so Stop returns to Context.
      this.goTimer({ ...timer, state: timer.state }, timer.state === 'ended' ? 'ended' : 'timer');
    } else {
      this.goContext({ moment: 'open' });
    }
    this.root.dataset.ready = 'true';
    this.showRoute();
  }

  dispose(): void {
    this.offs.splice(0).forEach((off) => off());
    this.view?.dispose?.();
    this.view = null;
    this.topBar.element.remove();
    this.announcer.element.remove();
    this.root.replaceChildren();
    delete this.root.dataset.ready;
    document.documentElement.removeAttribute('data-still');
    document.documentElement.removeAttribute('data-theme');
    this.started = false;
  }

  private async attempt<T>(run: () => Promise<T>): Promise<T | undefined> {
    try {
      return await run();
    } catch {
      return undefined;
    }
  }

  // ---- AppFrame (contract C4) -----------------------------------------------------------

  mountView(view: ViewMount): void {
    this.views.set(view.id, view);
    if (this.route === view.id) this.showRoute();
  }

  setTopBarLink(link: { id: string; label: string }): void {
    this.topBar.setLink(link);
  }

  moveFocus(target: FocusTarget): void {
    this.focus.target(target, this.route ? this.viewEl : this.flowEl);
  }

  announce(text: string): void {
    this.announcer.announce(text);
  }

  // ---- Flow: what the steps may ask ------------------------------------------------------

  isStill(): boolean {
    return this.savedStill || this.deviceStill;
  }

  setStill(still: boolean): void {
    // Under reduced motion the movement is stopped whatever is chosen; the choice is still saved.
    this.savedStill = still;
    this.applyStill();
    this.channel.request('preferences/set', { key: 'stillMotion', value: still }).catch(() => {
      this.announce(NOTES.stillNotSaved);
    });
  }

  focusMoment(moment: FocusMoment): void {
    if (this.route) return; // a view is showing; never take focus from it
    this.focus.moment(moment, this.flowEl);
  }

  mount(view: StepView, moment: FocusMoment): void {
    this.latest.invalidate();
    this.entrancePending = false;
    this.onCard = false;
    this.view?.dispose?.();
    this.view = view;
    this.flowEl.replaceChildren(view.element);
    this.focusMoment(moment);
  }

  goContext(options: ContextOptions = {}): void {
    const unreadable = options.unreadable ?? this.unreadablePending;
    this.unreadablePending = false;
    const entrance = options.entrance ?? this.entrancePending;
    this.mount(
      renderContext(this, { ...options, unreadable, entrance }),
      options.moment ?? 'context',
    );
  }

  goSuggestion(card: Card, announce = true): void {
    this.card = card;
    this.mount(renderSuggestion(this, card), 'suggestion');
    this.onCard = true;
    if (announce) this.announce(`New suggestion: ${card.action.name}`);
  }

  goNoFit(reason: Parameters<Flow['goNoFit']>[0]): void {
    this.mount(renderNoFit(this, reason), 'context');
    this.focus.element(this.flowEl.querySelector<HTMLElement>('h1'));
  }

  goTimer(live: LiveTimer, moment: FocusMoment = 'timer'): void {
    this.mount(renderTimer(this, live), moment);
  }

  goDone(finishNotSaved = false): void {
    this.mount(renderDone(this, finishNotSaved), 'done');
  }

  // ---- notices, theme and still ----------------------------------------------------------

  private onTimer(notice: LiveTimer): void {
    // A stopped timer is handled by the press that stopped it. Only the Timer step reacts.
    if (notice.state === 'stopped') return;
    this.view?.update?.(notice);
  }

  private chooseTheme(next: ThemeOverride): void {
    this.theme = next;
    this.applyTheme();
    this.channel.request('preferences/set', { key: 'themeOverride', value: next }).catch(() => {
      this.announce(NOTES.themeNotSaved);
    });
  }

  private applyTheme(): void {
    const root = document.documentElement;
    if (this.theme === 'device') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', this.theme);
  }

  private applyStill(): void {
    const root = document.documentElement;
    if (this.isStill()) root.setAttribute('data-still', 'true');
    else root.removeAttribute('data-still');
  }

  // ---- routing ---------------------------------------------------------------------------

  /** Show the main screen or the view of `#/<route>`. The step is kept while a view shows. */
  private showRoute(): void {
    const next = routeOf(window.location.hash);
    const wasMain = this.route === '';
    this.route = next;
    this.flowEl.hidden = next !== '';
    this.viewEl.hidden = next === '';
    if (next === '') {
      if (!wasMain) {
        if (this.cardStale) {
          // AC7.1.3: a new suggestion for the same context replaces the deleted action's card.
          this.cardStale = false;
          this.card = null;
          void askForSuggestion(this);
        } else {
          this.focus.element(this.flowEl.querySelector<HTMLElement>('h1'));
        }
      }
      return;
    }
    this.renderView(next);
  }

  private renderView(id: string): void {
    const view = this.views.get(id);
    const host = el('div', { class: 'view-body', 'data-view': id, testid: `view-${id}` });
    const back = el('a', { class: 'back-link', href: '#/', testid: 'back-link' }, 'Back');
    this.viewEl.replaceChildren(back, host);
    if (view) {
      try {
        view.render(host);
      } catch {
        host.replaceChildren(kindNote({ text: NOTES.viewMissing, testid: 'kind-note' }));
      }
    } else {
      host.appendChild(kindNote({ text: NOTES.viewMissing, testid: 'kind-note' }));
    }
    // Every view has one h1 and takes focus on arrival (contract C4).
    if (!host.querySelector('h1')) host.prepend(el('h1', {}, view?.title ?? 'Not ready yet'));
    this.focus.target('heading', host);
  }
}

/** Start the app in `options.root`. The logic Units must already be registered on the channel. */
export async function startApp(options: AppOptions): Promise<AppShell> {
  const shell = new AppShell(options);
  await shell.start();
  return shell;
}
