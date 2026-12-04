// Navigation entre les écrans. Chaque écran est une fonction qui renvoie un élément.
import home from './screens/home.js';
import add from './screens/add.js';
import library from './screens/library.js';
import settings from './screens/settings.js';
import revise from './screens/revise.js';

const screens = { home, add, library, settings, revise };
const app = document.getElementById('app');
const history = [];

export function go(name, opts) {
  history.push(name);
  show(name, opts);
}

export function back() {
  history.pop();
  show(history.at(-1) || 'home');
}

export function home_() {
  history.length = 0;
  go('home');
}

function show(name, opts) {
  const node = screens[name]({ go, back, home: home_, ...opts });
  node.querySelectorAll('[data-back]').forEach((b) => (b.onclick = back));
  app.replaceChildren(node);
  document.getElementById('toast').classList.remove('show');
}

go('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
