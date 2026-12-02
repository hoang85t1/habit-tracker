// Hàm dựng DOM cho từng thẻ thói quen. Chỉ dùng textContent/append —
// không innerHTML với dữ liệu người dùng → không có lỗ hổng XSS khi import file lạ.

import {
  addDays, currentStreak, formatDate, startOfWeek, toKey, today, weekdayLabel,
} from './date.js';

const YEAR_WEEKS = 53;

/** Helper tạo element: h('div', { className, dataset, ...attrs }, ...children) */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'className') el.className = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...children.flat().filter((c) => c != null && c !== false));
  return el;
}

export function renderCard(habit, settings) {
  const t = today();
  const tKey = toKey(t);
  const doneToday = habit.done.has(tKey);
  const streak = currentStreak(habit.done, t);

  const card = h('article', { className: 'card', dataset: { id: habit.id } },
    h('div', { className: 'card-head' },
      h('button', {
        type: 'button',
        className: `check${doneToday ? ' is-done' : ''}`,
        dataset: { key: tKey },
        'aria-pressed': String(doneToday),
        'aria-label': `${doneToday ? 'Bỏ đánh dấu' : 'Đánh dấu'} hôm nay: ${habit.name}`,
      }, h('span', { className: 'emoji' }, habit.emoji)),
      h('button', { type: 'button', className: 'titles', dataset: { action: 'edit' } },
        h('span', { className: 'name' }, habit.name),
        habit.desc ? h('span', { className: 'desc' }, habit.desc) : null,
      ),
      h('span', { className: `streak${streak ? '' : ' is-zero'}`, title: 'Chuỗi ngày liên tiếp' }, '🔥', String(streak)),
    ),
    settings.view === 'week' ? renderWeek(habit, settings, t) : renderYear(habit, settings, t),
  );
  // Màu đã được sanitize (#rrggbb) nên an toàn khi gán vào CSS variable.
  card.style.setProperty('--c', habit.color);
  return card;
}

function renderYear(habit, { weekStart }, t) {
  const tKey = toKey(t);
  const start = addDays(startOfWeek(t, weekStart), -(YEAR_WEEKS - 1) * 7);

  const months = h('div', { className: 'months', 'aria-hidden': 'true' });
  const grid = h('div', { className: 'grid-year' });

  const d = new Date(start);
  let lastMonth = -1;
  for (let w = 0; w < YEAR_WEEKS; w++) {
    // Nhãn tháng đặt ở cột tuần chứa ngày đầu tiên của tháng đó.
    const label = h('span');
    const weekEnd = addDays(d, 6);
    if (weekEnd.getMonth() !== lastMonth) {
      lastMonth = weekEnd.getMonth();
      if (w > 0 || weekEnd.getDate() <= 7) label.textContent = `Th${lastMonth + 1}`;
    }
    months.append(label);

    for (let i = 0; i < 7; i++) {
      const key = toKey(d);
      const future = key > tKey;
      const cell = document.createElement('span');
      cell.className = `cell${habit.done.has(key) ? ' on' : ''}${future ? ' future' : ''}${key === tKey ? ' today' : ''}`;
      if (!future) {
        cell.dataset.key = key;
        cell.title = formatDate(d);
      }
      grid.append(cell);
      d.setDate(d.getDate() + 1);
    }
  }
  return h('div', { className: 'grid-scroll' }, months, grid);
}

function renderWeek(habit, { weekStart }, t) {
  const tKey = toKey(t);
  const start = startOfWeek(t, weekStart);
  const row = h('div', { className: 'week-row' });
  for (let i = 0; i < 7; i++) {
    const d = addDays(start, i);
    const key = toKey(d);
    const future = key > tKey;
    const on = habit.done.has(key);
    row.append(h('button', {
      type: 'button',
      className: `day${on ? ' on' : ''}${key === tKey ? ' today' : ''}`,
      disabled: future,
      dataset: future ? null : { key },
      'aria-pressed': String(on),
      'aria-label': formatDate(d),
    },
    h('span', { className: 'dow' }, weekdayLabel(d)),
    h('span', { className: 'dot' }, String(d.getDate())),
    ));
  }
  return row;
}

export function renderEmpty() {
  return h('div', { className: 'empty' },
    h('div', { className: 'empty-art', 'aria-hidden': 'true' }, '▦'),
    h('p', {}, 'Chưa có thói quen nào.'),
    h('button', { type: 'button', className: 'primary', dataset: { action: 'add' } }, '+ Thêm thói quen đầu tiên'),
  );
}
