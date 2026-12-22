import './data-global.js';
import './styles.css';
import { registerSW } from 'virtual:pwa-register';
import { checkOnReturn } from './lib/update.js';
import './legacy/app.js';

// Update flow: show the existing banner, and only swap workers when the user taps it.
const updateSW = registerSW({
  onNeedRefresh() { document.querySelector('#refresh19').hidden = false; },
  onRegisteredSW(url, registration) { checkOnReturn(registration, document); },
});
document.addEventListener('click', e => {
  if (e.target.closest('#refresh19')) { e.stopPropagation(); updateSW(true); }
}, true);
