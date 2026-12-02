// Tab "Cài đặt": danh sách nhóm kiểu iOS — tuần bắt đầu, sắp xếp, sao lưu, xoá dữ liệu.

import { toKey, today } from './date.js';
import { icon } from './icons.js';
import { store } from './store.js';
import { h } from './ui.js';

const fileInput = document.getElementById('file-import');

function row({ iconName, color, label, right = null, onclick = null, danger = false }) {
  const content = [
    h('span', { className: 'row-icon', style: { background: color } }, icon(iconName, 18)),
    h('span', { className: `row-label${danger ? ' danger-text' : ''}` }, label),
    right ?? (onclick ? h('span', { className: 'row-chev' }, icon('chevR', 18)) : null),
  ];
  return onclick
    ? h('button', { type: 'button', className: 'row', onclick }, ...content)
    : h('div', { className: 'row' }, ...content);
}

export function renderSettings(root, { toast, onReorder, onSurvey }) {
  const weekSelect = h('select', {
    className: 'row-select',
    'aria-label': 'Tuần bắt đầu từ',
    onchange: (e) => store.setSettings({ weekStart: Number(e.target.value) }),
  },
  h('option', { value: '1' }, 'Thứ 2'),
  h('option', { value: '0' }, 'Chủ nhật'));
  weekSelect.value = String(store.settings.weekStart);

  const n = store.habits.length;
  root.replaceChildren(
    h('header', { className: 'topbar' }, h('span'), h('h1', { className: 'title' }, 'Cài đặt'), h('span')),
    h('div', { className: 'group-label' }, 'Chung'),
    h('div', { className: 'group' },
      row({ iconName: 'calendar', color: '#5e5ce6', label: 'Tuần bắt đầu từ', right: weekSelect }),
      row({ iconName: 'menu', color: '#ff9f0a', label: `Sắp xếp thói quen (${n})`, onclick: onReorder }),
    ),
    h('div', { className: 'group-label' }, 'Sức khoẻ'),
    h('div', { className: 'group' },
      row({ iconName: 'heartPulse', color: '#ff375f', label: store.settings.profile ? 'Làm lại khảo sát sức khoẻ' : 'Khảo sát sức khoẻ & gợi ý thói quen', onclick: onSurvey }),
    ),
    h('div', { className: 'group-label' }, 'Dữ liệu'),
    h('div', { className: 'group' },
      row({ iconName: 'download', color: '#0a84ff', label: 'Xuất file backup', onclick: () => exportBackup(toast).catch((err) => toast(`Xuất thất bại: ${err.message}`)) }),
      row({ iconName: 'upload', color: '#30d158', label: 'Nhập file backup', onclick: () => fileInput.click() }),
    ),
    h('p', { className: 'group-note' }, 'Dữ liệu chỉ nằm trên máy đang dùng. Laptop và iPhone là 2 kho riêng — dùng Xuất/Nhập để chuyển qua lại.'),
    h('div', { className: 'group' },
      row({
        iconName: 'trash', color: '#ff453a', label: 'Xoá toàn bộ dữ liệu', danger: true,
        onclick: () => {
          if (!confirm('Xoá TOÀN BỘ thói quen và lịch sử? Nên xuất backup trước.')) return;
          store.reset();
          toast('Đã xoá toàn bộ dữ liệu');
        },
      }),
    ),
    h('p', { className: 'group-note center' }, 'Habit Tracker · v3'),
  );
}

async function exportBackup(toast) {
  const name = `habit-tracker-backup-${toKey(today())}.json`;
  const file = new File([store.exportData()], name, { type: 'application/json' });
  // iPhone (app ở MH chính) hay chặn <a download> → dùng bảng chia sẻ để lưu vào Files/Zalo/Drive.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Habit Tracker backup' });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Đã xuất file backup');
}

export function initImport(toast) {
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = ''; // cho phép chọn lại cùng file
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast('File quá lớn (>5MB)');
    if (!confirm('Nhập backup sẽ GHI ĐÈ toàn bộ dữ liệu hiện tại. Tiếp tục?')) return;
    try {
      toast(`Đã nhập ${store.importData(await file.text())} thói quen`);
    } catch (err) {
      toast(err.message);
    }
  });
}
