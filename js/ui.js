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
export function ring(ratio, label, { size = 36, stroke = 3 } = {}) {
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
  svg.append(mk('ring-track'), mk('ring-fill', Math.max(0, Math.min(1, ratio)) * c));
  return h('span', { className: 'ring' }, svg, h('span', { className: 'ring-label' }, label));
}

const pct = (n) => `${Math.round(n)}%`;
export const percent = (done, total) => (total ? pct((done / total) * 100) : '0%');
