// Khảo sát sức khoẻ lần đầu: hỏi 8 câu → chấm điểm 6 mảng (như chuyên gia) → gợi ý thói quen.
// Nội dung y khoa ở mức khuyến nghị phổ thông (WHO, các hiệp hội giấc ngủ), không thay tư vấn bác sĩ.

import { habitIconSvg, icon } from './icons.js';
import { store } from './store.js';
import { h, ring } from './ui.js';

// ---------- Câu hỏi ----------
const QUESTIONS = [
  {
    id: 'sleep', title: 'Mỗi đêm bạn thường ngủ bao lâu?', sub: 'Tính trung bình các ngày gần đây', icon: 'moon', color: '#5e5ce6',
    options: [
      { v: 'lt5', label: 'Dưới 5 tiếng', score: 15 },
      { v: '5to6', label: '5 – 6 tiếng', score: 50 },
      { v: '7to8', label: '7 – 8 tiếng', score: 100 },
      { v: 'gt9', label: 'Trên 9 tiếng', score: 70 },
    ],
  },
  {
    id: 'wake', title: 'Bạn thường thức dậy lúc mấy giờ?', sub: 'Giờ dậy đều đặn giúp nhịp sinh học ổn định', icon: 'alarm', color: '#ff9f0a',
    options: [
      { v: 'early', label: 'Trước 6 giờ', score: 100 },
      { v: 'six', label: '6 – 7 giờ', score: 95 },
      { v: 'late', label: '7 – 9 giờ', score: 70 },
      { v: 'irregular', label: 'Sau 9 giờ / thất thường', score: 35 },
    ],
  },
  {
    id: 'water', title: 'Mỗi ngày bạn uống bao nhiêu nước?', sub: '1 chai nhỏ ≈ 0,5 lít', icon: 'drop', color: '#14c4a5',
    options: [
      { v: 'lt1', label: 'Dưới 1 lít', score: 25 },
      { v: '1to15', label: '1 – 1,5 lít', score: 55 },
      { v: '15to2', label: '1,5 – 2 lít', score: 85 },
      { v: 'gt2', label: 'Trên 2 lít', score: 100 },
    ],
  },
  {
    id: 'exercise', title: 'Mỗi tuần bạn vận động bao nhiêu buổi?', sub: 'Đi bộ nhanh, chạy, gym, thể thao… ít nhất 20 phút', icon: 'run', color: '#ff453a',
    options: [
      { v: 'none', label: 'Hầu như không', score: 20 },
      { v: 'low', label: '1 – 2 buổi', score: 55 },
      { v: 'mid', label: '3 – 4 buổi', score: 90 },
      { v: 'high', label: '5 buổi trở lên', score: 100 },
    ],
  },
  {
    id: 'screen', title: 'Bạn dùng điện thoại giải trí bao lâu mỗi ngày?', sub: 'Không tính thời gian học / làm việc', icon: 'phoneOff', color: '#bf5af2',
    options: [
      { v: 'lt2', label: 'Dưới 2 tiếng', score: 100 },
      { v: '2to4', label: '2 – 4 tiếng', score: 75 },
      { v: '4to6', label: '4 – 6 tiếng', score: 45 },
      { v: 'gt6', label: 'Trên 6 tiếng', score: 20 },
    ],
  },
  {
    id: 'stress', title: 'Gần đây bạn thấy căng thẳng ở mức nào?', sub: 'Học hành, công việc, chuyện cá nhân…', icon: 'heart', color: '#ff375f',
    options: [
      { v: 'low', label: 'Thoải mái', score: 100 },
      { v: 'mid', label: 'Hơi áp lực', score: 70 },
      { v: 'high', label: 'Khá căng thẳng', score: 40 },
      { v: 'very', label: 'Rất căng thẳng', score: 20 },
    ],
  },
  {
    id: 'morning', title: 'Vừa thức dậy, bạn thường…', sub: 'Thói quen 15 phút đầu tiên trong ngày', icon: 'sunrise', color: '#f5b700',
    options: [
      { v: 'phone', label: 'Nằm lướt điện thoại', score: 30 },
      { v: 'snooze', label: 'Tắt báo thức, ngủ tiếp', score: 35 },
      { v: 'sluggish', label: 'Dậy ngay nhưng uể oải', score: 65 },
      { v: 'routine', label: 'Có thói quen buổi sáng tốt', score: 100 },
    ],
  },
  {
    id: 'goals', title: 'Bạn muốn cải thiện điều gì nhất?', sub: 'Chọn một hoặc nhiều mục', icon: 'target', color: '#0a84ff', multi: true,
    options: [
      { v: 'sleep', label: 'Ngủ ngon hơn', icon: 'moon' },
      { v: 'fit', label: 'Khoẻ & săn chắc hơn', icon: 'dumbbell' },
      { v: 'focus', label: 'Tập trung học/làm tốt hơn', icon: 'book' },
      { v: 'calm', label: 'Bớt căng thẳng', icon: 'lotus' },
      { v: 'skin', label: 'Chăm sóc bản thân', icon: 'sparkle' },
      { v: 'morning', label: 'Kỷ luật buổi sáng', icon: 'sunrise' },
    ],
  },
];

// ---------- Thư viện thói quen phổ thông (dựa trên các thói quen trong app mẫu) ----------
const LIBRARY = {
  wake: { name: 'Thức dậy đúng giờ', desc: 'Cùng một giờ mỗi ngày', icon: 'alarm', color: '#ff9f0a' },
  getup: { name: 'Ra khỏi giường ngay', desc: 'Không nằm nướng lướt điện thoại', icon: 'sunrise', color: '#f5b700' },
  water: { name: 'Uống nước', desc: '1,5 – 2 lít mỗi ngày', icon: 'drop', color: '#14c4a5' },
  cold: { name: 'Tắm nước lạnh', desc: 'Tỉnh táo buổi sáng', icon: 'snowflake', color: '#0a84ff' },
  face: { name: 'Rửa mặt', desc: 'Chăm sóc da sáng & tối', icon: 'smile', color: '#16c1d8' },
  stretch: { name: 'Giãn cơ', desc: '5 phút mỗi ngày', icon: 'stretch', color: '#30d158' },
  walk: { name: 'Đi dạo', desc: '30 phút mỗi ngày', icon: 'footprints', color: '#ff8a1e' },
  workout: { name: 'Tập thể dục', desc: '30 phút', icon: 'dumbbell', color: '#ff453a' },
  sleep: { name: 'Ngủ trước 23h', desc: 'Đủ 7 – 9 tiếng', icon: 'moon', color: '#5e5ce6' },
  nophone: { name: 'Cất điện thoại trước khi ngủ', desc: '30 – 60 phút trước giờ ngủ', icon: 'phoneOff', color: '#bf5af2' },
  meditate: { name: 'Thiền / hít thở', desc: '10 phút mỗi ngày', icon: 'lotus', color: '#8b7dff' },
  read: { name: 'Đọc sách', desc: '10 trang mỗi ngày', icon: 'book', color: '#f5b700' },
  veggie: { name: 'Ăn rau & trái cây', desc: 'Mỗi bữa một phần rau', icon: 'leaf', color: '#30d158' },
  journal: { name: 'Viết nhật ký', desc: '3 điều biết ơn', icon: 'pen', color: '#ff375f' },
};

// ---------- Phân tích ----------
const AREAS = [
  {
    key: 'sleep', label: 'Giấc ngủ', icon: 'moon', color: '#5e5ce6',
    score: (a) => Math.round((pick('sleep', a).score * 2 + pick('wake', a).score) / 3),
    note: (a) => ({
      lt5: 'Người trưởng thành nên ngủ 7 – 9 tiếng mỗi đêm. Ngủ dưới 5 tiếng kéo dài làm giảm trí nhớ, khả năng tập trung và sức đề kháng — đây là mảng nên ưu tiên nhất.',
      '5to6': 'Bạn đang thiếu ngủ nhẹ. Người trưởng thành nên ngủ 7 – 9 tiếng; thử lên giường sớm hơn 30 phút mỗi tuần cho tới khi đủ giấc.',
      '7to8': 'Thời lượng ngủ đang ở mức khuyến nghị. Giữ giờ ngủ và giờ dậy cố định, kể cả cuối tuần, để nhịp sinh học ổn định.',
      gt9: 'Ngủ trên 9 tiếng thường xuyên có thể khiến bạn uể oải hơn. Thử cố định giờ thức dậy và ra ngoài đón nắng sáng.',
    })[a.sleep],
  },
  {
    key: 'water', label: 'Nước', icon: 'drop', color: '#14c4a5',
    score: (a) => pick('water', a).score,
    note: (a) => (['lt1', '1to15'].includes(a.water)
      ? 'Cơ thể thường cần khoảng 1,5 – 2 lít nước mỗi ngày (nhiều hơn khi vận động hoặc trời nóng). Thiếu nước dễ gây mệt mỏi, khó tập trung. Mẹo: để sẵn chai nước trên bàn.'
      : 'Lượng nước đã khá tốt. Chia đều trong ngày thay vì uống dồn một lúc, và uống thêm khi vận động.'),
  },
  {
    key: 'exercise', label: 'Vận động', icon: 'run', color: '#ff453a',
    score: (a) => pick('exercise', a).score,
    note: (a) => (['none', 'low'].includes(a.exercise)
      ? 'WHO khuyến nghị người trưởng thành vận động cường độ vừa 150 – 300 phút mỗi tuần. Bắt đầu nhẹ nhàng: đi bộ 20 – 30 phút mỗi ngày đã là một bước lớn.'
      : 'Bạn vận động đều đặn — rất tốt. Đừng quên giãn cơ và ngủ đủ để cơ thể phục hồi.'),
  },
  {
    key: 'screen', label: 'Màn hình', icon: 'phoneOff', color: '#bf5af2',
    score: (a) => pick('screen', a).score,
    note: (a) => (['4to6', 'gt6'].includes(a.screen)
      ? 'Dùng điện thoại nhiều, nhất là trước giờ ngủ, dễ làm bạn ngủ muộn và ngủ kém sâu. Thử cất máy 30 – 60 phút trước khi ngủ và thay bằng đọc sách.'
      : 'Bạn kiểm soát thời gian dùng điện thoại khá tốt. Giữ thói quen không dùng máy ngay trước khi ngủ.'),
  },
  {
    key: 'mind', label: 'Tinh thần', icon: 'heart', color: '#ff375f',
    score: (a) => pick('stress', a).score,
    note: (a) => (['high', 'very'].includes(a.stress)
      ? 'Căng thẳng kéo dài ảnh hưởng tới giấc ngủ và sức khoẻ. Vài phút hít thở sâu, thiền hoặc viết nhật ký mỗi ngày có thể giúp ích. Nếu cảm giác này kéo dài, hãy chia sẻ với người thân hoặc chuyên gia tâm lý.'
      : 'Tinh thần của bạn đang khá ổn. Duy trì vận động và ngủ đủ để giữ cân bằng.'),
  },
  {
    key: 'morning', label: 'Buổi sáng', icon: 'sunrise', color: '#f5b700',
    score: (a) => pick('morning', a).score,
    note: (a) => ({
      phone: 'Lướt điện thoại ngay khi vừa mở mắt dễ làm mất đà cả buổi sáng. Thử để điện thoại xa giường và rời giường ngay khi chuông reo.',
      snooze: 'Bấm "báo lại" nhiều lần khiến cơ thể khó tỉnh hẳn. Đặt một giờ báo thức duy nhất và đứng dậy ngay — ánh sáng và nước mát sẽ giúp bạn tỉnh.',
      sluggish: 'Uể oải buổi sáng thường do thiếu ngủ hoặc thiếu nước. Một cốc nước, rửa mặt nước mát và vài động tác giãn cơ sẽ giúp bạn tỉnh táo hơn.',
      routine: 'Bạn đã có thói quen buổi sáng tốt — đây là nền tảng tuyệt vời để xây thêm thói quen mới.',
    })[a.morning],
  },
];

function pick(qid, answers) {
  return QUESTIONS.find((q) => q.id === qid).options.find((o) => o.v === answers[qid]) ?? { score: 50 };
}

const statusOf = (score) => (score >= 80
  ? { label: 'Tốt', cls: 'good' }
  : score >= 50 ? { label: 'Cần cải thiện', cls: 'mid' } : { label: 'Nên ưu tiên', cls: 'bad' });

/** Gợi ý thói quen: cộng điểm + lý do theo câu trả lời, lấy những mục điểm cao nhất. */
function recommend(a) {
  const rec = {};
  const add = (key, pts, reason) => {
    rec[key] ??= { key, score: 0, reasons: [] };
    rec[key].score += pts;
    if (reason && !rec[key].reasons.includes(reason)) rec[key].reasons.push(reason);
  };
  if (['lt5', '5to6'].includes(a.sleep)) { add('sleep', 5, 'Bạn đang ngủ chưa đủ 7 tiếng'); add('nophone', 3, 'Giúp ngủ sớm và sâu hơn'); }
  if (['late', 'irregular'].includes(a.wake)) add('wake', 4, 'Giờ dậy chưa đều');
  if (['phone', 'snooze'].includes(a.morning)) { add('getup', 5, 'Hay nằm nướng sau khi thức'); add('wake', 2); }
  if (a.morning === 'sluggish') { add('face', 3, 'Giúp tỉnh táo buổi sáng'); add('water', 2, 'Uống nước ngay khi thức dậy'); }
  if (['lt1', '1to15'].includes(a.water)) add('water', 5, 'Bạn đang uống chưa đủ nước');
  if (['none', 'low'].includes(a.exercise)) { add('walk', 5, 'Vận động dưới mức khuyến nghị'); add('stretch', 3, 'Bắt đầu nhẹ nhàng, dễ duy trì'); }
  if (['mid', 'high'].includes(a.exercise)) add('stretch', 3, 'Phục hồi sau khi tập');
  if (['4to6', 'gt6'].includes(a.screen)) { add('nophone', 4, 'Thời gian dùng điện thoại cao'); add('read', 3, 'Thay lướt mạng bằng đọc sách'); }
  if (['high', 'very'].includes(a.stress)) { add('meditate', 5, 'Giảm căng thẳng'); add('journal', 3, 'Giải toả suy nghĩ'); add('walk', 2); }
  const goals = a.goals ?? [];
  if (goals.includes('sleep')) { add('sleep', 3, 'Mục tiêu: ngủ ngon hơn'); add('nophone', 2); }
  if (goals.includes('fit')) { add('workout', 4, 'Mục tiêu: khoẻ & săn chắc'); add('veggie', 3, 'Dinh dưỡng đi cùng tập luyện'); add('water', 1); }
  if (goals.includes('focus')) { add('read', 3, 'Mục tiêu: tập trung tốt hơn'); add('meditate', 2, 'Rèn khả năng tập trung'); }
  if (goals.includes('calm')) { add('meditate', 3, 'Mục tiêu: bớt căng thẳng'); add('journal', 2); }
  if (goals.includes('skin')) { add('face', 4, 'Mục tiêu: chăm sóc bản thân'); add('water', 2); add('sleep', 1); }
  if (goals.includes('morning')) { add('getup', 3, 'Mục tiêu: kỷ luật buổi sáng'); add('cold', 3, 'Khởi động ngày mới tỉnh táo'); add('wake', 2); }
  // Luôn có ít nhất vài thói quen nền tảng.
  add('water', 1, 'Thói quen nền tảng ai cũng nên có');
  add('stretch', 1);
  return Object.values(rec).sort((x, y) => y.score - x.score);
}

// ---------- UI ----------
const root = document.getElementById('onboarding');
let state = null;

export function shouldOnboard() {
  return !store.settings.onboarded;
}

export function openOnboarding(onDone) {
  state = { step: -1, answers: { ...(store.settings.profile ?? {}) }, picked: null, onDone, dir: 1 };
  if (!Array.isArray(state.answers.goals)) state.answers.goals = [];
  root.hidden = false;
  root.classList.remove('ob-leaving');
  document.body.classList.add('ob-open');
  render();
}

function close(added) {
  root.classList.add('ob-leaving');
  document.body.classList.remove('ob-open');
  setTimeout(() => { root.hidden = true; root.replaceChildren(); }, 380);
  state.onDone?.(added);
  state = null;
}

function go(step) {
  state.dir = step > state.step ? 1 : -1;
  state.step = step;
  render();
}

function finishSurvey(added = null) {
  const profile = { ...state.answers };
  store.setSettings({ onboarded: true, profile });
  close(added);
}

function render() {
  const total = QUESTIONS.length;
  const s = state.step;
  const top = h('div', { className: 'ob-top' },
    s >= 0 ? h('button', { type: 'button', className: 'circle-btn', 'aria-label': 'Quay lại', onclick: () => go(s - 1) }, icon('back', 20)) : h('span', { className: 'spacer-40' }),
    s >= 0 && s < total ? h('div', { className: 'ob-progress', 'aria-hidden': 'true' },
      ...QUESTIONS.map((_, i) => h('span', { className: i < s ? 'done' : i === s ? 'now' : '' }))) : h('span', { className: 'flex1' }),
    h('button', { type: 'button', className: 'ob-skip', onclick: () => finishSurvey() }, 'Bỏ qua'),
  );

  let body;
  if (s === -1) body = welcome();
  else if (s < total) body = question(QUESTIONS[s], s, total);
  else if (s === total) body = report();
  else body = suggestions();

  body.classList.add(state.dir > 0 ? 'ob-in-right' : 'ob-in-left');
  root.replaceChildren(h('div', { className: 'ob-shell' }, top, body));
  root.scrollTop = 0;
}

function welcome() {
  return h('div', { className: 'ob-step ob-welcome' },
    h('div', { className: 'ob-hero' },
      h('div', { className: 'ob-orb' }, icon('heartPulse', 46)),
    ),
    h('h1', { className: 'ob-title' }, 'Chào bạn 👋'),
    h('p', { className: 'ob-sub' }, 'Mình là trợ lý thói quen của bạn. Trả lời 8 câu hỏi ngắn (khoảng 1 phút) về giấc ngủ, ăn uống, vận động và tinh thần — mình sẽ đánh giá sức khoẻ tổng quan và gợi ý những thói quen phù hợp nhất cho bạn.'),
    h('div', { className: 'ob-feats' },
      feat('moon', '#5e5ce6', 'Đánh giá 6 mảng sức khoẻ'),
      feat('target', '#ff9f0a', 'Gợi ý thói quen theo bạn'),
      feat('sparkle', '#30d158', 'Dữ liệu chỉ lưu trên máy'),
    ),
    h('button', { type: 'button', className: 'btn-primary ob-cta', onclick: () => go(0) }, 'Bắt đầu'),
  );
}

function feat(ic, color, text) {
  return h('div', { className: 'ob-feat' },
    h('span', { className: 'ob-feat-icon', style: { '--c': color } }, habitOrUi(ic, 20)), text);
}

function habitOrUi(key, size) {
  try { return habitIconSvg(key, size); } catch { return icon(key, size); }
}

function question(q, i, total) {
  const val = state.answers[q.id];
  const opts = h('div', { className: 'ob-options' }, ...q.options.map((o, idx) => {
    const selected = q.multi ? (val ?? []).includes(o.v) : val === o.v;
    return h('button', {
      type: 'button',
      className: `ob-opt${selected ? ' is-selected' : ''}`,
      style: { '--c': q.color, '--i': String(idx) },
      'aria-pressed': String(selected),
      onclick: (e) => {
        if (q.multi) {
          const set = new Set(state.answers[q.id] ?? []);
          set.has(o.v) ? set.delete(o.v) : set.add(o.v);
          state.answers[q.id] = [...set];
          e.currentTarget.classList.toggle('is-selected');
          e.currentTarget.setAttribute('aria-pressed', String(set.has(o.v)));
          root.querySelector('.ob-next').disabled = set.size === 0;
        } else {
          state.answers[q.id] = o.v;
          root.querySelectorAll('.ob-opt').forEach((b) => b.classList.toggle('is-selected', b === e.currentTarget));
          setTimeout(() => state && state.step === i && go(i + 1), 260); // tự sang câu tiếp
        }
      },
    },
    o.icon ? h('span', { className: 'ob-opt-icon' }, habitIconSvg(o.icon, 20)) : h('span', { className: 'ob-radio' }),
    h('span', { className: 'ob-opt-label' }, o.label),
    h('span', { className: 'ob-opt-check' }, icon('check', 16)));
  }));

  return h('div', { className: 'ob-step' },
    h('div', { className: 'ob-q-icon', style: { '--c': q.color } }, habitIconSvg(q.icon, 30)),
    h('div', { className: 'ob-overline' }, `Câu ${i + 1}/${total}`),
    h('h2', { className: 'ob-title' }, q.title),
    h('p', { className: 'ob-sub' }, q.sub),
    opts,
    q.multi ? h('button', {
      type: 'button', className: 'btn-primary ob-cta ob-next', disabled: !(val ?? []).length, onclick: () => go(i + 1),
    }, 'Xem kết quả') : null,
  );
}

function report() {
  const a = state.answers;
  const areas = AREAS.map((ar) => ({ ...ar, value: ar.score(a) }));
  const overall = Math.round(areas.reduce((t, x) => t + x.value, 0) / areas.length);
  const st = statusOf(overall);
  const headline = overall >= 80
    ? 'Nền tảng sức khoẻ của bạn khá vững. Hãy giữ nhịp và nâng cấp thêm vài thói quen nhỏ.'
    : overall >= 50
      ? 'Bạn đang ở mức trung bình — vài thay đổi nhỏ, đều đặn sẽ tạo khác biệt rõ rệt sau 2 – 4 tuần.'
      : 'Có vài mảng cần ưu tiên. Đừng lo — bắt đầu từ 2 – 3 thói quen nhỏ là đủ, không cần thay đổi tất cả cùng lúc.';
  const weakest = [...areas].sort((x, y) => x.value - y.value)[0];

  return h('div', { className: 'ob-step' },
    h('div', { className: 'ob-overline' }, 'Đánh giá tổng quan'),
    h('h2', { className: 'ob-title' }, 'Hồ sơ sức khoẻ của bạn'),
    h('div', { className: `ob-score ${st.cls}` },
      ring(overall / 100, String(overall), { size: 96, stroke: 8, cls: 'ring-lg' }),
      h('div', {},
        h('div', { className: `ob-pill ${st.cls}` }, st.label),
        h('p', { className: 'ob-score-text' }, headline),
        weakest.value < 80 ? h('p', { className: 'ob-score-text muted' }, `Ưu tiên số 1: ${weakest.label.toLowerCase()}.`) : null)),
    h('div', { className: 'ob-areas' }, ...areas.map((ar, idx) => {
      const s = statusOf(ar.value);
      return h('div', { className: 'ob-area', style: { '--c': ar.color, '--i': String(idx) } },
        h('div', { className: 'ob-area-head' },
          h('span', { className: 'ob-area-icon' }, habitIconSvg(ar.icon, 18)),
          h('span', { className: 'ob-area-label' }, ar.label),
          h('span', { className: `ob-pill small ${s.cls}` }, s.label)),
        h('div', { className: 'bar' }, h('div', { className: 'bar-fill', style: { width: `${ar.value}%`, background: ar.color } })),
        h('p', { className: 'ob-area-note' }, ar.note(a)));
    })),
    h('p', { className: 'ob-disclaimer' }, 'Gợi ý mang tính tham khảo dựa trên khuyến nghị phổ thông, không thay thế tư vấn của bác sĩ.'),
    h('button', { type: 'button', className: 'btn-primary ob-cta', onclick: () => go(QUESTIONS.length + 1) }, 'Xem thói quen gợi ý cho bạn'),
  );
}

function suggestions() {
  const existing = new Set(store.habits.map((x) => x.name.toLowerCase()));
  const recs = recommend(state.answers);
  if (!state.picked) {
    // Chọn sẵn tối đa 5 gợi ý mạnh nhất (bỏ cái đã có).
    state.picked = new Set(recs.filter((r) => !existing.has(LIBRARY[r.key].name.toLowerCase())).slice(0, 5).map((r) => r.key));
  }
  const recKeys = new Set(recs.map((r) => r.key));
  const others = Object.keys(LIBRARY).filter((k) => !recKeys.has(k));

  const rowFor = (key, reasons, idx) => {
    const lib = LIBRARY[key];
    const has = existing.has(lib.name.toLowerCase());
    const on = state.picked.has(key);
    return h('button', {
      type: 'button',
      className: `ob-habit${on ? ' is-on' : ''}${has ? ' is-has' : ''}`,
      style: { '--c': lib.color, '--i': String(idx) },
      disabled: has,
      'aria-pressed': String(on),
      onclick: (e) => {
        const nowOn = !state.picked.has(key);
        if (nowOn) state.picked.add(key); else state.picked.delete(key);
        e.currentTarget.classList.toggle('is-on', nowOn);
        e.currentTarget.setAttribute('aria-pressed', String(nowOn));
        updateCta();
      },
    },
    h('span', { className: 'ob-habit-icon' }, habitIconSvg(lib.icon, 22)),
    h('span', { className: 'ob-habit-text' },
      h('span', { className: 'ob-habit-name' }, lib.name),
      h('span', { className: 'ob-habit-desc' }, has ? 'Đã có trong danh sách' : (reasons[0] ?? lib.desc))),
    h('span', { className: 'ob-toggle' }, icon('check', 16)));
  };

  const cta = h('button', { type: 'button', className: 'btn-primary ob-cta', onclick: () => {
    const list = [...state.picked].map((k) => ({ ...LIBRARY[k] }));
    const n = store.addHabits(list);
    finishSurvey(n);
  } });
  const updateCta = () => {
    const n = state.picked.size;
    cta.disabled = n === 0;
    cta.textContent = n ? `Bắt đầu với ${n} thói quen` : 'Chọn ít nhất 1 thói quen';
  };
  updateCta();

  let idx = 0;
  return h('div', { className: 'ob-step' },
    h('div', { className: 'ob-overline' }, 'Dành riêng cho bạn'),
    h('h2', { className: 'ob-title' }, 'Thói quen gợi ý'),
    h('p', { className: 'ob-sub' }, 'Đã chọn sẵn những thói quen quan trọng nhất. Bắt đầu ít mà đều sẽ bền hơn nhiều mà bỏ dở.'),
    h('div', { className: 'ob-list' }, ...recs.map((r) => rowFor(r.key, r.reasons, idx++))),
    others.length ? h('div', { className: 'section-label' }, h('span', {}, 'Thêm lựa chọn khác')) : null,
    h('div', { className: 'ob-list' }, ...others.map((k) => rowFor(k, [], idx++))),
    h('div', { className: 'ob-sticky' }, cta,
      h('button', { type: 'button', className: 'ob-later', onclick: () => finishSurvey() }, 'Để sau, tôi tự thêm')),
  );
}
