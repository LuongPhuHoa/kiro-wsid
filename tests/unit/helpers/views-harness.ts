import { expect } from 'vitest';
import { renderMyActionsView } from '../../../src/my-actions';
import { renderPacksView } from '../../../src/packs';
import { boot, settle, type BootOptions, type Harness } from './app-harness';

/** Start the app and mount both views through the frame, as src/views.ts does. */
export async function bootViews(options: BootOptions = {}): Promise<Harness> {
  const h = await boot(options);
  const deps = { frame: h.app, channel: h.ch };
  h.app.mountView({
    id: 'packs',
    title: 'Starter packs',
    render: (root) => renderPacksView(root, deps),
  });
  h.app.mountView({
    id: 'my-actions',
    title: 'My actions',
    render: (root) => renderMyActionsView(root, deps),
  });
  return h;
}

/** Open a view by its route and let its first reads finish. */
export async function openView(h: Harness, id: 'packs' | 'my-actions'): Promise<void> {
  window.location.hash = `#/${id}`;
  await settle();
  await settle();
  expect(h.get(`view-${id}`)).not.toBeNull();
}

export async function leaveView(): Promise<void> {
  window.location.hash = '';
  await settle();
}

/** Put text in a field the way a person does. */
export function typeInto(h: Harness, testid: string, value: string): void {
  const input = h.need(testid) as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

export const focusedTestId = (): string | null =>
  document.activeElement?.getAttribute('data-testid') ?? null;
