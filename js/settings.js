// Hộp thoại cài đặt: tuần bắt đầu, sao lưu / khôi phục, xoá dữ liệu.

import { toKey, today } from './date.js';
import { store } from './store.js';

const dlg = document.getElementById('dlg-settings');
const form = document.getElementById('form-settings');
const fileInput = document.getElementById('file-import');

export function openSettings() {
  form.elements.weekStart.value = String(store.settings.weekStart);
  dlg.showModal();
}

async function exportBackup(toast) {
  const name = `habit-tracker-backup-${toKey(today())}.json`;
  const file = new File([store.exportData()], name, { type: 'application/json' });

  // Trên iPhone (app ở MH chính) thẻ <a download> hay bị chặn → dùng bảng chia sẻ
  // để lưu vào Files/Zalo/Drive. Trên laptop thì tải file trực tiếp.
  const isTouch = matchMedia('(pointer: coarse)').matches;
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Habit Tracker backup' });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return; // người dùng tự huỷ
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

export function initSettings(toast) {
  form.elements.weekStart.addEventListener('change', (e) => {
    store.setSettings({ weekStart: Number(e.target.value) });
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  document.getElementById('btn-export').addEventListener('click', () => {
    exportBackup(toast).catch((err) => toast(`Xuất thất bại: ${err.message}`));
  });

  document.getElementById('btn-import').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = ''; // cho phép chọn lại cùng 1 file
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast('File quá lớn (>5MB)');
    if (!confirm('Nhập backup sẽ GHI ĐÈ toàn bộ dữ liệu hiện tại. Tiếp tục?')) return;
    try {
      const n = store.importData(await file.text());
      toast(`Đã nhập ${n} thói quen`);
      dlg.close();
    } catch (err) {
      toast(err.message);
    }
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    if (!confirm('Xoá TOÀN BỘ thói quen và lịch sử? Nên xuất backup trước.')) return;
    store.reset();
    dlg.close();
    toast('Đã xoá toàn bộ dữ liệu');
  });
}
