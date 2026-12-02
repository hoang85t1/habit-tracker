// Điểm khởi động: điều hướng 3 tab, vẽ lại khi dữ liệu đổi, đăng ký service worker.

import { toKey, today } from './date.js';
import { initEditor, openEditor } from './editor.js';
import { renderHabits, selectDay } from './habits-view.js';
import { icon } from './icons.js';
import { initReorder, openReorder } from './reorder.js';
import { initImport, renderSettings } from './settings-view.js';
import { renderStats } from './stats-view.js';
import { store } from './store.js';

const view = document.getElementById('view');
const toastEl = document.getElementById('toast');
const tabs = [...document.querySelectorAll('.tabbar [data-tab]')];
const TAB_KEY = 'habit-tracker:tab';

let current = readTab();
let renderedDay = toKey(today());
let toastTimer;

function readTab() {
  try {
    const t = sessionStorage.getItem(TAB_KEY);
    return ['habits', 'stats', 'settings'].includes(t) ? t : 'habits';
  } catch {
    return 'habits';
  }
}

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2600);
}

const actions = {
  onAdd: () => openEditor(),
  onEdit: (id) => openEditor(id),
  onReorder: () => openReorder(),
  onPickDay: (key) => { selectDay(key); go('habits'); },
  toast,
};

function render() {
  renderedDay = toKey(today());
  view.dataset.tab = current;
  for (const t of tabs) t.setAttribute('aria-selected', String(t.dataset.tab === current));
  if (current === 'habits') renderHabits(view, actions);
  else if (current === 'stats') renderStats(view, actions);
  else renderSettings(view, actions);
}

function go(tab) {
  if (tab === current) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  current = tab;
  try { sessionStorage.setItem(TAB_KEY, tab); } catch { /* bỏ qua */ }
  render();
  window.scrollTo(0, 0);
}

for (const t of tabs) {
  t.prepend(icon(t.dataset.icon, 24));
  t.addEventListener('click', () => go(t.dataset.tab));
}

store.subscribe(() => {
  if (store.lastError) toast('⚠️ Không lưu được dữ liệu (bộ nhớ đầy hoặc chế độ riêng tư)');
  // Giữ vị trí cuộn trang khi tick để danh sách không nhảy.
  const y = window.scrollY;
  render();
  window.scrollTo(0, y);
});

// Mở lại app sau nửa đêm → vẽ lại để "hôm nay" đúng ngày mới.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && toKey(today()) !== renderedDay) {
    selectDay(toKey(today()));
    render();
  }
});

initEditor(toast);
initReorder();
initImport(toast);
render();
if (store.lastError) toast('⚠️ Dữ liệu cũ bị hỏng — đã sao lưu bản gốc và khởi tạo lại');

// Service worker cho chạy offline. Bỏ qua trên localhost để khi sửa code chỉ cần F5.
const isLocalDev = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
if ('serviceWorker' in navigator && location.protocol === 'https:' && !isLocalDev) {
  navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('[sw] đăng ký lỗi:', err));
}
