// =====================================================================
// Legal: Impressum and Datenschutzerklärung as in-game dialogs. The texts
// live once in src/legal.html; the build embeds them (template#legal-src)
// and also writes impressum.html / datenschutz.html for direct links.
// =====================================================================
const Legal = {
  section(kind) {
    const t = document.getElementById('legal-src');
    return t && t.content ? t.content.querySelector('section[data-legal="' + kind + '"]') : null;
  },
  open(kind) {
    const s = Legal.section(kind);
    if (!s) { location.href = kind + '.html'; return; }
    const other = kind === 'impressum' ? 'datenschutz' : 'impressum';
    const body = h('div', { class: 'modal-body legal' });
    body.append(s.cloneNode(true));
    const m = h('div', { class: 'modal small', role: 'dialog', 'aria-label': s.dataset.title },
      h('div', { class: 'modal-head' }, h('h2', { text: s.dataset.title }), h('button', { class: 'icon-btn small', 'aria-label': 'Schließen', onclick: () => UI.closeModal() }, '✕')),
      body,
      h('div', { class: 'modal-foot' }, h('button', { class: 'btn', onclick: () => Legal.open(other) }, other === 'impressum' ? 'Impressum' : 'Datenschutz'), h('button', { class: 'btn accent', onclick: () => UI.closeModal() }, 'Schließen')));
    UI.openModal(m);
  },
  // links with data-legal-open open the dialog; without script they lead to the standalone pages
  bind(root) {
    for (const a of (root || document).querySelectorAll('[data-legal-open]')) a.addEventListener('click', e => { e.preventDefault(); Legal.open(a.dataset.legalOpen); });
  }
};
