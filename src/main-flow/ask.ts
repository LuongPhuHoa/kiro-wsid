// Asking for a suggestion, shared by the Context step, the Suggestion step and the Done step.
// Only the newest reply changes the screen (the latest-reply rule).

import { NoFitError, type ReasonChip } from '../contracts';
import type { Flow } from './flow';

function failed(flow: Flow, error: unknown): void {
  if (error instanceof NoFitError) {
    if (error.reason === 'time-missing') flow.goContext({ pickTime: true });
    else flow.goNoFit(error.reason);
    return;
  }
  flow.goNoFit('failed');
}

/** The first suggestion for the chosen context, exactly as chosen. */
export async function askForSuggestion(flow: Flow): Promise<void> {
  const { time, energy, mode } = flow.choices;
  if (!time) {
    flow.goContext({ pickTime: true });
    return;
  }
  const current = flow.latest.begin();
  try {
    const reply = await flow.channel.request('suggestion/request', { time, energy, mode });
    if (!current()) return;
    flow.goSuggestion({ ...reply, reasonsRow: false });
  } catch (error) {
    if (current()) failed(flow, error);
  }
}

/**
 * Try another (no reason) or a reason chip. After Try another the reasons row is offered for the
 * card just replaced; a reason chip replaces the card at once and the row waits for the next
 * Try another (Q1 A).
 */
export async function askForNext(flow: Flow, reasonChip?: ReasonChip): Promise<void> {
  const current = flow.latest.begin();
  try {
    const reply = await flow.channel.request('suggestion/next', reasonChip ? { reasonChip } : {});
    if (!current()) return;
    flow.goSuggestion({ ...reply, reasonsRow: reasonChip === undefined });
  } catch (error) {
    if (current()) failed(flow, error);
  }
}
