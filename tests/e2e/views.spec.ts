import { expect, test, type Page } from '@playwright/test';

const PACKS = ['deep-work-warmup', 'quick-reset', 'tiny-tidy', 'creative-spark', 'weekend-leisure'];

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** The open view, so test ids that the hidden main screen also uses are found once. */
const view = (page: Page) => page.getByTestId('view');

async function ready(page: Page, hash = ''): Promise<void> {
  await page.goto(`/${hash}`);
  await expect(page.getByTestId('app-root')).toHaveAttribute('data-ready', 'true');
}

async function addAction(page: Page, name: string, minutes: string): Promise<void> {
  await view(page).getByTestId('add-action').click();
  await view(page).getByTestId('action-name').fill(name);
  await view(page).getByTestId('action-duration').fill(minutes);
  await view(page).getByTestId('save-action').click();
  await expect(view(page).getByTestId('action-form')).toHaveCount(0);
}

test('both views are reached from the top bar and Back returns to the main screen', async ({
  page,
}) => {
  await ready(page);
  await page.getByTestId('top-link-packs').click();
  await expect(page.getByTestId('packs-heading')).toBeFocused();
  await expect(view(page).locator('[role="switch"]')).toHaveCount(5);
  await page.getByTestId('back-link').click();
  await expect(page.getByTestId('flow')).toBeVisible();
  await expect(page.getByTestId('step-heading')).toBeFocused();

  await page.getByTestId('top-link-my-actions').click();
  await expect(page.getByTestId('my-actions-heading')).toBeFocused();
  await expect(page.getByTestId('actions-empty-note')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('flow')).toBeVisible();
});

test('a pack switched off and on is remembered after a reload, and works with the keyboard', async ({
  page,
}) => {
  await ready(page, '#/packs');
  const tidy = page.getByTestId('pack-switch-tiny-tidy');
  await tidy.focus();
  await page.keyboard.press('Space');
  await expect(tidy).toHaveAttribute('aria-checked', 'false');
  await page.reload();
  await expect(page.getByTestId('pack-switch-tiny-tidy')).toHaveAttribute('aria-checked', 'false');
  await page.getByTestId('pack-switch-tiny-tidy').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('pack-switch-tiny-tidy')).toHaveAttribute('aria-checked', 'true');
  await page.reload();
  await expect(page.getByTestId('pack-switch-tiny-tidy')).toHaveAttribute('aria-checked', 'true');

  await page.getByTestId('kind-chip-eat').click();
  await page.reload();
  await expect(page.getByTestId('kind-chip-eat')).toHaveAttribute('aria-checked', 'true');
});

test('an action is added, edited and deleted with the keyboard only', async ({ page }) => {
  await ready(page, '#/my-actions');
  await page.getByTestId('add-action').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('action-name')).toBeFocused();
  await page.keyboard.type('Read 10 pages');
  await page.keyboard.press('Tab');
  await page.keyboard.type('10');
  // Energy (Medium is chosen), More options, then Save.
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowLeft');
  await expect(view(page).getByTestId('energy-chip-low')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('save-action')).toBeFocused();
  await page.keyboard.press('Enter');
  const row = view(page).locator('[data-testid^="row-"]');
  await expect(row).toHaveCount(1);
  await expect(row).toBeFocused();
  await expect(row).toContainText('Read 10 pages');
  await expect(row).toContainText('10 min');
  await expect(row).toContainText('Low');
  await expect(page.getByTestId('announcer')).toHaveText('Saved Read 10 pages');

  // Edit: Tab to Edit, change the name, save with Enter.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('action-name')).toBeFocused();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Read 20 pages');
  await page.keyboard.press('Enter');
  await expect(row).toContainText('Read 20 pages');
  await expect(view(page).locator('[data-testid^="row-"]')).toHaveCount(1);

  // Delete: Tab to Edit and Delete, confirm (focus starts on Keep).
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(view(page).locator('[data-testid^="keep-"]')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(row).toHaveCount(0);
  await expect(page.getByTestId('add-action')).toBeFocused();
  await expect(page.getByTestId('announcer')).toHaveText('Deleted Read 20 pages');
  await expect(page.getByTestId('actions-empty-note')).toBeVisible();
});

test('an added action is suggested with every pack off and the kind on All', async ({ page }) => {
  await ready(page, '#/packs');
  for (const id of PACKS) await page.getByTestId(`pack-switch-${id}`).click();
  await expect(page.getByTestId('packs-off-note')).toBeVisible();
  await page.getByTestId('back-link').click();

  await page.getByTestId('top-link-my-actions').click();
  await addAction(page, 'Zebra stretch', '10');
  await page.getByTestId('back-link').click();

  await page.getByTestId('time-chip-15').click();
  await page.getByTestId('main-button').click();
  await expect(page.getByTestId('action-card')).toContainText('Zebra stretch');
});

test('neither view scrolls sideways at 320 pixels', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await ready(page, '#/packs');
  await expect(view(page).locator('[role="switch"]')).toHaveCount(5);
  expect(await sideways(page)).toBeLessThanOrEqual(0);

  await page.getByTestId('back-link').click();
  await page.getByTestId('top-link-my-actions').click();
  await addAction(page, 'A very long name Supercalifragilisticexpialidocious_and', '120');
  await view(page).getByTestId('add-action').click();
  await view(page).getByTestId('more-options').click();
  await expect(view(page).getByTestId('kind-option-play')).toBeVisible();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  await view(page).getByTestId('cancel-action').click();
  await view(page).locator('[data-testid^="delete-"]').click();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});
