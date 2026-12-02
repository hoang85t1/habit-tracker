// Helper dựng DOM. Chỉ dùng textContent/append cho dữ liệu người dùng → không có XSS.

/**
 * h('div', { className, dataset, style: {...}, onclick: fn, ...attrs }, ...children)
 * - Thuộc tính bắt đầu bằng "on" + giá trị là function → addEventListener.
 * - null/false bị bỏ qua (tiện cho điều kiện inline).
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'className') el.className = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'style' && typeof v === 'object') {
      for (const [prop, val] of Object.entries(v)) el.style.setProperty(prop, val);
    } else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...children.flat().filter((c) => c != null && c !== false));
  return el;
}

/** Vòng tiến độ SVG (0..1) với chữ ở giữa. */
export function ring(ratio, label, { size = 36, stroke = 3, cls = '', from = 0 } = {}) {
  const NS = 'http://www.w3.org/2000/svg';
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('aria-hidden', 'true');
  const mk = (cls, dash) => {
    const el = document.createElementNS(NS, 'circle');
    el.setAttribute('cx', size / 2);
    el.setAttribute('cy', size / 2);
    el.setAttribute('r', r);
    el.setAttribute('fill', 'none');
    el.setAttribute('stroke-width', stroke);
    el.setAttribute('class', cls);
    if (dash != null) {
      el.setAttribute('stroke-dasharray', `${dash} ${c}`);
      el.setAttribute('transform', `rotate(-90 ${size / 2} ${size / 2})`);
      el.setAttribute('stroke-linecap', 'round');
    }
    return el;
  };
  const fill = mk('ring-fill', Math.max(0, Math.min(1, ratio)) * c);
  // Animation CSS chạy từ --from (giá trị cũ) tới giá trị mới → vòng "chạy" mượt khi tick.
  fill.style.setProperty('--from', `${Math.max(0, Math.min(1, from)) * c}`);
  fill.style.setProperty('--circ', `${c}`);
  svg.append(mk('ring-track'), fill);
  return h('span', { className: `ring ${cls}`.trim() }, svg, h('span', { className: 'ring-label' }, label));
}

/** Đóng bottom-sheet có animation trượt xuống (dialog.close() thường thì biến mất cái rụp). */
export function closeSheet(dlg) {
  if (!dlg.open || dlg.classList.contains('closing')) return;
  dlg.classList.add('closing');
  const done = () => {
    dlg.classList.remove('closing');
    dlg.close();
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
  dlg.addEventListener('animationend', done, { once: true });
  setTimeout(() => dlg.open && dlg.classList.contains('closing') && done(), 400); // dự phòng
}

/** Rung nhẹ khi tick (Android; iOS Safari bỏ qua). */
export function haptic(ms = 10) {
  try { navigator.vibrate?.(ms); } catch { /* bỏ qua */ }
}

/** Đếm số từ 0 lên giá trị đích cho các phần tử [data-count]. */
export function countUp(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const el of root.querySelectorAll('[data-count]')) {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix ?? '';
    if (!Number.isFinite(target) || target === 0) continue;
    const t0 = performance.now();
    const dur = 700;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - (1 - p) ** 3;
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}

const pct = (n) => `${Math.round(n)}%`;
export const percent = (done, total) => (total ? pct((done / total) * 100) : '0%');
