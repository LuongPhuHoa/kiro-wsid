// Registers the timer and history providers on the shared message channel (contract C3).
// Called once at app start. The screens never import these classes; they use the channel.

import { channel as sharedChannel, type MessageChannel } from './contracts';
import { CompletionHistory } from './history';
import { TimerSession } from './timer';

export interface TimerAndHistory {
  timer: TimerSession;
  history: CompletionHistory;
  /** Stop answering and ticking. Used by tests. */
  dispose: () => void;
}

export function registerTimerAndHistory(
  channel: MessageChannel = sharedChannel,
  clock: () => number = Date.now,
): TimerAndHistory {
  const timer = new TimerSession(channel, clock);
  // BR3.3: the one place the two parts meet. A saved finish closes the timer through this
  // function, so CompletionHistory never imports TimerSession's code.
  const history = new CompletionHistory(channel, clock, () => timer.close());
  const offs = [timer.register(), history.register()];
  return {
    timer,
    history,
    dispose: () => {
      offs.forEach((off) => off());
      timer.dispose();
    },
  };
}
