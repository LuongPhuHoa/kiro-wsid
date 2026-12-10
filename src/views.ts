// Registers the views of u5-packs-and-my-actions with the app frame (contract C4): the Starter
// packs view and the My actions view, and the two links to them in the top bar.

import type { AppFrame, MessageChannel } from './contracts';
import { renderMyActionsView } from './my-actions';
import { renderPacksView } from './packs';

export function registerViews(frame: AppFrame, channel: MessageChannel): void {
  const deps = { frame, channel };
  frame.mountView({
    id: 'packs',
    title: 'Starter packs',
    render: (root) => renderPacksView(root, deps),
  });
  frame.mountView({
    id: 'my-actions',
    title: 'My actions',
    render: (root) => renderMyActionsView(root, deps),
  });
  frame.setTopBarLink({ id: 'packs', label: 'Starter packs' });
  frame.setTopBarLink({ id: 'my-actions', label: 'My actions' });
}
