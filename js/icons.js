// Bộ icon SVG nội bộ (chuỗi hằng do mình viết → an toàn khi parse).
// Nét vẽ dùng currentColor nên đổi màu bằng CSS `color`.

const STROKE = {
  menu: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  chevL: '<path d="m15 18-6-6 6-6"/>',
  chevR: '<path d="m9 18 6-6-6-6"/>',
  chevDown: '<path d="m6 9 6 6 6-6"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  download: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>',
  upload: '<path d="M12 16V5m0 0-4 4m4-4 4 4M5 20h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  hash: '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>',
};

const FILL = {
  habits: '<rect x="3" y="3.5" width="18" height="4.5" rx="1.6"/><rect x="3" y="9.75" width="18" height="4.5" rx="1.6"/><rect x="3" y="16" width="18" height="4.5" rx="1.6"/>',
  stats: '<rect x="3" y="11" width="4.6" height="10" rx="1.3"/><rect x="9.7" y="6.5" width="4.6" height="14.5" rx="1.3"/><rect x="16.4" y="2.5" width="4.6" height="18.5" rx="1.3"/>',
  gear: '<path fill-rule="evenodd" d="M10.3 2.4a1.8 1.8 0 0 1 3.4 0l.4 1.2a1.8 1.8 0 0 0 2.5 1l1.1-.6a1.8 1.8 0 0 1 2.4 2.4l-.6 1.1a1.8 1.8 0 0 0 1 2.5l1.2.4a1.8 1.8 0 0 1 0 3.4l-1.2.4a1.8 1.8 0 0 0-1 2.5l.6 1.1a1.8 1.8 0 0 1-2.4 2.4l-1.1-.6a1.8 1.8 0 0 0-2.5 1l-.4 1.2a1.8 1.8 0 0 1-3.4 0l-.4-1.2a1.8 1.8 0 0 0-2.5-1l-1.1.6a1.8 1.8 0 0 1-2.4-2.4l.6-1.1a1.8 1.8 0 0 0-1-2.5l-1.2-.4a1.8 1.8 0 0 1 0-3.4l1.2-.4a1.8 1.8 0 0 0 1-2.5l-.6-1.1A1.8 1.8 0 0 1 6 4l1.1.6a1.8 1.8 0 0 0 2.5-1l.4-1.2zM12 15.6a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2z"/>',
};

const tpl = document.createElement('template');

export function icon(name, size = 22) {
  const isFill = name in FILL;
  const body = isFill ? FILL[name] : STROKE[name];
  if (!body) throw new Error(`Unknown icon: ${name}`);
  const attrs = isFill
    ? 'fill="currentColor"'
    : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  tpl.innerHTML = `<svg class="icon" viewBox="0 0 24 24" width="${size}" height="${size}" ${attrs} aria-hidden="true">${body}</svg>`;
  return tpl.content.firstElementChild.cloneNode(true);
}
