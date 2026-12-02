// Tab "Các thói quen": dải ngày ở trên + danh sách thẻ màu, bấm nút tròn để tick.

import { addDays, currentStreak, fromKey, toKey, today, weekdayFull } from './date.js';
import { glyph, icon } from './icons.js';
import { store } from './store.js';
import { h, haptic, ring } from './ui.js';

const PAST_DAYS = 60;
const FUTURE_DAYS = 3;

const state = {
  selectedKey: null, // ngày đang xem; mặc định hôm nay
  query: '',
  searching: false,
  stripScroll: null, // giữ vị trí cuộn dải ngày giữa các lần vẽ lại
  justToggled: null, // { id, on } — thẻ vừa tick, để chạy hiệu ứng đúng 1 lần
  prevRatio: 0, // tỉ lệ cũ của vòng ngày đang chọn → vòng chạy tiếp từ đó
};

export function selectDay(key) {
  state.selectedKey = key;
  state.stripScroll = null; // cuộn tới ngày mới chọn
}

/**
 * @param {HTMLElement} root
 * @param {{ onAdd: Function, onEdit: (id: string) => void, onReorder: Function }} actions
 */
export function renderHabits(root, actions) {
  const t = today();
  const tKey = toKey(t);
  if (!state.selectedKey || state.selectedKey > tKey) state.selectedKey = tKey;
  const sel = state.selectedKey;

  const oldStrip = root.querySelector('.day-strip');
  if (oldStrip && state.stripScroll !== null) state.stripScroll = oldStrip.scrollLeft;

  const header = h('header', { className: 'topbar' },
    h('div', { className: 'pill-group' },
      h('button', { type: 'button', className: 'pill-btn', 'aria-label': 'Sắp xếp thói quen', onclick: actions.onReorder }, icon('menu')),
    ),
    h('h1', { className: 'title' }, sel === tKey ? 'Hôm nay' : titleFor(fromKey(sel))),
    h('div', { className: 'pill-group' },
      h('button', { type: 'button', className: 'pill-btn', 'aria-label': 'Thêm thói quen', onclick: actions.onAdd }, icon('plus')),
      h('button', {
        type: 'button',
        className: `pill-btn${state.searching ? ' is-active' : ''}`,
        'aria-label': 'Tìm thói quen',
        onclick: () => {
          state.searching = !state.searching;
          if (!state.searching) state.query = '';
          renderHabits(root, actions);
          if (state.searching) root.querySelector('.search-input')?.focus();
        },
      }, icon('search')),
    ),
  );

  const search = state.searching
    ? h('div', { className: 'search-row' },
      icon('search', 18),
      h('input', {
        className: 'search-input',
        type: 'search',
        placeholder: 'Tìm thói quen',
        value: state.query,
        autocomplete: 'off',
        oninput: (e) => {
          state.query = e.target.value;
          root.querySelector('.habit-list').replaceWith(renderList(sel, actions));
        },
      }))
    : null;

  const strip = renderStrip(t, tKey, sel, () => renderHabits(root, actions));

  root.replaceChildren(header, search ?? '', strip, renderList(sel, actions),
    h('p', { className: 'footnote' }, 'Dữ liệu được lưu trên máy này'));

  // Cuộn dải ngày: giữ vị trí cũ, hoặc đưa ngày đang chọn ra giữa.
  if (state.stripScroll !== null) {
    strip.scrollLeft = state.stripScroll;
  } else {
    const selEl = strip.querySelector('.is-selected');
    if (selEl) strip.scrollLeft = selEl.offsetLeft - strip.clientWidth / 2 + selEl.offsetWidth / 2;
    state.stripScroll = strip.scrollLeft;
  }
  strip.addEventListener('scroll', () => { state.stripScroll = strip.scrollLeft; }, { passive: true });
}

function titleFor(d) {
  return `${weekdayFull(d)}, ${d.getDate()}/${d.getMonth() + 1}`;
}

function renderStrip(t, tKey, sel, rerender) {
  const habits = store.habits;
  const strip = h('div', { className: 'day-strip', role: 'tablist', 'aria-label': 'Chọn ngày' });
  for (let i = -PAST_DAYS; i <= FUTURE_DAYS; i++) {
    const d = addDays(t, i);
    const key = toKey(d);
    const future = key > tKey;
    const isSel = key === sel;
    const doneCount = habits.filter((hb) => hb.done.has(key)).length;
    const ratio = habits.length ? doneCount / habits.length : 0;
    strip.append(h('button', {
      type: 'button',
      role: 'tab',
      className: `day${isSel ? ' is-selected' : ''}${key === tKey ? ' is-today' : ''}${ratio === 1 ? ' is-perfect' : ''}`,
      disabled: future,
      'aria-selected': String(isSel),
      'aria-label': `${weekdayFull(d)} ${d.getDate()}/${d.getMonth() + 1}, xong ${doneCount}/${habits.length}`,
      onclick: () => { state.selectedKey = key; state.prevRatio = 0; rerender(); },
    },
    h('span', { className: 'day-dow' }, weekdayFull(d)),
    isSel ? ring(ratio, String(d.getDate()), { from: state.prevRatio }) : h('span', { className: 'day-num' }, String(d.getDate())),
    ));
    if (isSel) state.prevRatio = ratio;
  }
  return strip;
}

function renderList(sel, actions) {
  const all = store.habits;
  const q = state.query.trim().toLowerCase();
  const habits = q ? all.filter((hb) => hb.name.toLowerCase().includes(q)) : all;
  const list = h('div', { className: 'habit-list' });

  if (!all.length) {
    list.append(h('div', { className: 'empty' },
      h('div', { className: 'empty-icon' }, icon('habits', 40)),
      h('p', {}, 'Chưa có thói quen nào'),
      h('button', { type: 'button', className: 'btn-primary', onclick: actions.onAdd }, 'Thêm thói quen đầu tiên'),
    ));
    return list;
  }
  if (!habits.length) {
    list.append(h('p', { className: 'muted center' }, `Không có thói quen nào khớp "${state.query}"`));
    return list;
  }
  const t = today();
  habits.forEach((hb, i) => {
    const card = habitCard(hb, sel, t, actions);
    card.style.setProperty('--i', String(i + 2));
    list.append(card);
  });
  state.justToggled = null;
  return list;
}

function habitCard(hb, sel, t, actions) {
  const done = hb.done.has(sel);
  const streak = currentStreak(hb.done, t);
  const anim = state.justToggled?.id === hb.id ? (state.justToggled.on ? ' anim-on' : ' anim-off') : '';
  const card = h('article', { className: `habit${done ? ' is-done' : ''}${anim}`, style: { '--c': hb.color } },
    h('span', { className: 'habit-fill', 'aria-hidden': 'true' }),
    streak ? h('span', { className: 'habit-streak', title: 'Chuỗi ngày liên tiếp' }, '🔥 ', String(streak)) : null,
    h('button', { type: 'button', className: 'habit-main', onclick: () => actions.onEdit(hb.id) },
      h('span', { className: 'habit-icon' }, glyph(hb, 24)),
      h('span', { className: 'habit-text' },
        h('span', { className: 'habit-name' }, hb.name),
        h('span', { className: 'habit-sub' }, hb.desc || 'Mỗi ngày'),
      ),
    ),
    h('button', {
      type: 'button',
      className: 'habit-check',
      'aria-pressed': String(done),
      'aria-label': `${done ? 'Bỏ đánh dấu' : 'Đánh dấu xong'}: ${hb.name}`,
      onclick: () => {
        state.justToggled = { id: hb.id, on: !done };
        haptic(done ? 6 : 14);
        store.toggleDay(hb.id, sel);
      },
    }, icon('check', 26), anim === ' anim-on' ? burst() : null),
  );
  return card;
}

/** Vài hạt màu bắn ra quanh nút tick khi hoàn thành. */
function burst() {
  const wrap = h('span', { className: 'burst', 'aria-hidden': 'true' });
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
    const r = 30 + Math.random() * 16;
    wrap.append(h('span', { style: { '--dx': `${Math.cos(a) * r}px`, '--dy': `${Math.sin(a) * r}px`, '--d': `${Math.random() * 60}ms` } }));
  }
  return wrap;
}
