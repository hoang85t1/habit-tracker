// Bottom-sheet thêm / sửa / xoá thói quen, có xem trước thẻ ngay khi chỉnh.

import { bestStreak, countInLastDays, currentStreak, today } from './date.js';
import { HABIT_ICONS, HABIT_ICON_KEYS } from './habit-icons.js';
import { glyph, habitIconSvg, icon } from './icons.js';
import { PALETTE, store } from './store.js';
import { closeSheet, h } from './ui.js';

const dlg = document.getElementById('dlg-editor');
const form = document.getElementById('form-editor');
const statsEl = document.getElementById('editor-stats');
const colorBox = document.getElementById('color-picks');
const iconBox = document.getElementById('icon-picks');
const previewEl = document.getElementById('editor-preview');
const btnDelete = document.getElementById('btn-delete');

let editingId = null;
let selectedColor = PALETTE[0];
let selectedIcon = null; // key trong HABIT_ICONS; null = giữ emoji cũ
let fallbackEmoji = '✅';

function selectColor(color) {
  selectedColor = color;
  for (const b of colorBox.children) b.setAttribute('aria-checked', String(b.dataset.color === color));
  iconBox.style.setProperty('--c', color);
  renderPreview();
}

function selectIcon(key) {
  selectedIcon = key;
  for (const b of iconBox.children) b.setAttribute('aria-checked', String(b.dataset.icon === key));
  renderPreview();
}

/** Thẻ xem trước giống hệt thẻ ngoài danh sách (trạng thái đã xong). */
function renderPreview() {
  const name = form.elements.name.value.trim() || 'Tên thói quen';
  const desc = form.elements.desc.value.trim() || 'Mỗi ngày';
  const fake = { icon: selectedIcon, emoji: fallbackEmoji };
  previewEl.replaceChildren(h('div', { className: 'habit is-done preview', style: { '--c': selectedColor } },
    h('span', { className: 'habit-fill' }),
    h('div', { className: 'habit-main' },
      h('span', { className: 'habit-icon' }, glyph(fake, 24)),
      h('span', { className: 'habit-text' }, h('span', { className: 'habit-name' }, name), h('span', { className: 'habit-sub' }, desc))),
    h('span', { className: 'habit-check' }, icon('check', 26))));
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
  fallbackEmoji = habit?.emoji ?? '✅';
  // Thói quen mới: màu kế tiếp trong bảng + icon mặc định để các thẻ khác nhau.
  selectColor(habit?.color ?? PALETTE[store.habits.length % PALETTE.length]);
  selectIcon(habit ? habit.icon : HABIT_ICON_KEYS[store.habits.length % HABIT_ICON_KEYS.length]);

  statsEl.hidden = !habit;
  btnDelete.hidden = !habit;
  if (habit) renderStats(habit);

  form.elements.name.setCustomValidity('');
  dlg.showModal();
  // Sửa: focus tiêu đề để iPhone không bật bàn phím; thêm mới: focus ô tên luôn.
  (habit ? document.getElementById('editor-title') : form.elements.name).focus();
}

export function initEditor(onError) {
  document.getElementById('btn-cancel').prepend(icon('close', 20));
  iconBox.append(...HABIT_ICON_KEYS.map((key) => h('button', {
    type: 'button', role: 'radio', dataset: { icon: key }, 'aria-label': HABIT_ICONS[key].label, title: HABIT_ICONS[key].label,
  }, habitIconSvg(key, 22))));
  colorBox.append(...PALETTE.map((c) => {
    const b = h('button', { type: 'button', role: 'radio', dataset: { color: c }, 'aria-label': c });
    b.style.setProperty('--c', c);
    return b;
  }));

  iconBox.addEventListener('click', (e) => {
    const b = e.target.closest('[data-icon]');
    if (b) selectIcon(b.dataset.icon);
  });
  colorBox.addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]');
    if (b) selectColor(b.dataset.color);
  });
  form.elements.name.addEventListener('input', () => { form.elements.name.setCustomValidity(''); renderPreview(); });
  form.elements.desc.addEventListener('input', renderPreview);
  document.getElementById('btn-cancel').addEventListener('click', () => closeSheet(dlg));
  // Bấm ra vùng tối bên ngoài để đóng.
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closeSheet(dlg); });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(dlg); }); // phím Esc

  btnDelete.addEventListener('click', () => {
    const habit = editingId && store.getHabit(editingId);
    if (!habit) return;
    if (!confirm(`Xoá "${habit.name}" và toàn bộ lịch sử ${habit.done.size} ngày? Không hoàn tác được.`)) return;
    store.deleteHabit(habit.id);
    closeSheet(dlg);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.elements.name.value.trim();
    if (!name) {
      form.elements.name.setCustomValidity('Nhập tên thói quen');
      form.elements.name.reportValidity();
      return;
    }
    const data = { name, desc: form.elements.desc.value, color: selectedColor, icon: selectedIcon, emoji: fallbackEmoji };
    try {
      if (editingId) store.updateHabit(editingId, data);
      else store.addHabit(data);
      closeSheet(dlg);
    } catch (err) {
      onError(err.message);
    }
  });
}
