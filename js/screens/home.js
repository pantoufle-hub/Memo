import { icon } from '../icons.js';
import { el } from '../ui.js';
import { canRevise } from '../revision.js';

export const VERSION = '1.6'; // à changer à chaque mise en ligne, avec sw.js

export default function home({ go }) {
  const node = el(`
    <section class="screen">
      <div class="home-row">
        <button data-to="library" aria-label="Bibliothèque">${icon('book', 36)}</button>
        <button data-to="add" aria-label="Ajouter un mot">${icon('plusCircle', 48)}</button>
        <button data-to="revise" aria-label="Réviser" ${canRevise() ? '' : 'disabled'}>${icon('cap', 44)}</button>
      </div>
      <span class="version">v${VERSION}</span>
      <button class="home-gear" data-to="settings" aria-label="Réglages">${icon('gear', 28)}</button>
    </section>`);
  node.querySelectorAll('[data-to]').forEach((b) => (b.onclick = () => go(b.dataset.to)));
  return node;
}
