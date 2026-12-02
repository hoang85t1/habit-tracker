// Tiện ích ngày tháng — luôn dùng giờ địa phương, key dạng "YYYY-MM-DD".
// Không dùng toISOString() vì nó đổi sang UTC → lệch 1 ngày ở múi giờ VN (UTC+7) trước 7h sáng.

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const pad = (n) => String(n).padStart(2, '0');

export function toKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function today() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

// setDate() tự xử lý qua tháng/năm và DST, an toàn hơn cộng mili-giây.
export function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

/** Ngày đầu tuần chứa d. weekStart: 1 = Thứ Hai, 0 = Chủ Nhật. */
export function startOfWeek(d, weekStart = 1) {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  return addDays(r, -((r.getDay() - weekStart + 7) % 7));
}

/**
 * Chuỗi hiện tại. Nếu hôm nay chưa tick thì đếm từ hôm qua —
 * chuỗi chỉ "gãy" khi hết ngày mà vẫn chưa làm.
 */
export function currentStreak(doneSet, ref = today()) {
  let d = doneSet.has(toKey(ref)) ? ref : addDays(ref, -1);
  let n = 0;
  while (doneSet.has(toKey(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function bestStreak(doneSet) {
  const keys = [...doneSet].sort(); // "YYYY-MM-DD" sort chuỗi = sort theo thời gian
  let best = 0;
  let run = 0;
  let prevNext = null;
  for (const k of keys) {
    run = k === prevNext ? run + 1 : 1;
    best = Math.max(best, run);
    prevNext = toKey(addDays(fromKey(k), 1));
  }
  return best;
}

/** Số ngày đã làm trong `days` ngày gần nhất (tính cả hôm nay). */
export function countInLastDays(doneSet, days, ref = today()) {
  let n = 0;
  for (let i = 0; i < days; i++) if (doneSet.has(toKey(addDays(ref, -i)))) n++;
  return n;
}

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const WEEKDAYS_FULL = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
export const weekdayLabel = (d) => WEEKDAYS[d.getDay()];
export const weekdayFull = (d) => WEEKDAYS_FULL[d.getDay()];
export const formatDate = (d) => `${weekdayLabel(d)}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
export const shortDate = (d) => `${d.getDate()} thg ${d.getMonth() + 1}`;
export const monthTitle = (d) => `tháng ${d.getMonth() + 1} năm ${d.getFullYear()}`;

/** Số ngày giữa 2 mốc (b - a), bỏ qua giờ. */
export function daysBetween(a, b) {
  return Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
}

/** Nhãn thứ cho 7 cột/hàng theo ngày bắt đầu tuần. */
export function weekdayHeaders(weekStart = 1) {
  return Array.from({ length: 7 }, (_, i) => WEEKDAYS[(weekStart + i) % 7]);
}
