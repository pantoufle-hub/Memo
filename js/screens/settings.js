import { icon } from '../icons.js';
import { el, backBtn, toast } from '../ui.js';
import { store } from '../store.js';

export default function settings() {
  const node = el(`
    <section class="screen">
      <div class="bar">${backBtn()}</div>
      <textarea class="notes" placeholder="Notes…"></textarea>
      <div class="actions">
        <button data-copy aria-label="Copier les notes">${icon('copy', 28)}Copier</button>
        <button data-clear aria-label="Effacer les notes">${icon('trash', 28)}Effacer</button>
      </div>
    </section>`);
  const notes = node.querySelector('.notes');
  notes.value = store.notes();
  notes.oninput = () => store.setNotes(notes.value);

  node.querySelector('[data-copy]').onclick = async () => {
    try { await navigator.clipboard.writeText(notes.value); toast('Copié'); }
    catch { notes.select(); toast('Sélectionné, copie à la main'); }
  };

  // Effacer comme une vraie saisie : « secouer pour annuler » de l'iPhone fonctionne
  node.querySelector('[data-clear]').onclick = () => {
    if (!notes.value) return;
    notes.focus();
    notes.select();
    if (!document.execCommand('delete')) notes.value = '';
    store.setNotes(notes.value);
    toast('Effacé, secoue l’iPhone pour annuler');
  };

  return node;
}
