// Điểm khởi động: điều hướng 3 tab (có hiệu ứng), khảo sát lần đầu, đăng ký service worker.

import { toKey, today } from './date.js';
import { initEditor, openEditor } from './editor.js';
import { renderHabits, selectDay } from './habits-view.js';
import { icon } from './icons.js';
import { openOnboarding, shouldOnboard } from './onboarding.js';
import { initReorder, openReorder } from './reorder.js';
import { initImport, renderSettings } from './settings-view.js';
import { renderStats } from './stats-view.js';
import { store } from './store.js';
import { countUp } from './ui.js';

const view = document.getElementById('view');
const toastEl = document.getElementById('toast');
const tabs = [...document.querySelectorAll('.tabbar [data-tab]')];
const indicator = document.querySelector('.tab-indicator');
const TAB_KEY = 'habit-tracker:tab';
const ORDER = ['habits', 'stats', 'settings'];

let current = readTab();
let renderedDay = toKey(today());
let toastTimer;
let enterTimer;

function readTab() {
  try {
    const t = sessionStorage.getItem(TAB_KEY);
    return ORDER.includes(t) ? t : 'habits';
  } catch {
    return 'habits';
  }
}

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  toastEl.classList.remove('show');
  void toastEl.offsetWidth; // khởi động lại animation
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2600);
}

const actions = {
  onAdd: () => openEditor(),
  onEdit: (id) => openEditor(id),
  onReorder: () => openReorder(),
  onPickDay: (key) => { selectDay(key); go('habits'); },
  onSurvey: () => startSurvey(),
  toast,
};

/**
 * @param {{ enter?: boolean, dir?: number }} opts enter = chạy hiệu ứng xuất hiện lần lượt
 */
function render({ enter = false, dir = 0 } = {}) {
  renderedDay = toKey(today());
  view.dataset.tab = current;
  const idx = ORDER.indexOf(current);
  tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === current)));
  indicator.style.transform = `translateX(${idx * 100}%)`;

  if (current === 'habits') renderHabits(view, actions);
  else if (current === 'stats') renderStats(view, actions);
  else renderSettings(view, actions);

  if (enter) {
    // Gán thứ tự để CSS cho các khối "trồi lên" lần lượt.
    [...view.children].forEach((el, i) => { if (!el.style.getPropertyValue('--i')) el.style.setProperty('--i', String(Math.min(i, 8))); });
    view.classList.remove('view-enter', 'from-left', 'from-right');
    void view.offsetWidth;
    view.classList.add('view-enter', dir < 0 ? 'from-left' : 'from-right');
    clearTimeout(enterTimer);
    enterTimer = setTimeout(() => view.classList.remove('view-enter', 'from-left', 'from-right'), 900);
    if (current === 'stats') countUp(view);
  }
}

function go(tab) {
  if (tab === current) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const dir = ORDER.indexOf(tab) - ORDER.indexOf(current);
  current = tab;
  try { sessionStorage.setItem(TAB_KEY, tab); } catch { /* bỏ qua */ }
  window.scrollTo(0, 0);
  render({ enter: true, dir });
}

function startSurvey() {
  openOnboarding((added) => {
    if (added) {
      current = 'habits';
      render({ enter: true });
      toast(`🎉 Đã thêm ${added} thói quen — bắt đầu từ hôm nay nhé!`);
    } else {
      render();
    }
  });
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
render({ enter: true });
if (store.lastError) toast('⚠️ Dữ liệu cũ bị hỏng — đã sao lưu bản gốc và khởi tạo lại');
if (shouldOnboard()) startSurvey();

// Service worker cho chạy offline. Bỏ qua trên localhost để khi sửa code chỉ cần F5.
const isLocalDev = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
if ('serviceWorker' in navigator && location.protocol === 'https:' && !isLocalDev) {
  navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('[sw] đăng ký lỗi:', err));
}
