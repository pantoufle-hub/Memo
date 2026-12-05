import { icon } from '../icons.js';
import { el, esc, cap, backBtn, onDoubleTap, editWord } from '../ui.js';
import { store } from '../store.js';
import { normalize, stripTo } from '../revision.js';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
let sortBy = 'en'; // gardé entre deux visites

export default function library({ go }) {
  const node = el(`
    <section class="screen">
      <div class="bar">
        ${backBtn()}
        <button class="mid" data-swap aria-label="Trier par l'autre langue">${icon('swap', 38)}</button>
        <button data-add aria-label="Ajouter">${icon('plus', 32)}</button>
      </div>
      <div class="search-wrap">
        ${icon('search', 14)}
        <input class="search" type="search" placeholder="" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
      </div>
      <div class="list"></div>
      <div class="index">${LETTERS.map((l) => `<span>${l}</span>`).join('')}</div>
    </section>`);
  const list = node.querySelector('.list');
  const search = node.querySelector('.search');

  // Tri sans le « to » des verbes : « to borrow » est rangé à B
  const key = (w) => (w[sortBy] ? (sortBy === 'en' ? stripTo(w.en) : normalize(w.fr)) : '\uffff');

  function render() {
    const q = normalize(search.value);
    const other = sortBy === 'en' ? 'fr' : 'en';
    const words = store.words()
      .filter((w) => !q || normalize(w.en).includes(q) || normalize(w.fr).includes(q))
      .sort((a, b) => key(a).localeCompare(key(b), 'fr', { sensitivity: 'base' }));

    if (!words.length) {
      list.innerHTML = `<p class="empty">${q ? 'Aucun mot trouvé' : 'Aucun mot pour l’instant'}</p>`;
      return;
    }
    let html = '';
    let current = null;
    for (const w of words) {
      const first = key(w)[0]?.toUpperCase();
      const letter = LETTERS.includes(first) ? first : '#';
      if (letter !== current) {
        html += `<h2 class="sec" data-letter="${letter}">${letter}</h2>`;
        current = letter;
      }
      const cell = (lang) => `<span class="${lang}">${esc(cap(w[lang]) || '…')}</span>`;
      html += `<div class="row" data-id="${w.id}">
        ${cell(sortBy).replace('class="', 'class="a ')}
        <span class="star">${w.status === 'learned' ? icon('star', 14) : ''}</span>
        ${cell(other).replace('class="', 'class="b ')}
      </div>`;
    }
    list.innerHTML = html;
  }

  // Index A–Z : toucher ou glisser pour aller à une lettre
  const index = node.querySelector('.index');
  const jump = (e) => {
    const t = e.touches ? e.touches[0] : e;
    const span = document.elementFromPoint(t.clientX, t.clientY);
    if (!span || span.parentNode !== index) return;
    const i = LETTERS.indexOf(span.textContent);
    const secs = [...list.querySelectorAll('.sec')];
    const target = secs.find((s) => s.dataset.letter === '#' || LETTERS.indexOf(s.dataset.letter) >= i);
    if (target) list.scrollTop = target.offsetTop;
    e.preventDefault();
  };
  index.addEventListener('touchstart', jump, { passive: false });
  index.addEventListener('touchmove', jump, { passive: false });
  index.addEventListener('click', jump);

  // La flèche fait un demi-tour : les deux flèches échangent leur place et leur sens
  const swap = node.querySelector('[data-swap]');
  swap.classList.toggle('turned', sortBy === 'fr');
  swap.onclick = () => {
    sortBy = sortBy === 'en' ? 'fr' : 'en';
    swap.classList.toggle('turned', sortBy === 'fr');
    render();
    list.scrollTop = 0;
  };
  node.querySelector('[data-add]').onclick = () => go('add');
  search.oninput = render;
  onDoubleTap(list, '.row', (row) => editWord(row.dataset.id, render));

  render();
  return node;
}
