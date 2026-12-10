import { expect, test, type Page } from '@playwright/test';

const SESSION_KEY = 'wsid:v1:active-session';

/** Count taps the way a person makes them: one press on one control. */
function tapper(page: Page) {
  const taps = { count: 0 };
  return {
    taps,
    tap: async (testid: string) => {
      taps.count += 1;
      await page.getByTestId(testid).click();
    },
  };
}

function watch(page: Page) {
  const errors: string[] = [];
  const outside: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.hostname !== 'localhost' && !r.url().startsWith('data:')) outside.push(r.url());
  });
  return { errors, outside };
}

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('a first visit needs two taps and a returning visit needs one', async ({ page }) => {
  const { tap, taps } = tapper(page);
  await page.goto('/');
  await tap('time-chip-15');
  await tap('main-button');
  await expect(page.getByTestId('action-card')).toBeVisible();
  expect(taps.count).toBe(2);
  expect(taps.count).toBeLessThanOrEqual(3);

  await page.reload();
  await expect(page.getByTestId('time-chip-15')).toHaveAttribute('aria-checked', 'true');
  taps.count = 0;
  await tap('main-button');
  await expect(page.getByTestId('action-card')).toBeVisible();
  expect(taps.count).toBe(1);
});

test('the main flow works in a real browser with no console message and no outside request', async ({
  page,
}) => {
  const seen = watch(page);
  await page.goto('/');
  await expect(page.getByTestId('time-chip-5')).toBeFocused();
  await page.getByTestId('time-chip-15').click();
  await page.getByTestId('main-button').click();
  await expect(page.getByTestId('start-button')).toBeFocused();
  await expect(page.getByTestId('announcer')).toContainText('New suggestion');

  await page.getByTestId('try-another-button').click();
  await expect(page.getByTestId('reasons-row')).toBeVisible();
  await page.getByTestId('reason-not-in-the-mood').click();
  await expect(page.getByTestId('reasons-row')).toHaveCount(0);

  await page.getByTestId('start-button').click();
  await expect(page.getByTestId('timer-ring')).toHaveAttribute('data-state', 'running');
  await expect(page.getByTestId('pause-button')).toBeFocused();
  await page.getByTestId('pause-button').click();
  await expect(page.getByTestId('timer-status')).toHaveText('paused');
  await expect(page.getByTestId('resume-button')).toBeFocused();
  await page.getByTestId('resume-button').click();
  await expect(page.getByTestId('timer-ring')).toHaveAttribute('data-state', 'running');
  await page.getByTestId('stop-button').click();
  await expect(page.getByTestId('action-card')).toBeVisible();

  await page.getByTestId('start-button').click();
  await page.getByTestId('done-button').click();
  await expect(page.getByRole('heading', { name: 'Nicely done.' })).toBeVisible();
  await expect(page.getByTestId('another-one-button')).toBeFocused();
  await page.getByTestId('another-one-button').click();
  await expect(page.getByTestId('action-card')).toBeVisible();
  await page.getByTestId('done-button').click();
  await page.getByTestId('rest-button').click();
  await expect(page.getByTestId('time-chip-15')).toHaveAttribute('aria-checked', 'true');

  await page.getByTestId('theme-switch').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByTestId('top-link-packs').click();
  await expect(page.getByTestId('view-packs')).toContainText('not ready yet');
  await page.getByTestId('back-link').click();
  await expect(page.getByTestId('time-row')).toBeVisible();

  expect(seen.errors).toEqual([]);
  expect(seen.outside).toEqual([]);
});

test('a reload keeps a running timer and a paused timer', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('time-chip-30').click();
  await page.getByTestId('main-button').click();
  await page.getByTestId('start-button').click();
  await expect(page.getByTestId('timer-ring')).toHaveAttribute('data-state', 'running');
  const name = await page.getByTestId('step-heading').textContent();

  await page.reload();
  await expect(page.getByTestId('timer-ring')).toHaveAttribute('data-state', 'running');
  await expect(page.getByTestId('step-heading')).toHaveText(name ?? '');
  await expect(page.getByTestId('timer-time')).not.toHaveText('00:00');

  await page.getByTestId('pause-button').click();
  await expect(page.getByTestId('timer-status')).toHaveText('paused');
  const frozen = await page.getByTestId('timer-time').textContent();
  await page.reload();
  await expect(page.getByTestId('timer-ring')).toHaveAttribute('data-state', 'paused');
  await expect(page.getByTestId('timer-time')).toHaveText(frozen ?? '');

  await page.getByTestId('stop-button').click();
  await expect(page.getByTestId('time-row')).toBeVisible();
  await expect(page.getByTestId('time-chip-30')).toHaveAttribute('aria-checked', 'true');
});

test('a countdown that ended while the page was closed shows the end message', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('time-chip-5').click();
  await page.getByTestId('main-button').click();
  await page.getByTestId('start-button').click();
  await expect(page.getByTestId('timer-ring')).toHaveAttribute('data-state', 'running');
  await page.evaluate((key) => {
    const session = JSON.parse(window.localStorage.getItem(key) as string);
    session.endsAt = new Date(Date.now() - 60_000).toISOString();
    window.localStorage.setItem(key, JSON.stringify(session));
  }, SESSION_KEY);
  await page.reload();
  await expect(page.getByTestId('timer-status')).toHaveText('Time is up.');
  await expect(page.getByTestId('timer-time')).toHaveText('00:00');
  await expect(page.getByTestId('done-button')).toBeFocused();
  await expect(page.getByTestId('extend-button')).toBeVisible();
  await page.getByTestId('extend-button').click();
  await expect(page.getByTestId('timer-time')).toHaveText(/0[45]:\d\d/);
});

test('under reduced motion nothing moves and every function still works', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-still', 'true');
  await page.getByTestId('time-chip-15').click();
  await page.getByTestId('main-button').click();
  await page.getByTestId('start-button').click();
  await expect(page.getByTestId('still-control')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('pause-button').click();
  await expect(page.getByTestId('timer-status')).toHaveText('paused');
  await page.getByTestId('resume-button').click();
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === 'running').length,
  );
  expect(running).toBe(0);
  await page.getByTestId('done-button').click();
  await expect(page.getByTestId('another-one-button')).toBeFocused();
  const stillRunning = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === 'running').length,
  );
  expect(stillRunning).toBe(0);
});

test('the keyboard alone completes the main flow', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('time-chip-5')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('time-chip-15')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('energy-chip-medium')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('mode-chip-change-of-pace')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('main-button')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('start-button')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('pause-button')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('resume-button')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('pause-button')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('done-button')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('another-one-button')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('rest-button')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('time-chip-5')).toBeFocused();
  await expect(page.getByTestId('time-chip-15')).toHaveAttribute('aria-checked', 'true');
});

test('nothing scrolls sideways at 320 pixels wide in any step', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  await expect(page.getByTestId('main-button')).toBeVisible();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  await page.getByTestId('time-chip-60').click();
  await page.getByTestId('main-button').click();
  await expect(page.getByTestId('action-card')).toBeVisible();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  await page.getByTestId('try-another-button').click();
  await expect(page.getByTestId('reasons-row')).toBeVisible();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  await page.getByTestId('start-button').click();
  await expect(page.getByTestId('timer-ring')).toBeVisible();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  await page.getByTestId('done-button').click();
  await expect(page.getByTestId('another-one-button')).toBeVisible();
  await page.waitForTimeout(1800);
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  // Every control is at least 44 pixels each way on a phone.
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, a[href]')]
      .filter((n) => n.offsetParent !== null)
      .map((n) => ({ id: n.dataset.testid, ...n.getBoundingClientRect().toJSON() }))
      .filter((r) => r.height < 43.5 || r.width < 43.5)
      .map((r) => r.id),
  );
  expect(small).toEqual([]);
});

test('the main button is usable within 2 seconds on a throttled connection', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (1.6 * 1024 * 1024) / 8,
  });
  const started = Date.now();
  await page.goto('/', { waitUntil: 'commit' });
  await page.getByTestId('main-button').focus({ timeout: 10_000 });
  const elapsed = Date.now() - started;
  await expect(page.getByTestId('main-button')).toBeFocused();
  expect(elapsed).toBeLessThan(2000);
});

test('the layout does not shift while the steps change', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __shift: number };
    w.__shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as Array<{
        value: number;
        hadRecentInput: boolean;
      }>) {
        if (!entry.hadRecentInput) w.__shift += entry.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/');
  await page.getByTestId('time-chip-15').click();
  await page.getByTestId('main-button').click();
  await page.getByTestId('try-another-button').click();
  await page.getByTestId('start-button').click();
  await page.waitForTimeout(2500);
  await page.getByTestId('pause-button').click();
  await page.getByTestId('done-button').click();
  await page.waitForTimeout(1800);
  const shift = await page.evaluate(() => (window as unknown as { __shift: number }).__shift);
  expect(shift).toBeLessThan(0.1);
});
