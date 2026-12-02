// Điểm khởi động: render danh sách, gắn sự kiện, đăng ký service worker (offline).

import { toKey, today } from './date.js';
import { initEditor, openEditor } from './editor.js';
import { initSettings, openSettings } from './settings.js';
import { store } from './store.js';
import { renderCard, renderEmpty } from './views.js';

const list = document.getElementById('list');
const titleEl = document.getElementById('view-title');
const toastEl = document.getElementById('toast');
const VIEW_TITLES = { week: 'Tuần', year: 'Năm' };

let renderedDay = toKey(today());
let toastTimer;

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2600);
}

/** Đưa lưới năm về phía hôm nay (bên phải) — giống app gốc. */
function scrollGridToEnd(card) {
  const sc = card.querySelector('.grid-scroll');
  if (sc) sc.scrollLeft = sc.scrollWidth;
}

function renderAll() {
  renderedDay = toKey(today());
  const { view } = store.settings;
  titleEl.textContent = VIEW_TITLES[view];
  for (const b of document.querySelectorAll('.view-tabs [data-view]')) {
    b.setAttribute('aria-selected', String(b.dataset.view === view));
  }
  const habits = store.habits;
  if (!habits.length) {
    list.replaceChildren(renderEmpty());
    return;
  }
  const cards = habits.map((h) => renderCard(h, store.settings));
  list.replaceChildren(...cards);
  cards.forEach(scrollGridToEnd);
}

/** Chỉ vẽ lại 1 thẻ khi tick → giữ nguyên vị trí cuộn của lưới. */
function rerenderCard(id) {
  const old = list.querySelector(`.card[data-id="${CSS.escape(id)}"]`);
  const habit = store.getHabit(id);
  if (!old || !habit) return renderAll();
  const scrollLeft = old.querySelector('.grid-scroll')?.scrollLeft;
  const fresh = renderCard(habit, store.settings);
  old.replaceWith(fresh);
  const sc = fresh.querySelector('.grid-scroll');
  if (sc && scrollLeft != null) sc.scrollLeft = scrollLeft;
}

store.subscribe((change) => {
  if (store.lastError) toast('⚠️ Không lưu được dữ liệu (bộ nhớ đầy hoặc chế độ riêng tư)');
  if (change.type === 'toggle') rerenderCard(change.id);
  else renderAll();
});

list.addEventListener('click', (e) => {
  if (e.target.closest('[data-action="add"]')) return openEditor();
  const card = e.target.closest('.card');
  if (!card) return;
  if (e.target.closest('[data-action="edit"]')) return openEditor(card.dataset.id);
  const keyEl = e.target.closest('[data-key]');
  if (keyEl) store.toggleDay(card.dataset.id, keyEl.dataset.key);
});

document.querySelector('.view-tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-view]');
  if (b && b.dataset.view !== store.settings.view) store.setSettings({ view: b.dataset.view });
});
document.getElementById('btn-add').addEventListener('click', () => openEditor());
document.getElementById('btn-settings').addEventListener('click', openSettings);

// Mở lại app sau nửa đêm → vẽ lại để "hôm nay" đúng ngày mới.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && toKey(today()) !== renderedDay) renderAll();
});

initEditor(toast);
initSettings(toast);
renderAll();
if (store.lastError) toast('⚠️ Dữ liệu cũ bị hỏng — đã sao lưu bản gốc và khởi tạo lại');

// Service worker cho chạy offline. Bỏ qua trên localhost để khi sửa code
// chỉ cần F5 là thấy thay đổi (không bị cache cũ).
const isLocalDev = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
if ('serviceWorker' in navigator && location.protocol === 'https:' && !isLocalDev) {
  navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('[sw] đăng ký lỗi:', err));
}
