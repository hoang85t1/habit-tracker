// Kho dữ liệu: giữ state trong RAM, lưu xuống localStorage sau mỗi thay đổi,
// và báo cho UI qua subscribe(). Mọi dữ liệu đọc vào (localStorage hay file import)
// đều đi qua sanitize để app không bao giờ crash vì dữ liệu hỏng.

import { DATE_RE, toKey, today } from './date.js';
import { HABIT_ICONS } from './habit-icons.js';

const STORAGE_KEY = 'habit-tracker:v1';
const LEGACY_KEYS = ['habitgrid:v1']; // tên cũ trước khi đổi tên app → tự chuyển dữ liệu
const CORRUPT_BACKUP_KEY = 'habit-tracker:corrupt-backup';
const SCHEMA_VERSION = 1;
const HEX_RE = /^#[0-9a-f]{6}$/i;

export const PALETTE = [
  '#0a84ff', '#ff8a1e', '#14c4a5', '#16c1d8', '#bf5af2',
  '#ff453a', '#f5b700', '#30d158', '#ff375f', '#5e5ce6',
];

const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? // chỉ có trong HTTPS/localhost
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const defaultState = () => ({
  version: SCHEMA_VERSION,
  settings: { weekStart: 1, onboarded: false, profile: null },
  habits: [],
});

/** Hồ sơ khảo sát: { câuHỏi: 'đápÁn' | ['đápÁn', ...] } — chỉ nhận chuỗi ngắn. */
function sanitizeProfile(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  const out = {};
  const ok = (v) => typeof v === 'string' && /^[a-z0-9_-]{1,24}$/i.test(v);
  for (const [k, v] of Object.entries(p).slice(0, 16)) {
    if (!/^[a-z0-9_]{1,24}$/i.test(k)) continue;
    if (ok(v)) out[k] = v;
    else if (Array.isArray(v)) out[k] = v.filter(ok).slice(0, 10);
  }
  return out;
}

function sanitizeHabit(h) {
  if (!h || typeof h !== 'object') return null;
  const name = String(h.name ?? '').trim().slice(0, 40);
  if (!name) return null;
  const done = Array.isArray(h.done) ? h.done.filter((k) => typeof k === 'string' && DATE_RE.test(k)) : [];
  // times: { "YYYY-MM-DD": giờ 0..23 } — giờ bấm tick, dùng cho biểu đồ "Thời điểm hoàn thành".
  const doneSet = new Set(done);
  const times = {};
  if (h.times && typeof h.times === 'object') {
    for (const [k, v] of Object.entries(h.times)) {
      if (doneSet.has(k) && Number.isInteger(v) && v >= 0 && v < 24) times[k] = v;
    }
  }
  return {
    id: typeof h.id === 'string' && h.id ? h.id.slice(0, 64) : uid(),
    name,
    desc: String(h.desc ?? '').trim().slice(0, 80),
    emoji: String(h.emoji ?? '').trim().slice(0, 16) || '✅',
    color: HEX_RE.test(h.color) ? h.color : PALETTE[0],
    icon: typeof h.icon === 'string' && Object.hasOwn(HABIT_ICONS, h.icon) ? h.icon : null,
    createdAt: DATE_RE.test(h.createdAt) ? h.createdAt : toKey(today()),
    done: doneSet,
    times,
  };
}

function sanitizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  const s = raw.settings ?? {};
  const seen = new Set();
  const habits = [];
  for (const h of Array.isArray(raw.habits) ? raw.habits : []) {
    const clean = sanitizeHabit(h);
    if (!clean) continue;
    if (seen.has(clean.id)) clean.id = uid(); // chống trùng id khi import
    seen.add(clean.id);
    habits.push(clean);
  }
  return {
    version: SCHEMA_VERSION,
    settings: {
      weekStart: s.weekStart === 0 ? 0 : 1,
      // Dữ liệu cũ (đã có thói quen) cũng sẽ được mời làm khảo sát 1 lần.
      onboarded: s.onboarded === true,
      profile: sanitizeProfile(s.profile),
    },
    habits,
  };
}

const serialize = (state) => ({
  ...state,
  habits: state.habits.map((h) => ({ ...h, done: [...h.done].sort() })),
});

class Store {
  #state;
  #listeners = new Set();
  lastError = null;

  constructor() {
    this.#state = this.#load();
  }

  get habits() { return this.#state.habits; }
  get settings() { return this.#state.settings; }
  getHabit(id) { return this.#state.habits.find((h) => h.id === id) ?? null; }

  subscribe(fn) {
    this.#listeners.add(fn);
    return () => this.#listeners.delete(fn);
  }

  addHabit(data) {
    const habit = sanitizeHabit({ ...data, id: uid(), createdAt: toKey(today()), done: [] });
    if (!habit) throw new Error('Tên thói quen không được để trống');
    this.#state.habits.push(habit);
    this.#commit({ type: 'add', id: habit.id });
    return habit.id;
  }

  /** Thêm nhiều thói quen 1 lần (từ gợi ý khảo sát); bỏ qua tên đã tồn tại. Trả về số đã thêm. */
  addHabits(list) {
    const names = new Set(this.#state.habits.map((h) => h.name.toLowerCase()));
    let added = 0;
    for (const data of list) {
      const habit = sanitizeHabit({ ...data, id: uid(), createdAt: toKey(today()), done: [] });
      if (!habit || names.has(habit.name.toLowerCase())) continue;
      names.add(habit.name.toLowerCase());
      this.#state.habits.push(habit);
      added++;
    }
    if (added) this.#commit({ type: 'add-many' });
    return added;
  }

  updateHabit(id, patch) {
    const h = this.getHabit(id);
    if (!h) return;
    const merged = sanitizeHabit({ ...h, ...patch, id: h.id, done: [...h.done] });
    if (!merged) throw new Error('Tên thói quen không được để trống');
    Object.assign(h, merged);
    this.#commit({ type: 'update', id });
  }

  deleteHabit(id) {
    this.#state.habits = this.#state.habits.filter((h) => h.id !== id);
    this.#commit({ type: 'delete', id });
  }

  moveHabit(id, dir) {
    const list = this.#state.habits;
    const i = list.findIndex((h) => h.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    this.#commit({ type: 'reorder', id });
  }

  toggleDay(id, key) {
    const h = this.getHabit(id);
    if (!h || !DATE_RE.test(key)) return;
    if (key > toKey(today())) return; // không cho tick ngày tương lai
    if (h.done.has(key)) {
      h.done.delete(key);
      delete h.times[key];
    } else {
      h.done.add(key);
      // Chỉ biết chính xác giờ khi tick cho hôm nay; tick bù ngày cũ thì không ghi giờ.
      if (key === toKey(today())) h.times[key] = new Date().getHours();
    }
    this.#commit({ type: 'toggle', id, key });
  }

  setSettings(patch) {
    this.#state.settings = sanitizeState({ ...this.#state, settings: { ...this.#state.settings, ...patch } }).settings;
    this.#commit({ type: 'settings' });
  }

  exportData() {
    return JSON.stringify({ app: 'habit-tracker', exportedAt: new Date().toISOString(), ...serialize(this.#state) }, null, 2);
  }

  /** Ghi đè toàn bộ dữ liệu. Ném lỗi nếu file không hợp lệ. Trả về số thói quen đã nhập. */
  importData(text) {
    let raw;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new Error('File không phải JSON hợp lệ');
    }
    if (!raw || !Array.isArray(raw.habits)) throw new Error('File không phải backup Habit Tracker');
    this.#state = sanitizeState(raw);
    this.#commit({ type: 'import' });
    return this.#state.habits.length;
  }

  reset() {
    // Giữ trạng thái đã khảo sát để không bị hỏi lại ngay sau khi xoá dữ liệu.
    const { onboarded, profile } = this.#state.settings;
    this.#state = defaultState();
    Object.assign(this.#state.settings, { onboarded, profile });
    this.#commit({ type: 'reset' });
  }

  #load() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      if (raw == null) {
        const legacyKey = LEGACY_KEYS.find((k) => localStorage.getItem(k) != null);
        if (legacyKey) raw = localStorage.getItem(legacyKey);
      }
      return raw ? sanitizeState(JSON.parse(raw)) : defaultState();
    } catch (err) {
      console.error('[store] Dữ liệu hỏng, đã sao lưu bản gốc:', err);
      // Giữ lại bản hỏng để có thể cứu tay, tránh bị ghi đè ở lần lưu kế tiếp.
      try { if (raw) localStorage.setItem(CORRUPT_BACKUP_KEY, raw); } catch { /* bỏ qua */ }
      this.lastError = err;
      return defaultState();
    }
  }

  #commit(change) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serialize(this.#state)));
      this.lastError = null;
    } catch (err) {
      // Hết dung lượng / chế độ riêng tư: vẫn chạy được trong phiên này.
      console.error('[store] Không lưu được:', err);
      this.lastError = err;
    }
    for (const fn of this.#listeners) fn(change);
  }
}

export const store = new Store();
