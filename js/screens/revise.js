// Révision : Ready ? → 1 Mémoriser → 2 Rappel d'avant → 3 Rappel d'aujourd'hui → 4 Correction → 5 Fin
import { icon } from '../icons.js';
import { el, esc, cap, backBtn, shake, onDoubleTap, editWord } from '../ui.js';
import { store } from '../store.js';
import { pickSession, grade, gradeRows, shuffle } from '../revision.js';

const attrs = 'autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"';

export default function revise({ home }) {
  const root = el(`<section class="screen"></section>`);
  const words = pickSession().map((w) => ({ ...w })); // copies : rien ne touche la bibliothèque avant la fin
  const before = store.lastSession();
  let recall = [];      // mots d'aujourd'hui à rappeler (hors « à compléter »)
  const missed = [];
  // Rien n'est enregistré avant la correction : si on quitte avec la maison, tout est ignoré
  const pending = [];

  const step = (html, onNext, btn = 'next', quit = true) => {
    const homeBtn = quit ? `<button class="quit" aria-label="Annuler la révision">${icon('home', 28)}</button>` : '';
    root.innerHTML = `${html}<div class="foot">${homeBtn}<button class="go" aria-label="Suivant">${icon(btn, 32)}</button></div>`;
    root.querySelector('.foot .go').onclick = onNext;
    if (quit) root.querySelector('.quit').onclick = home;
  };

  // 0. Ready ?
  function ready() {
    // Aucun mot à réviser (bibliothèque vide ou tout est appris)
    if (!words.length) {
      root.innerHTML = `
        <div class="bar">${backBtn()}</div>
        <p class="big ready">Rien à réviser</p>
        <p class="hint">Ajoute des mots avec le +</p>`;
      root.querySelector('[data-back]').onclick = home;
      return;
    }
    root.innerHTML = `
      <div class="bar">${backBtn()}</div>
      <p class="big ready">Ready ?</p>
      <button class="go" aria-label="Commencer">${icon('next', 32)}</button>`;
    root.querySelector('[data-back]').onclick = home;
    root.querySelector('.go').onclick = memorize;
  }

  // 1. Mémoriser (les mots sans traduction doivent être complétés)
  function memorize() {
    const todo = new Set(words.filter((w) => !w.fr).map((w) => w.id));
    const pairs = () => words.map((w) => `
      <div class="pair" data-id="${w.id}">
        <span class="en">${esc(cap(w.en))}</span>
        ${todo.has(w.id)
          ? `<span><input class="fill" data-id="${w.id}" placeholder="Français" ${attrs}></span>`
          : `<span class="fr">${esc(cap(w.fr))}</span>`}
      </div>`).join('');
    step(`<h1 class="title">Mémorise ces mots :</h1><div class="pairs">${pairs()}</div>`, () => {
      const fills = [...root.querySelectorAll('.fill')];
      const empty = fills.filter((f) => !f.value.trim());
      if (empty.length) return empty.forEach(shake);
      fills.forEach((f) => {
        const w = words.find((x) => x.id === f.dataset.id);
        w.fr = f.value; // affiché tout de suite, enregistré seulement à la fin
        pending.push(() => store.update(w.id, { fr: f.value }));
      });
      recall = words.filter((w) => !todo.has(w.id));
      before.length ? recallStep(before, 'Et les mots de la dernière session ?', today, true) : today();
    });
    // Double-tap pour corriger un mot
    onDoubleTap(root.querySelector('.pairs'), '.pair', (p) => {
      if (todo.has(p.dataset.id)) return;
      editWord(p.dataset.id, () => {
        const i = words.findIndex((w) => w.id === p.dataset.id);
        const w = store.get(p.dataset.id);
        if (w) words[i] = { ...w }; else words.splice(i, 1);
        root.querySelector('.pairs').innerHTML = pairs();
      });
    });
  }

  const today = () => recallStep(recall, 'Maintenant les mots d’aujourd’hui :', correction);

  // 2 et 3. Rappel : réécrire les mots anglais.
  // Avec indices (session d'avant) : le français est affiché en face de chaque champ.
  // Sans indice (aujourd'hui) : dans n'importe quel ordre.
  function recallStep(list, title, next, hints = false) {
    if (hints) list = shuffle(list);
    const input = `<input class="blank" ${attrs} enterkeyhint="next">`;
    const body = hints
      ? list.map((w) => `<div class="pair"><span>${input}</span><span class="fr">${esc(cap(w.fr))}</span></div>`).join('')
      : list.map(() => input).join('');
    // Indice du jour : les mots français mélangés, sur une ligne, sous la consigne
    // Une seule ligne ; si elle dépasse la largeur de la consigne : 2 lignes (3 mots puis le reste)
    const fr = shuffle(list).map((w) => `<span>${esc(cap(w.fr))}</span>`);
    const line = (a) => `<span class="clue-line">${a.join('<i>•</i>')}</span>`;
    const clue = hints ? '' : `<p class="clue">${line(fr)}</p>`;
    step(`<h1 class="title">${title}</h1>${clue}<div class="pairs ${hints ? '' : 'recall'}">${body}</div>`, () => {
      const answers = [...root.querySelectorAll('.blank')].map((i) => i.value);
      const res = hints ? gradeRows(list, answers) : grade(list, answers);
      res.passed.forEach((w) => pending.push(() => store.record(w.id, true)));
      res.missed.forEach((m) => pending.push(() => store.record(m.word.id, false)));
      missed.push(...res.missed);
      next();
    }, 'check');
    const clueEl = root.querySelector('.clue');
    if (clueEl && clueEl.scrollWidth > clueEl.clientWidth) {
      const half = Math.ceil(fr.length / 2);
      clueEl.innerHTML = line(fr.slice(0, half)) + line(fr.slice(half));
    }
    const inputs = [...root.querySelectorAll('.blank')];
    inputs.forEach((inp, i) => inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); (inputs[i + 1] || inp).focus(); if (!inputs[i + 1]) inp.blur(); }
    }));
    inputs[0]?.focus();
  }

  // 4. Correction : seulement les mots ratés
  function correction() {
    pending.forEach((save) => save());
    store.setLastSession(recall.map((w) => w.id));
    if (!missed.length) return perfect();
    const rows = missed.map(({ word, answer }) => `
      <div class="fix">
        <span><span class="wrong">${esc(answer || '…')}</span><br><span class="en">${esc(cap(word.en))}</span></span>
        <span><br><span class="fr">${esc(cap(word.fr))}</span></span>
      </div>`).join('');
    step(`<h1 class="title">Petite correction</h1><div class="pairs">${rows}</div>`, end, 'next', false);
    root.classList.add('correction');
  }

  // 5. Fin, retour à l'accueil après 2 s
  // Sans faute : « Perfect! » 1 s, puis la page de fin
  function perfect() {
    root.classList.add('perfect');
    root.innerHTML = `<div class="end"><p class="big">Perfect !</p></div>`;
    setTimeout(end, 1000);
  }

  function end() {
    root.classList.remove('correction', 'perfect');
    root.innerHTML = `<div class="end"><p class="big">See you soooon !</p></div>`;
    setTimeout(home, 2000);
  }

  ready();
  return root;
}
