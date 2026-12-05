import { icon } from '../icons.js';
import { el, backBtn, shake } from '../ui.js';
import { store } from '../store.js';

const attrs = 'autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="next"';

export default function add() {
  const node = el(`
    <section class="screen">
      <div class="bar">${backBtn()}</div>
      <form class="form">
        <input class="field" name="en" placeholder="Anglais" ${attrs}>
        <input class="field fr" name="fr" placeholder="Français" ${attrs.replace('next', 'done')}>
        <button type="submit" aria-label="Enregistrer">${icon('check', 32)}</button>
        <p class="saved" role="status"></p>
      </form>
    </section>`);
  const form = node.querySelector('form');
  const { en, fr } = form.elements;
  let timer;

  en.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); fr.focus(); }
  });
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!en.value.trim()) return shake(en);
    store.add(en.value, fr.value);
    const saved = form.querySelector('.saved');
    saved.textContent = fr.value.trim() ? 'Enregistré' : 'Enregistré, à compléter';
    saved.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => saved.classList.remove('show'), 1500);
    form.reset();
    en.focus();
  };
  setTimeout(() => en.focus(), 50);
  return node;
}
