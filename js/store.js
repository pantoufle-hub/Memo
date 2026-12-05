// Données locales : mots, notes, dernière session. Tout est dans localStorage.
const KEY = 'memo.v1';

const empty = () => ({ version: 1, words: [], notes: '', lastSession: [] });

// Majuscule en début de mot, à l'enregistrement
const cap = (s) => { s = s.trim(); return s ? s[0].toLocaleUpperCase('fr') + s.slice(1) : s; };

let data = load();
// Mots enregistrés avant la 1.5 : on leur met aussi la majuscule
data.words.forEach((w) => { w.en = cap(w.en); w.fr = cap(w.fr); });

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    return empty();
  }
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(data));
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Statuts : 'new' (jamais révisé), 'rotation' (validé), 'review' (mal appris), 'learned' (appris)
export const store = {
  words: () => data.words,
  get: (id) => data.words.find((w) => w.id === id),

  add(en, fr) {
    const w = { id: uid(), en: cap(en), fr: cap(fr), created: Date.now(), status: 'new', streak: 0 };
    data.words.push(w);
    save();
    return w;
  },

  update(id, fields) {
    const w = store.get(id);
    if (!w) return;
    Object.assign(w, fields);
    w.en = cap(w.en);
    w.fr = cap(w.fr);
    save();
  },

  remove(id) {
    data.words = data.words.filter((w) => w.id !== id);
    data.lastSession = data.lastSession.filter((x) => x !== id);
    save();
  },

  // Résultat d'un rappel : 3 validations d'affilée = appris
  record(id, ok) {
    const w = store.get(id);
    if (!w) return;
    if (ok) {
      w.streak = (w.streak || 0) + 1;
      w.status = w.streak >= 3 ? 'learned' : 'rotation';
    } else {
      w.streak = 0;
      w.status = 'review';
    }
    w.seen = Date.now();
    save();
  },

  lastSession: () => data.lastSession.map(store.get).filter((w) => w && w.status !== 'learned'),
  setLastSession(ids) {
    data.lastSession = ids;
    save();
  },

  notes: () => data.notes,
  setNotes(t) {
    data.notes = t;
    save();
  },

  exportJSON: () => JSON.stringify({ ...data, exported: new Date().toISOString() }, null, 2),

  importJSON(text) {
    const d = JSON.parse(text);
    if (!d || !Array.isArray(d.words)) throw new Error('format');
    data = { ...empty(), ...d };
    delete data.exported;
    save();
  },
};
