// Registers every core-logic provider on the shared message channel (contract C2).
// Called once at app start. The screens never import these classes; they use the channel.

import { channel as sharedChannel, type MessageChannel } from './contracts';
import { ActionLibrary } from './library';
import { Preferences } from './preferences';
import { Recommender, type Random } from './recommender';

export interface CoreLogic {
  preferences: Preferences;
  library: ActionLibrary;
  recommender: Recommender;
  /** Stop answering and listening. Used by tests. */
  dispose: () => void;
}

export function registerCoreLogic(
  channel: MessageChannel = sharedChannel,
  random: Random = Math.random,
): CoreLogic {
  const preferences = new Preferences(channel);
  const library = new ActionLibrary(channel);
  const recommender = new Recommender(preferences, library, channel, random);
  const offs = [preferences.register(), library.register(), recommender.register()];
  return { preferences, library, recommender, dispose: () => offs.forEach((off) => off()) };
}
