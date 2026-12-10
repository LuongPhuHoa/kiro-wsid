import { vi } from 'vitest';
import { startApp, type AppShell } from '../../../src/app';
import { MessageChannel } from '../../../src/contracts';
import { registerCoreLogic, type CoreLogic } from '../../../src/core-logic';
import { registerTimerAndHistory, type TimerAndHistory } from '../../../src/timer-and-history';
import { installFakeStorage, type FakeStorage } from './fake-storage';

export const T0 = Date.parse('2025-06-01T10:00:00.000Z');

export interface Harness {
  fake: FakeStorage;
  ch: MessageChannel;
  clock: { now: number };
  core: CoreLogic;
  timer: TimerAndHistory;
  app: AppShell;
  root: HTMLElement;
  /** An element by its data-testid, or null. */
  get(testid: string): HTMLElement | null;
  /** An element by its data-testid; fails the test when it is missing. */
  need(testid: string): HTMLElement;
  press(testid: string): Promise<void>;
  dispose(): void;
}

export interface BootOptions {
  /** Runs before the app starts: seed saved records, stub topics. */
  before?: (h: { fake: FakeStorage; ch: MessageChannel }) => void;
  random?: () => number;
  /** Reuse the saved records of an earlier visit instead of an empty store. */
  fake?: FakeStorage;
  /** The clock at the start of the visit, in milliseconds. */
  clockStart?: number;
}

/** Put an earlier visit's store back as window.localStorage, as a new visit would find it. */
function reuseFakeStorage(fake: FakeStorage): FakeStorage {
  vi.stubGlobal('localStorage', fake);
  Object.defineProperty(window, 'localStorage', { value: fake, configurable: true });
  return fake;
}

/** Let promises and zero-delay timers settle. Works with real and with fake timers. */
export async function settle(): Promise<void> {
  if (vi.isFakeTimers()) await vi.advanceTimersByTimeAsync(0);
  else await new Promise((resolve) => setTimeout(resolve, 0));
}

/** The real channel, the real logic Units over the storage fake, and the app frame. */
export async function boot(options: BootOptions = {}): Promise<Harness> {
  const fake = options.fake ? reuseFakeStorage(options.fake) : installFakeStorage();
  const ch = new MessageChannel();
  const clock = { now: options.clockStart ?? T0 };
  window.location.hash = '';
  options.before?.({ fake, ch });
  const core = registerCoreLogic(ch, options.random ?? (() => 0));
  const timer = registerTimerAndHistory(ch, () => clock.now);
  const root = document.createElement('main');
  root.setAttribute('data-testid', 'app-root');
  document.body.appendChild(root);
  const app = await startApp({ root, channel: ch, now: () => clock.now });
  await settle();
  const get = (testid: string) => document.querySelector<HTMLElement>(`[data-testid="${testid}"]`);
  const need = (testid: string) => {
    const found = get(testid);
    if (!found) throw new Error(`No element with data-testid ${testid}`);
    return found;
  };
  return {
    fake,
    ch,
    clock,
    core,
    timer,
    app,
    root,
    get,
    need,
    press: async (testid) => {
      need(testid).click();
      await settle();
    },
    dispose: () => {
      app.dispose();
      core.dispose();
      timer.dispose();
      root.remove();
      document.body.replaceChildren();
      window.location.hash = '';
    },
  };
}

/** Move the clock and the fake timers together, one second at a time (the timer ticks each second). */
export async function advance(h: Harness, ms: number): Promise<void> {
  let left = ms;
  while (left > 0) {
    const step = Math.min(1000, left);
    h.clock.now += step;
    await vi.advanceTimersByTimeAsync(step);
    left -= step;
  }
}
