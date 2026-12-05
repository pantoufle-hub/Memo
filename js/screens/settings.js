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
        <button data-export>${icon('export', 28)}Exporter</button>
        <button data-import>${icon('import', 28)}Importer</button>
      </div>
      <input type="file" accept="application/json,.json" hidden>
    </section>`);
  const notes = node.querySelector('.notes');
  const file = node.querySelector('input[type=file]');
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

  // Export : feuille de partage iOS -> « Enregistrer dans Fichiers » -> iCloud Drive
  node.querySelector('[data-export]').onclick = async () => {
    const name = `memo-${new Date().toISOString().slice(0, 10)}.json`;
    const blob = new Blob([store.exportJSON()], { type: 'application/json' });
    const f = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f] }); } catch {}
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  node.querySelector('[data-import]').onclick = () => file.click();
  file.onchange = async () => {
    const f = file.files[0];
    file.value = '';
    if (!f || !confirm('Remplacer tous tes mots et notes par ceux du fichier ?')) return;
    try {
      store.importJSON(await f.text());
      notes.value = store.notes();
      toast(`${store.words().length} mots importés`);
    } catch { toast('Fichier illisible'); }
  };
  return node;
}
