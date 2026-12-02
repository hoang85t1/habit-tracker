// Tab "Thống kê": chọn khoảng thời gian + thói quen, rồi xem các thẻ số liệu.

import {
  addDays, bestStreak, currentStreak, daysBetween, fromKey, monthTitle, shortDate,
  startOfWeek, toKey, today, weekdayHeaders,
} from './date.js';
import { glyph, habitIconSvg, icon } from './icons.js';
import { store } from './store.js';
import { h, percent } from './ui.js';

const ACCENT = '#7d6bff';
const RANGES = [
  { id: '7', label: '7 ngày qua', days: 7 },
  { id: '28', label: '28 ngày qua', days: 28 },
  { id: '90', label: '3 tháng gần nhất', days: 90 },
  { id: '180', label: '6 tháng gần nhất', days: 180 },
  { id: '365', label: 'Năm gần nhất', days: 365 },
  { id: 'all', label: 'Từ trước đến nay', days: null },
];
const BUCKETS = [
  { label: 'Buổi sáng', color: '#ff9f0a', test: (hr) => hr >= 5 && hr < 12 },
  { label: 'Buổi chiều', color: '#0a84ff', test: (hr) => hr >= 12 && hr < 18 },
  { label: 'Buổi tối', color: '#d14cf5', test: (hr) => hr >= 18 && hr < 22 },
  { label: 'Ban đêm', color: '#7d6bff', test: (hr) => hr >= 22 || hr < 5 },
];

const st = {
  range: '28',
  habitId: null, // null = tất cả
  menuOpen: false,
  month: null, // Date ngày 1 của tháng đang xem
  week: null, // Date đầu tuần đang xem
  year: null,
};

// ---------- tính toán ----------

/** Ngày bắt đầu theo dõi của 1 thói quen = min(ngày tạo, ngày tick sớm nhất). */
function habitStart(hb) {
  let s = hb.createdAt;
  for (const k of hb.done) if (k < s) s = k;
  return s;
}

/** Đếm lượt đã làm / lượt có thể làm trong [fromK, toK]. */
function tally(habits, fromK, toK) {
  let possible = 0;
  let done = 0;
  for (const hb of habits) {
    const s = habitStart(hb) > fromK ? habitStart(hb) : fromK;
    if (s > toK) continue;
    possible += daysBetween(fromKey(s), fromKey(toK)) + 1;
    for (const k of hb.done) if (k >= s && k <= toK) done++;
  }
  return { done, possible };
}

/** Tỉ lệ hoàn thành trong 1 ngày (chỉ tính thói quen đã tồn tại ngày đó). */
function dayRatio(habits, key) {
  let exist = 0;
  let done = 0;
  for (const hb of habits) {
    if (habitStart(hb) > key) continue;
    exist++;
    if (hb.done.has(key)) done++;
  }
  return exist ? done / exist : null;
}

/** Tập "ngày hoàn hảo": mọi thói quen đang theo dõi đều xong. */
function perfectDays(habits) {
  const set = new Set();
  if (!habits.length) return set;
  const t = today();
  let d = fromKey(habits.map(habitStart).sort()[0]);
  while (d <= t) {
    const k = toKey(d);
    if (dayRatio(habits, k) === 1) set.add(k);
    d = addDays(d, 1);
  }
  return set;
}

function rangeBounds(habits) {
  const t = today();
  const r = RANGES.find((x) => x.id === st.range);
  if (r.days) return [toKey(addDays(t, -(r.days - 1))), toKey(t)];
  const first = habits.map(habitStart).sort()[0];
  return [first ?? toKey(t), toKey(t)];
}

// ---------- render ----------

export function renderStats(root, { onPickDay }) {
  const all = store.habits;
  if (st.habitId && !store.getHabit(st.habitId)) st.habitId = null;
  const habits = st.habitId ? [store.getHabit(st.habitId)] : all;
  const accent = st.habitId ? habits[0].color : ACCENT;
  const rerender = () => renderStats(root, { onPickDay });
  const rangeLabel = RANGES.find((x) => x.id === st.range).label;

  const header = h('header', { className: 'topbar stats-top' },
    h('span'),
    h('h1', { className: 'title' }, 'Thống kê'),
    h('div', { className: 'range-wrap' },
      h('button', {
        type: 'button', className: 'range-pill', 'aria-haspopup': 'menu', 'aria-expanded': String(st.menuOpen),
        onclick: (e) => { e.stopPropagation(); st.menuOpen = !st.menuOpen; rerender(); },
      }, rangeLabel),
      st.menuOpen ? h('div', { className: 'range-menu', role: 'menu' },
        ...RANGES.map((r) => h('button', {
          type: 'button', role: 'menuitemradio', 'aria-checked': String(r.id === st.range),
          onclick: () => { st.range = r.id; st.menuOpen = false; rerender(); },
        }, h('span', { className: 'tick' }, r.id === st.range ? '✓' : ''), r.label))) : null,
    ),
  );

  if (!all.length) {
    root.replaceChildren(header, h('div', { className: 'empty' },
      h('div', { className: 'empty-icon' }, icon('stats', 40)),
      h('p', {}, 'Thêm thói quen để xem thống kê')));
    return;
  }

  const [fromK, toK] = rangeBounds(habits);
  const sections = [
    header,
    sectionLabel('Các thói quen'),
    chipRow(all, rerender),
    sectionLabel('Tỷ lệ hoàn thành'),
    completionCard(habits, fromK, toK),
    sectionLabel('Chuỗi'),
    streakCard(habits, accent),
    sectionLabel('Thời điểm bạn hoàn thành thói quen'),
    timeCard(habits, fromK, toK),
    monthCard(habits, accent, rerender, onPickDay),
    weekCard(habits, rerender),
    yearCard(habits, accent, rerender),
    sectionLabel('Hiệu suất'),
    perfCard(all, fromK, toK),
  ];
  root.replaceChildren(...sections);
  root.style.setProperty('--acc', accent);
}

// Đóng menu khoảng thời gian khi bấm ra ngoài.
document.addEventListener('click', (e) => {
  if (st.menuOpen && !e.target.closest('.range-wrap')) {
    st.menuOpen = false;
    document.querySelector('.range-menu')?.remove();
    document.querySelector('.range-pill')?.setAttribute('aria-expanded', 'false');
  }
});

const sectionLabel = (text, extra = null) => h('div', { className: 'section-label' }, h('span', {}, text), extra);

function chipRow(all, rerender) {
  const chip = (id, glyphEl, name, color) => h('button', {
    type: 'button',
    className: `chip${st.habitId === id ? ' is-selected' : ''}`,
    style: { '--c': color },
    'aria-pressed': String(st.habitId === id),
    onclick: () => { st.habitId = id; rerender(); },
  }, h('span', { className: 'chip-icon' }, glyphEl), h('span', { className: 'chip-name' }, name));
  return h('div', { className: 'chips' },
    chip(null, icon('sparkle', 20), 'Tất cả', ACCENT),
    ...all.map((hb) => chip(hb.id, glyph(hb, 20), hb.name, hb.color)));
}

/** value: { n, suffix } → hiển thị và "đếm lên" khi vào tab. */
function metric(iconEl, value, sub, iconColor) {
  return h('div', { className: 'metric' },
    h('span', { className: 'metric-icon', style: { color: iconColor, '--c': iconColor } }, iconEl),
    h('div', {},
      h('div', { className: 'metric-val', dataset: { count: String(value.n), suffix: value.suffix } }, `${value.n}${value.suffix}`),
      h('div', { className: 'metric-sub' }, sub)));
}

function bar(ratio, color) {
  return h('div', { className: 'bar' }, h('div', {
    className: 'bar-fill', style: { width: `${Math.round(Math.max(0, Math.min(1, ratio)) * 100)}%`, background: color },
  }));
}

function completionCard(habits, fromK, toK) {
  const { done, possible } = tally(habits, fromK, toK);
  return h('section', { className: 'scard' },
    metric(icon('stats', 22), { n: possible ? Math.round((done / possible) * 100) : 0, suffix: '%' }, `${done} trên ${possible}`, '#30d158'),
    bar(possible ? done / possible : 0, '#30d158'),
    h('div', { className: 'legend' }, h('span', { className: 'dot', style: { background: '#30d158' } }), `${done} lượt hoàn thành`),
  );
}

function streakCard(habits, accent) {
  const set = habits.length === 1 ? habits[0].done : perfectDays(habits);
  const cur = currentStreak(set, today());
  const best = bestStreak(set);
  const sub = cur > 0 && cur >= best
    ? 'Kỷ lục mới · mỗi ngày đều kéo dài chuỗi'
    : `Kỷ lục: ${best} ngày${habits.length > 1 ? ' (xong tất cả)' : ''}`;
  return h('section', { className: 'scard' },
    metric(habitIconSvg('flame', 24), { n: cur, suffix: ' ngày' }, sub, '#ff9f0a'),
    bar(best ? cur / best : 0, '#ff9f0a'),
  );
}

function timeCard(habits, fromK, toK) {
  const counts = new Array(24).fill(0);
  for (const hb of habits) {
    for (const [k, hr] of Object.entries(hb.times)) if (k >= fromK && k <= toK) counts[hr]++;
  }
  const max = Math.max(1, ...counts);
  const chart = h('div', { className: 'tchart' },
    ...counts.map((n, hr) => h('div', {
      className: 'tbar',
      title: `${hr} giờ: ${n} lượt`,
      style: { height: `${(n / max) * 100}%`, background: BUCKETS.find((b) => b.test(hr)).color },
    })));
  const total = counts.reduce((a, b) => a + b, 0);
  return h('section', { className: 'scard' },
    chart,
    h('div', { className: 'taxis' }, ...['00 giờ', '06 giờ', '12 giờ', '18 giờ'].map((x) => h('span', {}, x))),
    h('div', { className: 'legend wrap' },
      ...BUCKETS.map((b) => {
        let n = 0;
        counts.forEach((c, hr) => { if (b.test(hr)) n += c; });
        return h('span', { className: 'legend-item' }, h('span', { className: 'dot', style: { background: b.color } }), `${b.label} · ${n}`);
      })),
    total ? null : h('p', { className: 'muted small' }, 'Giờ được ghi lại khi bạn tick trong ngày hôm nay.'),
  );
}

function navHead(title, onPrev, onNext, nextDisabled) {
  return h('div', { className: 'card-head' },
    h('span', { className: 'card-title' }, title),
    h('div', { className: 'nav' },
      h('button', { type: 'button', className: 'nav-btn', 'aria-label': 'Trước', onclick: onPrev }, icon('chevL', 20)),
      h('button', { type: 'button', className: 'nav-btn', 'aria-label': 'Sau', disabled: nextDisabled, onclick: onNext }, icon('chevR', 20)),
    ));
}

function monthCard(habits, accent, rerender, onPickDay) {
  const t = today();
  const tKey = toKey(t);
  const thisMonth = new Date(t.getFullYear(), t.getMonth(), 1);
  if (!st.month) st.month = thisMonth;
  const m = st.month;
  const { weekStart } = store.settings;
  const grid = h('div', { className: 'cal' }, ...weekdayHeaders(weekStart).map((w) => h('span', { className: 'cal-dow' }, w)));
  const lead = (m.getDay() - weekStart + 7) % 7;
  for (let i = 0; i < lead; i++) grid.append(h('span'));
  const daysInMonth = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    const key = toKey(new Date(m.getFullYear(), m.getMonth(), day));
    const future = key > tKey;
    const r = future ? null : dayRatio(habits, key);
    grid.append(h('button', {
      type: 'button',
      className: `cal-day${key === tKey ? ' is-today' : ''}${r ? ' has' : ''}`,
      disabled: future,
      style: r ? { '--p': `${Math.round(25 + r * 75)}%` } : null,
      'aria-label': `Ngày ${day}${r != null ? `, xong ${Math.round(r * 100)}%` : ''}`,
      onclick: () => onPickDay(key),
    }, String(day)));
  }
  return h('section', { className: 'scard', style: { '--acc': accent } },
    navHead(monthTitle(m),
      () => { st.month = new Date(m.getFullYear(), m.getMonth() - 1, 1); rerender(); },
      () => { st.month = new Date(m.getFullYear(), m.getMonth() + 1, 1); rerender(); },
      m >= thisMonth),
    grid);
}

function weekCard(habits, rerender) {
  const t = today();
  const tKey = toKey(t);
  const { weekStart } = store.settings;
  const thisWeek = startOfWeek(t, weekStart);
  if (!st.week || toKey(st.week) > toKey(thisWeek)) st.week = thisWeek;
  const w = st.week;
  const end = addDays(w, 6);
  const toK = toKey(end) > tKey ? tKey : toKey(end);
  const { done, possible } = tally(habits, toKey(w), toK);

  const rows = habits.map((hb) => {
    const start = habitStart(hb);
    return h('div', { className: 'wk-row', style: { '--c': hb.color } },
      h('span', { className: 'wk-name' }, glyph(hb, 16), h('span', {}, hb.name)),
      h('span', { className: 'wk-dots' }, ...Array.from({ length: 7 }, (_, i) => {
        const key = toKey(addDays(w, i));
        const state = key > tKey || key < start ? 'off' : hb.done.has(key) ? 'on' : 'miss';
        return h('span', { className: `wk-dot ${state}` }, state === 'on' ? icon('check', 12) : null);
      })));
  });

  return h('section', { className: 'scard' },
    navHead(`${shortDate(w)} – ${shortDate(end)}`,
      () => { st.week = addDays(w, -7); rerender(); },
      () => { st.week = addDays(w, 7); rerender(); },
      toKey(w) >= toKey(thisWeek)),
    h('div', { className: 'wk-head' },
      h('span', { className: 'muted small' }, `${done} trên ${possible} · ${percent(done, possible)}`),
      h('span', { className: 'wk-dows' }, ...weekdayHeaders(weekStart).map((x) => h('span', {}, x)))),
    ...rows);
}

function yearCard(habits, accent, rerender) {
  const t = today();
  const tKey = toKey(t);
  if (!st.year) st.year = t.getFullYear();
  const y = st.year;
  const { weekStart } = store.settings;
  const start = startOfWeek(new Date(y, 0, 1), weekStart);
  const last = new Date(y, 11, 31);
  const weeks = Math.ceil((daysBetween(start, last) + 1) / 7);

  const dows = weekdayHeaders(weekStart);
  // Cột đầu tiên của lưới là nhãn thứ (T2, T5, CN) → luôn thẳng hàng với ô.
  const grid = h('div', { className: 'yr-grid', style: { '--weeks': String(weeks) } },
    ...dows.map((x, i) => h('span', { className: 'yr-dow' }, i % 3 === 0 ? x : '')));
  const months = h('div', { className: 'yr-months', style: { '--weeks': String(weeks) } }, h('span'));
  let lastMonth = -1;
  const d = new Date(start);
  for (let wk = 0; wk < weeks; wk++) {
    const weekEnd = addDays(d, 6);
    const label = h('span');
    if (weekEnd.getFullYear() === y && weekEnd.getMonth() !== lastMonth && weekEnd.getMonth() % 2 === 0) {
      label.textContent = `Th${weekEnd.getMonth() + 1}`;
    }
    if (weekEnd.getFullYear() === y) lastMonth = weekEnd.getMonth();
    months.append(label);
    for (let i = 0; i < 7; i++) {
      const key = toKey(d);
      const inYear = d.getFullYear() === y;
      const r = !inYear || key > tKey ? null : dayRatio(habits, key);
      grid.append(h('span', {
        className: `yr-cell${inYear ? '' : ' out'}${r ? ' has' : ''}${key === tKey ? ' is-today' : ''}`,
        style: r ? { '--p': `${Math.round(25 + r * 75)}%` } : null,
      }));
      d.setDate(d.getDate() + 1);
    }
  }

  return h('section', { className: 'scard', style: { '--acc': accent } },
    navHead(String(y), () => { st.year = y - 1; rerender(); }, () => { st.year = y + 1; rerender(); }, y >= t.getFullYear()),
    grid, months,
  );
}

function perfCard(all, fromK, toK) {
  return h('section', { className: 'scard list-card' },
    ...all.map((hb) => {
      const { done, possible } = tally([hb], fromK, toK);
      return h('div', { className: 'perf-row', style: { '--c': hb.color } },
        h('span', { className: 'chip-icon small' }, glyph(hb, 18)),
        h('div', { className: 'perf-text' }, h('div', { className: 'perf-name' }, hb.name), h('div', { className: 'muted small' }, `${done} trên ${possible}`)),
        h('span', { className: 'perf-pct' }, percent(done, possible)));
    }));
}
