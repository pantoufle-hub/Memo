// Petits outils d'interface partagés par les écrans.
import { icon } from './icons.js';
import { store } from './store.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Affichage avec majuscule (le mot reste enregistré tel quel)
export const cap = (s) => (s ? s[0].toLocaleUpperCase('fr') + s.slice(1) : s);

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export const backBtn = () => `<button data-back aria-label="Retour">${icon('back', 32)}</button>`;

let toastTimer;
export function toast(text) {
  const t = document.getElementById('toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1400);
}

// Champ en erreur : rouge + secousse (iOS ne permet pas de vibrer)
export function shake(node) {
  node.classList.add('error');
  node.classList.remove('shake');
  void node.offsetWidth;
  node.classList.add('shake');
  node.addEventListener('input', () => node.classList.remove('error'), { once: true });
}

// Double-tap fait maison (Safari iOS ne déclenche pas dblclick de façon fiable)
export function onDoubleTap(root, selector, fn) {
  let last = { node: null, time: 0 };
  root.addEventListener('click', (e) => {
    const node = e.target.closest(selector);
    if (!node) return;
    const now = Date.now();
    if (last.node === node && now - last.time < 350) {
      last = { node: null, time: 0 };
      fn(node);
    } else last = { node, time: now };
  });
}

// Feuille d'édition d'un mot : modifier ou supprimer
export function editWord(id, onDone) {
  const w = store.get(id);
  if (!w) return;
  const sheet = el(`
    <div class="sheet">
      <div class="sheet-card">
        <div class="bar">
          <button data-close aria-label="Fermer">${icon('close', 28)}</button>
          <button data-del aria-label="Supprimer">${icon('trash', 28)}</button>
        </div>
        <input class="field" name="en" value="${esc(w.en)}" placeholder="Anglais" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false">
        <input class="field fr" name="fr" value="${esc(w.fr)}" placeholder="Français" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false">
        <button data-ok aria-label="Valider">${icon('check', 32)}</button>
      </div>
    </div>`);
  const en = sheet.querySelector('[name=en]');
  const fr = sheet.querySelector('[name=fr]');
  const close = () => { sheet.remove(); onDone?.(); };
  sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });
  sheet.querySelector('[data-close]').onclick = close;
  sheet.querySelector('[data-del]').onclick = () => {
    if (confirm(`Supprimer « ${w.en} » ?`)) { store.remove(id); close(); }
  };
  sheet.querySelector('[data-ok]').onclick = () => {
    if (!en.value.trim()) return shake(en);
    store.update(id, { en: en.value, fr: fr.value });
    close();
  };
  document.body.append(sheet);
  en.focus();
}
