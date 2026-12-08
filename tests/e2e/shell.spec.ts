import { expect, test } from '@playwright/test';

test('shell loads with no console errors and no outside request', async ({ page }) => {
  const errors: string[] = [];
  const outside: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.hostname !== 'localhost' && !r.url().startsWith('data:')) outside.push(r.url());
  });
  await page.goto('/');
  await expect(page.getByTestId('app-root')).toHaveAttribute('data-ready', 'true');
  expect(errors).toEqual([]);
  expect(outside).toEqual([]);
});

test('under reduced motion no animation runs', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === 'running').length,
  );
  expect(running).toBe(0);
});
