import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';

// Empty shell. The screens are mounted by u4-main-flow and the Units after it.
const root = document.querySelector<HTMLElement>('[data-testid="app-root"]');
if (root) root.dataset.ready = 'true';
