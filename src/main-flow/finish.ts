// The finish that leads to the Done step (functional spec W7), shared by the card, the timer and
// the end message.

import type { Flow } from './flow';

export interface FinishOptions {
  /** The pack of the action; empty or absent for the person's own action. */
  packId?: string;
  /** True when a timer is running or paused behind this press. */
  fromTimer: boolean;
}

/**
 * Done from the card, a running or paused timer or the end message. The record also closes the
 * timer. When the finish cannot be saved the Done step is still shown with a plain note, and a
 * timer is stopped so it is not left running behind it; the action is not counted.
 */
export async function finishAction(flow: Flow, options: FinishOptions): Promise<void> {
  flow.latest.invalidate();
  try {
    await flow.channel.request('history/record', {
      finishedAt: new Date(flow.now()).toISOString(),
      ...(options.packId ? { packId: options.packId } : {}),
    });
  } catch {
    flow.goDone(true);
    if (options.fromTimer) {
      try {
        await flow.channel.request('timer/control', { command: 'stop' });
      } catch {
        // No timer is left to stop, or it cannot be changed; the note above already says so.
      }
    }
    return;
  }
  flow.goDone(false);
}
