// Hộp thoại thêm / sửa / xoá / sắp xếp thói quen.

import { bestStreak, countInLastDays, currentStreak, today } from './date.js';
import { PALETTE, store } from './store.js';
import { h } from './views.js';

const EMOJIS = ['✅', '🎸', '🧘', '📖', '💧', '🏃', '💪', '🧠', '📝', '🇬🇧', '💻', '🛏️', '🥗', '🚭', '💰', '🎯'];

const dlg = document.getElementById('dlg-editor');
const form = document.getElementById('form-editor');
const statsEl = document.getElementById('editor-stats');
const colorBox = document.getElementById('color-picks');
const reorderRow = document.getElementById('editor-reorder');
const btnDelete = document.getElementById('btn-delete');

let editingId = null;
let selectedColor = PALETTE[0];

/** Lấy đúng 1 "ký tự hiển thị" — emoji như 🧘‍♂️ gồm nhiều code point. */
function firstGrapheme(str) {
  const s = str.trim();
  if (!s) return '';
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const first = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)[Symbol.iterator]().next();
    return first.value?.segment ?? '';
  }
  return Array.from(s)[0];
}

function selectColor(color) {
  selectedColor = color;
  for (const b of colorBox.children) b.setAttribute('aria-checked', String(b.dataset.color === color));
}

function renderStats(habit) {
  const set = habit.done;
  const items = [
    ['Chuỗi', currentStreak(set, today())],
    ['Dài nhất', bestStreak(set)],
    ['Tổng ngày', set.size],
    ['30 ngày qua', `${Math.round((countInLastDays(set, 30) / 30) * 100)}%`],
  ];
  statsEl.replaceChildren(...items.map(([label, value]) =>
    h('div', { className: 'stat' }, h('b', {}, String(value)), h('span', {}, label))));
}

export function openEditor(id = null) {
  const habit = id ? store.getHabit(id) : null;
  editingId = habit?.id ?? null;

  document.getElementById('editor-title').textContent = habit ? 'Sửa thói quen' : 'Thói quen mới';
  form.elements.name.value = habit?.name ?? '';
  form.elements.desc.value = habit?.desc ?? '';
  form.elements.emoji.value = habit?.emoji ?? '✅';
  // Thói quen mới: tự chọn màu kế tiếp trong bảng để các thẻ khác màu nhau.
  selectColor(habit?.color ?? PALETTE[store.habits.length % PALETTE.length]);

  statsEl.hidden = !habit;
  reorderRow.hidden = !habit;
  btnDelete.hidden = !habit;
  if (habit) renderStats(habit);

  form.elements.name.setCustomValidity('');
  dlg.showModal();
  // Sửa: focus tiêu đề để iPhone không bật bàn phím; thêm mới: focus ô tên luôn.
  (habit ? document.getElementById('editor-title') : form.elements.name).focus();
}

export function initEditor(onError) {
  document.getElementById('emoji-picks').append(...EMOJIS.map((e) =>
    h('button', { type: 'button', dataset: { emoji: e }, 'aria-label': `Chọn ${e}` }, e)));
  colorBox.append(...PALETTE.map((c) => {
    const b = h('button', { type: 'button', role: 'radio', dataset: { color: c }, 'aria-label': c });
    b.style.background = c;
    return b;
  }));

  document.getElementById('emoji-picks').addEventListener('click', (e) => {
    const b = e.target.closest('[data-emoji]');
    if (b) form.elements.emoji.value = b.dataset.emoji;
  });
  colorBox.addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]');
    if (b) selectColor(b.dataset.color);
  });
  reorderRow.addEventListener('click', (e) => {
    const b = e.target.closest('[data-move]');
    if (b && editingId) store.moveHabit(editingId, Number(b.dataset.move));
  });
  document.getElementById('btn-cancel').addEventListener('click', () => dlg.close());
  // Bấm ra vùng tối bên ngoài để đóng.
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  btnDelete.addEventListener('click', () => {
    const habit = editingId && store.getHabit(editingId);
    if (!habit) return;
    if (!confirm(`Xoá "${habit.name}" và toàn bộ lịch sử ${habit.done.size} ngày? Không hoàn tác được.`)) return;
    store.deleteHabit(habit.id);
    dlg.close();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.elements.name.value.trim();
    if (!name) {
      form.elements.name.setCustomValidity('Nhập tên thói quen');
      form.elements.name.reportValidity();
      return;
    }
    const data = {
      name,
      desc: form.elements.desc.value,
      emoji: firstGrapheme(form.elements.emoji.value) || '✅',
      color: selectedColor,
    };
    try {
      if (editingId) store.updateHabit(editingId, data);
      else store.addHabit(data);
      dlg.close();
    } catch (err) {
      onError(err.message);
    }
  });
  form.elements.name.addEventListener('input', () => form.elements.name.setCustomValidity(''));
}
