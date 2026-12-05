// Logique de révision : choix des 5 mots et correction des réponses.
import { store } from './store.js';

export const SESSION_SIZE = 5;

export const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};


// Surtout les mots récents + 1 au hasard parmi à compléter / mal appris / rotation
export function pickSession() {
  const last = new Set(store.lastSession().map((w) => w.id));
  const pool = store.words().filter((w) => w.status !== 'learned');
  // On évite les mots de la dernière session s'il y a assez d'autres mots
  const fresh = pool.filter((w) => !last.has(w.id));
  const base = fresh.length >= SESSION_SIZE ? fresh : pool;

  const picked = [];
  const take = (w) => w && !picked.includes(w) && picked.length < SESSION_SIZE && picked.push(w);

  const extra = base.filter((w) => !w.fr || w.status === 'review' || w.status === 'rotation');
  take(shuffle(extra)[0]);

  base.filter((w) => w.fr && w.status === 'new').sort((a, b) => b.created - a.created).forEach(take);
  shuffle(base.filter((w) => w.status === 'review')).forEach(take);
  shuffle(base).forEach(take);
  // Toujours 5 mots : on complète avec des mots appris (étoilés) pris au hasard
  shuffle(store.words().filter((w) => w.status === 'learned' && !last.has(w.id))).forEach(take);
  shuffle(store.words().filter((w) => w.status === 'learned')).forEach(take);

  return shuffle(picked);
}

export const normalize = (s) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();

// « to » devant un verbe : facultatif pour le tri et la correction
export const stripTo = (s) => normalize(s).replace(/^to /, '');

function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

// Réponses en anglais, dans n'importe quel ordre. Renvoie les mots réussis et ratés.
export function grade(words, answers) {
  const left = [...words];
  const wrong = [];
  for (const a of answers.map((x) => x.trim()).filter(Boolean)) {
    const i = left.findIndex((w) => stripTo(w.en) === stripTo(a));
    if (i >= 0) left.splice(i, 1);
    else wrong.push(a);
  }
  const missed = left.map((w) => ({ word: w, answer: '' }));
  // On rapproche chaque erreur du mot raté le plus proche, pour la correction
  for (const a of wrong) {
    let best = null;
    for (const m of missed)
      if (!m.answer && (!best || distance(normalize(a), normalize(m.word.en)) < distance(normalize(a), normalize(best.word.en)))) best = m;
    if (best) best.answer = a;
  }
  const missedIds = new Set(left.map((w) => w.id));
  return { passed: words.filter((w) => !missedIds.has(w.id)), missed };
}

// Réponses ligne à ligne (rappel avec indice) : chaque champ correspond à un mot
export function gradeRows(words, answers) {
  const passed = [], missed = [];
  words.forEach((w, i) => (stripTo(answers[i] || '') === stripTo(w.en) && answers[i].trim() ? passed.push(w) : missed.push({ word: w, answer: (answers[i] || '').trim() })));
  return { passed, missed };
}
