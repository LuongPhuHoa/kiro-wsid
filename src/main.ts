import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/main-flow.css';
import './styles/views.css';
import { startApp } from './app';
import { channel } from './contracts';
import { registerCoreLogic } from './core-logic';
import { registerTimerAndHistory } from './timer-and-history';
import { registerViews } from './views';

// The providers behind the suggestions answer on the shared message channel (contract C2).
registerCoreLogic();
// The timer and the record of finished actions answer on the same channel (contract C3).
registerTimerAndHistory();

// The frame starts after the providers are registered, so its first `preferences/get` and
// `timer/get` find them. The other Units mount their views through the frame (contract C4).
const root = document.querySelector<HTMLElement>('[data-testid="app-root"]');
if (root) {
  startApp({ root })
    .then((app) => registerViews(app, channel))
    .catch(() => {
      // The frame could not start; the page stays empty rather than showing a technical message.
      root.dataset.ready = 'false';
    });
}
