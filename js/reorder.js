// Bottom-sheet "Sắp xếp lại thói quen": đổi thứ tự bằng nút ↑ ↓
// (kéo-thả HTML5 không chạy trên iOS Safari nên dùng nút cho chắc).

import { glyph, icon } from './icons.js';
import { store } from './store.js';
import { closeSheet, h } from './ui.js';

const dlg = document.getElementById('dlg-reorder');
const listEl = document.getElementById('reorder-list');

function renderList() {
  const habits = store.habits;
  listEl.replaceChildren(...habits.map((hb, i) => h('div', { className: 'ro-row', style: { '--c': hb.color } },
    h('span', { className: 'ro-emoji' }, glyph(hb, 20)),
    h('span', { className: 'ro-text' }, h('span', { className: 'ro-name' }, hb.name), h('span', { className: 'muted small' }, hb.desc || 'Mỗi ngày')),
    h('button', { type: 'button', className: 'ro-btn', disabled: i === 0, 'aria-label': `Đưa ${hb.name} lên`, onclick: () => store.moveHabit(hb.id, -1) }, icon('up', 20)),
    h('button', { type: 'button', className: 'ro-btn', disabled: i === habits.length - 1, 'aria-label': `Đưa ${hb.name} xuống`, onclick: () => store.moveHabit(hb.id, 1) }, icon('down', 20)),
  )));
  if (!habits.length) listEl.replaceChildren(h('p', { className: 'muted center' }, 'Chưa có thói quen nào'));
}

export function initReorder() {
  document.getElementById('btn-reorder-close').append(icon('close', 20));
  document.getElementById('btn-reorder-close').addEventListener('click', () => closeSheet(dlg));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closeSheet(dlg); });
  store.subscribe((c) => { if (dlg.open && c.type === 'reorder') renderList(); });
}

export function openReorder() {
  renderList();
  dlg.showModal();
}
