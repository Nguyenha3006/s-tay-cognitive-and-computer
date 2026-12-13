{
// ================= helpers =================
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseD = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const todayS = () => ymd(new Date());
const VN_DOW = ['CN','T2','T3','T4','T5','T6','T7'];
const fmtD = s => { const d = parseD(s); return `${VN_DOW[d.getDay()]} ${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`; };
const use = n => (window.claude && window.claude.use) ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
const LVN = {0:'Khởi động',1:'Cơ bản',2:'Trung bình',3:'Nâng cao'}, LVQ = {1:'Dễ',2:'Vừa',3:'Khó'};
const lvTag = (lv, names = LVN) => lv == null ? '' : `<span class="lvl l${lv}" title="Độ khó">${'●'.repeat(Math.max(1,lv))}${'○'.repeat(3-Math.max(1,lv))} ${names[lv]}</span>`;
const baseT = t => t.replace(/\s*\((?:phần|part) \d+\)\s*$/,'').replace(/\s*[–-]\s*ngày \d+\/\d+\s*$/,'').trim();
const partOf = t => { let m = t.match(/\((?:phần|part) (\d+)\)\s*$/); if (m) return ` (phần ${m[1]})`; m = t.match(/ngày (\d+\/\d+)\s*$/); return m ? ` (buổi ${m[1]})` : ''; };
function vietnamize(){ // gắn bản tiếng Việt dễ hiểu vào từng buổi học
  for (const it of Object.values(D.items)){ const v = D.vi && D.vi[it.c + '|' + baseT(it.t)]; if (!v || it.g) continue;
    it.t0 = baseT(it.t) !== v.t ? it.t : ''; it.t = v.t + partOf(it.t); it.g = v.g; it.vd = v.vd; it.lv = v.lv; }
}
const KIND = {video:'Video bài giảng', read:'Đọc tài liệu', pset:'Bài tập', code:'Code', lab:'Lab', project:'Dự án', review:'Ôn tập'};
let toastT;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'),2200); }
function blobSave(name, data){ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], {type:'text/plain;charset=utf-8'})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
async function copyText(txt){ try{ await navigator.clipboard.writeText(txt); toast('Đã sao chép'); }catch(e){ toast('Trình duyệt chặn sao chép – hãy bôi đen và sao chép thủ công'); } }

// ================= state =================
const DEF = {v:1, start: todayS(), time:'20:00', days:[1,2,3,4,5,6,0], dir:'hmi', pace:'mit', certs:{}, pf:{}, pfurl:{}, done:{}, notes:{}, maic:{}, rev:{}, quiz:{}, wrong:[], log:{}, notified:'', revN:0, revLog:{}, qLog:{}, badges:{}, best:0, lv:{}, pr:{}, prc:{}, prv:{}};
let S = structuredClone(DEF);
let LS = null; try { LS = window.localStorage; } catch(e) {}
try { const raw = LS && LS.getItem('so-hoc-69'); if (raw) S = Object.assign(structuredClone(DEF), JSON.parse(raw)); } catch(e) {}
let dbRef = null, saving = false, pending = false, saveT;
function save(){
  try { LS && LS.setItem('so-hoc-69', JSON.stringify(S)); } catch(e) {}
  clearTimeout(saveT); saveT = setTimeout(flush, 1200);
}
async function flush(){
  if (!dbRef) return;
  if (saving) { pending = true; return; }
  saving = true;
  try { await dbRef.set(JSON.parse(JSON.stringify(S))); $('#sync').textContent = 'Tiến độ đã lưu vào tài khoản Claude của bạn'; }
  catch(e){ $('#sync').textContent = 'Chưa lưu được lên tài khoản – đang giữ trong trình duyệt này'; }
  saving = false; if (pending) { pending = false; flush(); }
}

// ================= data =================
let D = null, BANK = null, SEQ = [], POS = {};
let CODE = [
  {f:'ps1_nernst_rc.py', t:'PS1 – Nernst & mạch RC', d:'Tính điện thế Nernst của K⁺, Na⁺, Cl⁻, Ca²⁺ và mô phỏng màng tế bào như mạch RC với xung dòng.'},
  {f:'ps2_lif_hh.py', t:'PS2 – Integrate-and-fire & Hodgkin–Huxley', d:'Mô phỏng LIF, vẽ đường cong f–I, và giải mô hình Hodgkin–Huxley với các cổng n, m, h.'},
  {f:'ps4_sta.py', t:'PS4 – Spike-triggered average', d:'Ước lượng receptive field từ chuỗi spike bằng STA trên mô hình LNP mô phỏng.'},
  {f:'ps5_eeg_spectrum.py', t:'PS5 – Phổ tín hiệu EEG', d:'Phổ Welch và spectrogram cho EEG mô phỏng; thấy sóng alpha tăng khi nhắm mắt.'},
  {f:'ps6_perceptron_pca.py', t:'PS6 – Perceptron & PCA', d:'Huấn luyện perceptron trên 2 cụm điểm và chạy PCA trên hoạt động quần thể neuron 10 chiều.'},
  {f:'ps7_hopfield.py', t:'PS7 – Mạng Hopfield', d:'Lưu mẫu bằng quy tắc Hebb và nhớ lại từ gợi ý bị nhiễu; theo dõi năng lượng mạng.'},
  {f:'bayes_number_game.py', t:'9.66J – Number game Bayes', d:'Suy luận khái niệm từ vài ví dụ với nguyên lý kích thước (size principle).'},
  {f:'neural_decoding.py', t:'RES.9-003 – Giải mã thần kinh', d:'Bộ giải mã tương quan cực đại với cross-validation; độ chính xác theo số neuron.'},
  {f:'psychometric_fit.py', t:'9.35 – Hàm tâm trắc', d:'Khớp hàm logistic bằng hợp lý cực đại để tìm PSE và độ dốc từ dữ liệu ảo giác.'},
];

const GROUPS = () => S.pace === 'mit' ? D.sems : D.phases;
function interleave(tracks, gid, counter){
  // round-robin; portfolio tracks are back-loaded so they end with the semester, after the theory they build on
  const out = [], maxLen = Math.max(0, ...tracks.map(t => t.length));
  const off = tracks.map(t => (t.length && D.items[t[0]]?.pf) ? maxLen - t.length : 0);
  for (let r = 0; r < maxLen; r++){
    tracks.forEach((t, j) => {
      const k = r - off[j]; if (k < 0 || k >= t.length) return;
      out.push({key:t[k], ph:gid}); counter.since++;
      if (counter.since === 6){ out.push({key:'R'+(++counter.r), ph:gid, review:true}); counter.since = 0; }
    });
  }
  return out;
}
function studyDays(from, to){
  const days = S.days.length ? S.days : [0,1,2,3,4,5,6], out = [];
  for (let d = parseD(from); ymd(d) <= to; d = addDays(d,1)) if (days.includes(d.getDay())) out.push(ymd(d));
  return out;
}
function buildSeq(){
  SEQ = []; POS = {};
  const counter = {since:0, r:0};
  for (const g of GROUPS()){
    const tracks = (S.dir === 'neuro' && g.alt) ? g.alt : g.tracks;
    const es = interleave(tracks, g.id, counter);
    if (S.pace === 'mit'){
      const ds = studyDays(g.from, g.to);
      es.forEach((e, j) => e.date = ds[Math.floor(j * ds.length / es.length)] || g.to);
    }
    SEQ.push(...es);
  }
  SEQ.forEach((e,i) => POS[e.key] = i);
  if (S.pace !== 'mit'){
    const days = S.days.length ? S.days : [0,1,2,3,4,5,6];
    let d = parseD(S.start);
    for (const e of SEQ){ while (!days.includes(d.getDay())) d = addDays(d,1); e.date = ymd(d); d = addDays(d,1); }
  }
}
const item = e => e.review ? {c:'', k:'review', t:'Buổi ôn tập: thẻ đến hạn + 5 câu trắc nghiệm', s:['Làm hết thẻ ôn tập đến hạn ở mục Ôn tập','Làm 5 câu trắc nghiệm trong Kho bài tập','Đọc lại ghi chú tuần này, viết 3 điều đã hiểu rõ hơn'], m:45} : D.items[e.key];
const curIndex = () => { const i = SEQ.findIndex(e => !S.done[e.key]); return i < 0 ? SEQ.length-1 : i; };
const phaseName = id => GROUPS().find(p => p.id === id)?.name || '';

// ================= OpenMAIC =================
function maicReq(e){
  const it = item(e); const c = D.courses[it.c] || {n:'', u:''};
  return `Hãy tạo một lớp học tương tác bằng tiếng Việt (15–20 phút) cho người tự học ngành Computation and Cognition (MIT Course 6-9).
Chủ đề buổi học: ${it.t}${it.t0 ? ' (tên gốc: ' + it.t0 + ')' : ''}
Giải thích dễ hiểu: ${it.g || ''}
Thuộc khóa: MIT ${it.c} – ${c.n}
Tài liệu gốc: ${it.u} (MIT OpenCourseWare, CC BY-NC-SA 4.0)
Yêu cầu:
- Giải thích trực quan khái niệm cốt lõi, giữ thuật ngữ tiếng Anh trong ngoặc.
- Có ít nhất một mô phỏng/tương tác HTML để người học tự thay đổi tham số.
- Dùng bảng trắng để viết và giải thích công thức quan trọng.
- 5 câu quiz trắc nghiệm có giải thích đáp án.
- Một đoạn thảo luận ngắn giữa giáo viên AI và bạn học AI về một hiểu lầm thường gặp.
- Kết thúc bằng tóm tắt 5 ý chính và 1 câu hỏi để tự ôn vào ngày mai.`;
}
let maicKey = null;
function openMaic(key){
  const e = SEQ[POS[key]]; maicKey = key;
  $('#maicFor').textContent = item(e).t;
  $('#maicText').value = maicReq(e);
  $('#maicUrl').value = S.maic[key] || '';
  const dlg = $('#maic'); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open','');
}
$('#maicCopy').onclick = () => copyText($('#maicText').value);
$('#maicClose').onclick = () => $('#maic').close();
$('#maicSave').onclick = () => {
  const u = $('#maicUrl').value.trim();
  if (u && !/^https:\/\//.test(u)) { toast('Link phải bắt đầu bằng https://'); return; }
  if (u) S.maic[maicKey] = u; else delete S.maic[maicKey];
  save(); toast('Đã lưu link lớp học'); $('#maic').close(); renderAll();
};
$('#maic7').onclick = () => {
  const i = curIndex(); const list = SEQ.slice(i).filter(e => !e.review).slice(0,7);
  copyText(list.map((e,n) => `===== Bài ${n+1} (${fmtD(e.date)}) =====\n` + maicReq(e)).join('\n\n'));
};

// ================= Today: game layer =================
const SPIKE = (sz=18, col='currentColor') => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 15h5l2.5-11 4 17 2.5-9H22" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const keyMin = k => /^R\d+$/.test(k) ? 45 : (D.items[k]?.m || 30);
function xpTotal(){
  let x = 0; for (const k in S.done) x += keyMin(k);
  for (const id in S.quiz) x += 5 * (S.quiz[id][0] || 0);
  for (const id in (S.lv || {})) x += 20 + 10 * (S.lv[id].st || 1);
  x += 15 * Object.keys(S.pr || {}).length;
  return x + 10 * (S.revN || 0);
}
const lvOf = xp => Math.floor(Math.sqrt(xp / 40)) + 1;
const lvXp = L => 40 * (L - 1) * (L - 1);
const TITLES = [[1,'Tế bào mới'],[2,'Neuron non'],[4,'Neuron biết phát xung'],[7,'Synapse vững chắc'],[11,'Mạch vi mô'],[16,'Vỏ não thị giác'],[22,'Mạng nhận thức'],[29,'Nhà khoa học 6-9']];
const titleOf = L => TITLES.filter(t => L >= t[0]).pop()[1];
const SHORT = {s0:'Võng mạc', s1:'Đồi thị', s2:'Hồi hải mã', s3:'Trán', s4:'Tiểu não', s5:'Vỏ liên hợp', s6:'Toàn não'};
const SEMN = {s0:'IAP 2027', s1:'Xuân 2027', s2:'Hè 2027', s3:'Thu 2027', s4:'IAP 2028', s5:'Xuân 2028', s6:'Hè 2028'};
const todayPlan = () => { const t = todayS(); return SEQ.filter(e => e.date === t || (S.done[e.key] === t)); };
function bestStreak(){ const n = streak(); if (n > (S.best || 0)) { S.best = n; } return S.best || 0; }
const BADGES = [
  {id:'x1', n:'Thí nghiệm đầu', d:'Xong 1 thí nghiệm', ok: c => c.lvl >= 1, col:'#0f8a6a'},
  {id:'b1', n:'Xung đầu tiên', d:'Xong buổi đầu tiên', ok: c => c.done >= 1, col:'#f5a524'},
  {id:'s3', n:'Chuỗi 3 ngày', d:'Học 3 ngày liền', ok: c => c.best >= 3, col:'#ff7a45'},
  {id:'b10', n:'10 buổi', d:'Xong 10 buổi', ok: c => c.done >= 10, col:'#f5a524'},
  {id:'rv', n:'Nhớ lâu', d:'Ôn 1 thẻ', ok: c => c.rev >= 1, col:'#3a3ad0'},
  {id:'q25', n:'25 câu đúng', d:'Trả lời đúng 25 câu', ok: c => c.right >= 25, col:'#0f8a6a'},
  {id:'s7', n:'Chuỗi 7 ngày', d:'Học 7 ngày liền', ok: c => c.best >= 7, col:'#ff7a45'},
  {id:'lv5', n:'Cấp 5', d:'Đạt cấp 5', ok: c => c.lv >= 5, col:'#4b2fe0'},
  {id:'pf', n:'Repo đầu tiên', d:'Xong 1 bước portfolio', ok: c => c.pf >= 1, col:'#1d1b3f'},
  {id:'b50', n:'50 buổi', d:'Xong 50 buổi', ok: c => c.done >= 50, col:'#f5a524'},
  {id:'sem', n:'Qua 1 học kỳ', d:'Xong trọn 1 học kỳ', ok: c => c.sem >= 1, col:'#4b2fe0'},
  {id:'s30', n:'Chuỗi 30 ngày', d:'Học 30 ngày liền', ok: c => c.best >= 30, col:'#ff7a45'},
  {id:'x7', n:'Nhà thực nghiệm', d:'Xong cả 7 thí nghiệm', ok: c => c.lvl >= 7, col:'#0f8a6a'},
  {id:'b100', n:'100 buổi', d:'Xong 100 buổi', ok: c => c.done >= 100, col:'#f5a524'},
  {id:'c1', n:'Dòng code đầu', d:'Qua 1 bài code tự chấm', ok: c => c.pr >= 1, col:'#3a3ad0'},
  {id:'c15', n:'15 bài code', d:'Qua 15 bài thực hành', ok: c => c.pr >= 15, col:'#3a3ad0'},
  {id:'call', n:'Lập trình viên thần kinh', d:'Qua hết bài thực hành code', ok: c => c.prAll && c.pr >= c.prAll, col:'#c8243f'},
];
function counts(){
  const right = Object.values(S.quiz).reduce((a, s) => a + (s[0] || 0), 0);
  const sem = GROUPS().filter(g => { const es = SEQ.filter(e => e.ph === g.id); return es.length && es.every(e => S.done[e.key]); }).length;
  const pf = Object.values(S.pf).reduce((a, o) => a + Object.keys(o).length, 0);
  return {done: Object.keys(S.done).length, best: bestStreak(), rev: S.revN || 0, right, lv: lvOf(xpTotal()), sem, pf, lvl: Object.keys(S.lv || {}).length, pr: Object.keys(S.pr || {}).length, prAll: PR.reduce((a, m) => a + m.steps.length, 0)};
}
function badgeSvg(b, got){
  return `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 3l23 13v28L30 57 7 44V16z" fill="${got ? b.col : 'var(--line)'}"/><path d="M14 33h8l3-12 6 20 3-9h12" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function newBadges(){
  const c = counts(), out = []; S.badges = S.badges || {};
  for (const b of BADGES) if (b.ok(c) && !S.badges[b.id]) { S.badges[b.id] = todayS(); out.push(b); }
  return out;
}

function renderHud(){
  const xp = xpTotal(), L = lvOf(xp), a = lvXp(L), b = lvXp(L + 1), n = streak();
  $('#hud').innerHTML = `<span class="chip" title="${esc(titleOf(L))}">Cấp ${L}<span class="mini" aria-hidden="true"><i style="width:${(100*(xp-a)/(b-a)).toFixed(0)}%"></i></span><span class="muted" style="font-weight:500">${xp - a}/${b - a} XP</span></span><span class="chip" style="color:var(--amber)">${SPIKE(18)}<span style="color:var(--ink)">${n} ngày</span></span>`;
}

function renderAxon(){
  const groups = GROUPS(), total = SEQ.length, ci = curIndex(), doneN = SEQ.filter(e => S.done[e.key]).length;
  const W = 1000, y = 52, x0 = 14, x1 = W - 14;
  let svg = '', acc = 0;
  const X = k => x0 + (x1 - x0) * k / total;
  svg += `<line x1="${x0}" x2="${x1}" y1="${y}" y2="${y}" stroke="#3b3970" stroke-width="4" stroke-linecap="round"/>`;
  const curPh = SEQ[ci]?.ph;
  groups.forEach((g, gi) => {
    const n = SEQ.filter(e => e.ph === g.id).length; if (!n) return;
    const a = X(acc) + 5, b = X(acc + n) - 5, dn = SEQ.filter(e => e.ph === g.id && S.done[e.key]).length;
    const isNow = g.id === curPh;
    svg += `<g class="${isNow ? 'now' : ''}"><rect x="${a}" y="${y-13}" width="${b-a}" height="26" rx="13" fill="${isNow ? '#2e2b66' : '#26244f'}" stroke="${isNow ? '#6f63ff' : '#3b3970'}"/>`;
    if (dn) svg += `<rect x="${a}" y="${y-13}" width="${(b-a)*dn/n}" height="26" rx="13" fill="#f5a524"/>`;
    svg += `<text x="${(a+b)/2}" y="${y+36}" text-anchor="middle">${esc(SHORT[g.id] || g.name.split(':')[0])}</text></g>`;
    acc += n;
  });
  // node of Ranvier markers + finish
  svg += `<circle cx="${x1}" cy="${y}" r="9" fill="#1d1b3f" stroke="#f5a524" stroke-width="3"/><text x="${x1}" y="${y-22}" text-anchor="end" style="fill:#fff">Tốt nghiệp</text>`;
  const cx = X(ci + .5);
  svg += `<g aria-hidden="true"><circle class="pulse" cx="${cx}" cy="${y}" r="7" fill="none" stroke="#f5a524" stroke-width="2"/><circle id="apDot" cx="${cx}" cy="${y}" r="8" fill="#fff" stroke="#f5a524" stroke-width="4"/><text x="${Math.min(Math.max(cx, 40), x1-60)}" y="${y-22}" text-anchor="middle" style="fill:#fff">Bạn ở đây</text></g>`;
  $('#axon').innerHTML = svg;
  // one orchestrated moment: the action potential travels to where you are
  const dot = $('#apDot');
  if (dot && !matchMedia('(prefers-reduced-motion: reduce)').matches && !renderAxon.played){
    renderAxon.played = true;
    dot.animate([{transform:`translateX(${x0 - cx}px)`}, {transform:'translateX(0)'}], {duration: 1400, easing:'cubic-bezier(.2,.7,.2,1)'});
  }
  const g = groups.find(x => x.id === curPh), endD = SEQ[SEQ.length-1].date;
  const lag = SEQ.filter(e => e.date < todayS() && !S.done[e.key]).length;
  $('#axcap').innerHTML = `<span><b>${(100*doneN/total).toFixed(doneN && doneN < total/100 ? 1 : 0)}%</b> chặng đường</span><span><b>${doneN}</b> / ${total} buổi</span><span>Chương ${groups.indexOf(g)+1}/${groups.length}: ${esc(SHORT[g?.id] || '')} (${esc(SEMN[g?.id] || g?.name || '')})</span><span>${lag > 0 ? `Chậm ${lag} buổi so với lịch` : 'Đúng tiến độ'} · về đích ${esc(fmtD(endD))}</span>`;
}

function renderToday(){
  const i = curIndex(), e = SEQ[i], it = item(e), c = D.courses[it.c];
  const done = !!S.done[e.key], first = it.s[0] || 'Mở tài liệu và đọc lướt 5 phút';
  const maicUrl = S.maic[e.key];
  $('#today').innerHTML = `<article class="card quest">
    <div class="kind"><span class="tag">${esc(KIND[it.k] || '')}</span><span class="tag plain">~${it.m} phút</span><span class="tag xp">+${it.m} XP</span><span class="tag plain">Buổi ${i+1}</span>${lvTag(it.lv)}</div>
    <h2>${esc(it.t)}</h2>
    <p class="from">${c ? 'MIT ' + esc(it.c) + ' · ' + esc(c.n) : 'Buổi ôn tập'}${it.t0 ? `<br><small>Tên gốc: ${esc(it.t0)}</small>` : ''}</p>
    ${it.g ? `<div class="easy"><p class="ek">Hiểu nhanh bằng tiếng Việt</p><p>${esc(it.g)}</p>${it.vd ? `<p class="vd"><b>Ví dụ đời thường:</b> ${esc(it.vd)}</p>` : ''}${D.primers[it.c] ? `<a href="#nhap-mon" data-pr="${esc(it.c)}">Đọc nhập môn khóa ${esc(it.c)} trước →</a>` : ''}</div>` : ''}
    ${done ? `<p class="done-state">${SPIKE(24)} Đã xong buổi này</p>` : `<div class="first"><span class="n">1</span><div><p>${esc(first)}</p><small>Bước đầu tiên. Làm xong bước này là đã bắt đầu.</small></div></div>
    <div class="row"><button class="primary go" id="go">Bắt đầu 5 phút</button><button id="finish">Đánh dấu đã xong</button></div>`}
    <div class="row links">
      ${it.u ? `<a class="btn" href="${esc(it.u)}" target="_blank" rel="noopener">Tài liệu MIT OCW</a>` : `<a class="btn" href="#on-tap">Mở Ôn tập</a>`}
      ${it.code ? `<a class="btn" href="#code" data-file="${esc(it.code)}">Code ${esc(it.code)}</a>` : ''}
      ${it.lab ? `<a class="btn" href="#lab" data-lab="${esc(it.lab)}">Mở lab</a>` : ''}
      ${e.review ? '' : maicUrl ? `<a class="btn" href="${esc(maicUrl)}" target="_blank" rel="noopener">Lớp học OpenMAIC</a>` : `<button data-maic="${esc(e.key)}">Tạo lớp OpenMAIC</button>`}
    </div>
    <details><summary>Tất cả ${it.s.length} bước và ghi chú</summary>
      <ol style="padding-left:20px">${it.s.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      <label for="note">Ghi chú (dùng lại khi ôn tập)</label>
      <textarea id="note" placeholder="3–5 ý chính, công thức, câu hỏi còn thắc mắc…">${esc(S.notes[e.key]||'')}</textarea>
      ${i>0 ? '<div class="row" style="margin-top:10px"><button id="undo">Mở lại buổi trước</button></div>' : ''}
    </details></article>`;
  $('#note').oninput = ev => { S.notes[e.key] = ev.target.value; save(); };
  const f = $('#finish'); if (f) f.onclick = () => finish(e);
  const g = $('#go'); if (g) g.onclick = () => openFocus(e);
  const u = $('#undo'); if (u) u.onclick = () => { const p = SEQ[i-1]; delete S.done[p.key]; delete S.rev[p.key]; save(); renderAll(); toast('Đã mở lại buổi trước'); };
}

function renderStats(){
  renderHud(); renderAxon(); renderPath();
  const t = todayS(), plan = todayPlan(), due = dueCards().length;
  const qn = (S.qLog || {})[t] || 0, rn = (S.revLog || {})[t] || 0;
  const items = plan.map(x => ({ok: !!S.done[x.key], txt: esc(item(x).t), pts: '+' + keyMin(x.key) + ' XP'}));
  if (!items.length) items.push({ok: !!S.log[t], txt: 'Một buổi bất kỳ (hôm nay là ngày nghỉ trong lịch)', pts: '+XP'});
  items.push({ok: due === 0 && (rn > 0 || !Object.keys(S.rev).length || true) && due === 0, txt: due ? `<a href="#on-tap">Ôn ${due} thẻ đến hạn</a>` : rn ? `Đã ôn ${rn} thẻ` : 'Không có thẻ cần ôn', pts: '+10 XP/thẻ'});
  items.push({ok: qn >= 5, txt: `<a href="#bai-tap">Trả lời 5 câu trắc nghiệm</a> <span class="muted">(${Math.min(qn,5)}/5)</span>`, pts: '+5 XP/câu'});
  const okN = items.filter(x => x.ok).length, R = 22, C = 2 * Math.PI * R;
  $('#quests').innerHTML = `<div class="ring"><svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="${R}" fill="none" stroke="var(--line)" stroke-width="6"/><circle cx="28" cy="28" r="${R}" fill="none" stroke="var(--ok)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-okN/items.length)}" transform="rotate(-90 28 28)"/></svg><div><h3>Nhiệm vụ hôm nay</h3><span class="muted">${okN}/${items.length} hoàn thành</span></div></div>
    <ul class="ql">${items.map(x => `<li class="${x.ok ? 'ok' : ''}"><span class="box" aria-hidden="true">${x.ok ? '<svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7l3.5 3.5L12 3.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>' : ''}</span><span class="txt">${x.txt}</span><span class="pts">${x.pts}</span></li>`).join('')}</ul>`;
  // week strip
  const now = new Date(), mon = addDays(now, -((now.getDay() + 6) % 7)), n = streak(), best = bestStreak();
  const days = Array.from({length:7}, (_, k) => addDays(mon, k));
  $('#week').innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-end"><div><span class="big">${n}</span> <span class="muted">ngày liên tiếp</span></div><span class="muted">Kỷ lục: ${best} ngày</span></div>
    <div class="week">${days.map(d => { const s = ymd(d), on = !!S.log[s]; return `<div class="${on ? 'on' : ''} ${s === t ? 'today' : ''}"><i>${on ? SPIKE(20, '#1d1b3f') : ''}</i>${VN_DOW[d.getDay()]}</div>`; }).join('')}</div>
    <p class="muted" style="margin:12px 0 0">${S.log[t] ? 'Hôm nay đã có xung. Mai gặp lại.' : n ? `Học một buổi hôm nay để chuỗi lên ${n + 1}.` : 'Một buổi hôm nay là bắt đầu chuỗi mới.'}</p>`;
  const c = counts(), got = BADGES.filter(b => b.ok(c)).length;
  $('#badges').innerHTML = `<div class="row" style="justify-content:space-between"><h3 style="margin:0">Huy hiệu</h3><span class="muted">${got}/${BADGES.length}</span></div>
    <div class="badges">${BADGES.map(b => { const g = b.ok(c); return `<div class="badge ${g ? 'got' : ''}" title="${esc(b.d)}">${badgeSvg(b, g)}<span>${esc(b.n)}</span>${g ? '' : `<span class="muted" style="font-size:10.5px;font-weight:400">${esc(b.d)}</span>`}</div>`; }).join('')}</div>`;
  save();
}


// ================= Hero: mascot + live experiment =================
const nextLevel = () => Levels.list.find(l => !S.lv[l.id]);
const unlocked = id => { const i = Levels.list.findIndex(l => l.id === id); return i === 0 || !!S.lv[Levels.list[i-1].id] || !!S.lv[id]; };
function renderHero(id){
  const h = new Date().getHours(), studied = !!S.log[todayS()], n = streak();
  $('#greet').textContent = (h < 11 ? 'Chào buổi sáng' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối') + ' · ' + fmtD(todayS());
  $('#mascot').innerHTML = Levels.mascot(studied ? 'wow' : 'happy', 84);
  const lv = id ? Levels.list.find(l => l.id === id) : nextLevel();
  $('#say').textContent = !Object.keys(S.lv).length && !Object.keys(S.done).length ? 'Chào! Mình là Xung, một neuron. Mỗi lần bạn học, mình phát một xung.'
    : studied ? 'Hôm nay mình sáng rực rồi. Chơi thêm một thí nghiệm nữa không?'
    : n ? `Chuỗi ${n} ngày đang chờ. Một thí nghiệm nhỏ là giữ được.` : 'Mình hơi buồn ngủ. Đánh thức mình bằng một thí nghiệm nhé?';
  if (lv){
    $('#heroT').textContent = lv.t;
    $('#heroSub').textContent = `Thí nghiệm ${Levels.list.indexOf(lv)+1}/${Levels.list.length} · ${lv.ch} · liên quan MIT ${lv.c}. Làm ngay ở khung bên cạnh, không cần đọc trước.`;
    Levels.play($('#stage'), lv.id, {onDone: r => levelDone(lv, r)});
  } else {
    $('#heroT').textContent = 'Bạn đã xong cả 7 thí nghiệm.';
    $('#heroSub').textContent = 'Giờ là lúc vào bài MIT thật. Bắt đầu 5 phút, phần khó nhất là mở đầu.';
    const e = SEQ[curIndex()];
    $('#stage').innerHTML = `<div class="player"><p class="pch">Bài MIT hôm nay</p><p class="ptxt">${esc(item(e).t)}</p><div class="pact" style="justify-content:flex-start"><button class="primary" id="stageGo">Bắt đầu 5 phút</button></div></div>`;
    $('#stageGo').onclick = () => openFocus(e);
  }
}
function levelDone(lv, r){
  const t = todayS(), xp0 = xpTotal(), L0 = lvOf(xp0), first = !S.lv[lv.id];
  const prev = S.lv[lv.id]; S.lv[lv.id] = {d: t, st: Math.max(r.stars, prev?.st || 0)};
  if (!S.log[t]) S.log[t] = 0.5;
  const xp1 = xpTotal(), L1 = lvOf(xp1), nb = newBadges(); save();
  renderStats(); renderHud();
  const nx = nextLevel();
  celebrate(xp1 - xp0, L1 > L0 ? L1 : 0, nb, {label: 'Thí nghiệm hoàn thành', head: '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars) + (r.stars === 3 ? ' Không sai câu nào' : ''),
    sub: first ? 'Thí nghiệm này giờ đã mở khóa bài MIT liên quan trong lộ trình.' : 'Làm lại giúp nhớ lâu hơn.',
    btn: 'Vào bài MIT hôm nay', go: () => { renderHero(); $('#today').scrollIntoView({behavior:'smooth', block:'start'}); },
    alt: nx ? 'Thí nghiệm tiếp theo' : '', altGo: () => { renderHero(); scrollTo({top:0, behavior:'smooth'}); }});
}
function renderPath(){
  const L = Levels.list, nx = nextLevel();
  $('#pathStat').textContent = `${Object.keys(S.lv).length}/${L.length} xong`;
  $('#path').innerHTML = L.map((l, k) => { const d = S.lv[l.id], op = !d && unlocked(l.id), cls = d ? 'done' : op ? 'open' : 'lock';
    return `<li class="${cls}"><button type="button" data-lv="${l.id}" ${cls === 'lock' ? 'aria-disabled="true"' : ''} aria-label="${esc(l.t)}${d ? ', đã xong' : op ? ', đang mở' : ', chưa mở khóa'}">${d ? '✓' : cls === 'lock' ? '<svg width="20" height="22" viewBox="0 0 20 22" aria-hidden="true"><rect x="2" y="9" width="16" height="12" rx="3" fill="currentColor"/><path d="M5 9V6a5 5 0 0110 0v3" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>' : k+1}</button>
      <span class="stars">${d ? '★'.repeat(d.st) : ''}</span><span class="nm">${esc(l.t)}</span><span class="chn">${esc(l.ch.split(' · ')[0])}</span></li>`; }).join('');
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-lv]'); if (!b) return;
  if (!unlocked(b.dataset.lv)) { toast('Xong thí nghiệm trước để mở khóa'); return; }
  renderHero(b.dataset.lv); scrollTo({top:0, behavior:'smooth'});
});

// ================= Lecture video =================
const CAN_EMBED = /github\.io$|^localhost$|^127\./.test(location.hostname);
function vidStep(it, steps, step){
  const v = it.v; if (!v) return '';
  const want = steps.findIndex(x => /video|bài giảng|xem/i.test(x));
  if (step !== (want < 0 ? 0 : want)) return '';
  const ok = /^[\w-]{11}$/.test(v.y || '');
  const st = ok && v.s ? v.s : 0;
  const watch = ok ? `https://www.youtube.com/watch?v=${v.y}${st ? '&t=' + st + 's' : ''}` : v.u;
  const half = /\(phần 2\)/.test(it.t) ? (st ? 'Video đã đặt sẵn ở nửa sau.' : 'Tua đến giữa video để xem nửa sau.') : /\(phần 1\)/.test(it.t) ? 'Hôm nay xem nửa đầu, dừng ở giữa video.' : '';
  return `<div class="vid">${ok && CAN_EMBED ? `<div class="vbox"><iframe src="https://www.youtube-nocookie.com/embed/${v.y}?rel=0${st ? '&start=' + st : ''}" title="${esc(v.n)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>` : ''}
    <p class="vn">${esc(v.n)}</p>${half ? `<p class="vh">${esc(half)}</p>` : ''}
    <div class="row"><a class="btn primary" href="${esc(watch)}" target="_blank" rel="noopener">▶ ${ok ? (CAN_EMBED ? 'Mở trên YouTube' : 'Xem video trên YouTube') : 'Xem video trên MIT OCW'}</a>${ok && v.u ? `<a class="btn" href="${esc(v.u)}" target="_blank" rel="noopener">Trang bài + phụ đề (MIT OCW)</a>` : ''}</div>
    ${ok && !CAN_EMBED ? '<p class="vh">Video mở ở tab mới. Xem xong quay lại bấm "Xong bước này".</p>' : ''}</div>`;
}

// ================= Focus mode =================
let fT = null;
function openFocus(e){
  const it = item(e), dlg = $('#focus'), steps = it.s.length ? it.s : ['Học theo tài liệu'];
  let step = 0, secs = 300, total = 300, running = true, extended = false;
  const draw = () => {
    const mm = Math.floor(secs/60), ss = String(secs%60).padStart(2,'0'), R = 64, C = 2*Math.PI*R;
    $('#fwrap').innerHTML = `<div class="top"><span style="color:#b9b6e6">${esc(it.c ? 'MIT ' + it.c : 'Ôn tập')} · ~${it.m} phút</span><button id="fx">Thoát</button></div>
      <h2>${esc(it.t)}</h2>${it.g ? `<p style="color:#d8d6f5;margin:-4px 0 12px">${esc(it.g)}</p>` : ''}
      <div class="timer"><svg viewBox="0 0 150 150" role="img" aria-label="Còn ${mm} phút ${ss} giây"><circle cx="75" cy="75" r="${R}" fill="none" stroke="#3b3970" stroke-width="10"/><circle cx="75" cy="75" r="${R}" fill="none" stroke="#f5a524" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-secs/total)}" transform="rotate(-90 75 75)"/><text class="t" x="75" y="80" text-anchor="middle">${mm}:${ss}</text><text class="tl" x="75" y="104" text-anchor="middle">${secs ? (running ? 'đang chạy' : 'tạm dừng') : 'hết giờ'}</text></svg>
        <div style="display:grid;gap:10px;flex:1">
          ${secs === 0 && !extended ? `<p style="margin:0">Xong 5 phút đầu. Phần khó nhất đã qua.</p><div class="row"><button class="primary" id="fmore">Học tiếp ${Math.max(5, it.m - 5)} phút</button><button id="fstop">Dừng ở đây hôm nay</button></div>` : `<div class="row"><button id="fp">${running ? 'Tạm dừng' : 'Tiếp tục'}</button><button id="f5">+5 phút</button></div>`}
          ${it.u ? `<a class="btn" href="${esc(it.u)}" target="_blank" rel="noopener">Mở tài liệu MIT OCW</a>` : ''}
        </div></div>
      <div class="step"><div class="dots" aria-hidden="true">${steps.map((_, k) => `<i class="${k <= step ? 'on' : ''}"></i>`).join('')}</div>
        <p class="k" style="margin-top:12px">Bước ${step+1}/${steps.length}</p><p>${esc(steps[step])}</p>${vidStep(it, steps, step)}
        <div class="row">${step < steps.length - 1 ? '<button class="primary" id="fnext">Xong bước này</button>' : '<button class="primary" id="fdone">Hoàn thành buổi học</button>'}${step > 0 ? '<button id="fback">Bước trước</button>' : ''}</div></div>
      <div><label for="fnote">Ghi nhanh điều vừa học</label><textarea id="fnote" placeholder="Một ý chính là đủ">${esc(S.notes[e.key]||'')}</textarea></div>`;
    $('#fx').onclick = close;
    $('#fnote').oninput = ev => { S.notes[e.key] = ev.target.value; save(); };
    const q = id => document.getElementById(id);
    if (q('fp')) q('fp').onclick = () => { running = !running; draw(); };
    if (q('f5')) q('f5').onclick = () => { secs += 300; total += 300; draw(); };
    if (q('fmore')) q('fmore').onclick = () => { extended = true; secs = total = Math.max(5, it.m - 5) * 60; running = true; draw(); };
    if (q('fstop')) q('fstop').onclick = () => { close(); toast('5 phút hôm nay vẫn được tính. Mai học tiếp nhé.'); if (!S.log[todayS()]) { S.log[todayS()] = 0.5; save(); renderStats(); } };
    if (q('fnext')) q('fnext').onclick = () => { step++; draw(); };
    if (q('fback')) q('fback').onclick = () => { step--; draw(); };
    if (q('fdone')) q('fdone').onclick = () => { close(); finish(e); };
  };
  const close = () => { clearInterval(fT); dlg.close(); };
  clearInterval(fT);
  fT = setInterval(() => { if (!running || secs <= 0) return; secs--; if (secs % 1 === 0) { const t = dlg.querySelector('.t'); if (t && secs % 5 && secs > 0) { const R = 64, C = 2*Math.PI*R; t.textContent = Math.floor(secs/60) + ':' + String(secs%60).padStart(2,'0'); dlg.querySelectorAll('circle')[1].setAttribute('stroke-dashoffset', C*(1-secs/total)); } else draw(); } }, 1000);
  dlg.onclose = () => clearInterval(fT);
  draw(); dlg.showModal();
}

// ================= Finish + celebration =================
function finish(e){
  const t = todayS(), xp0 = xpTotal(), L0 = lvOf(xp0);
  S.done[e.key] = t; S.log[t] = Math.floor(S.log[t] || 0) + 1;
  if (!e.review && item(e).k !== 'project') S.rev[e.key] = {due: ymd(addDays(new Date(),1)), iv:1};
  const it = item(e);
  if (it.pf){ const sib = Object.entries(D.items).filter(([k, x]) => x.pf === it.pf && x.pfs === it.pfs); if (sib.every(([k]) => S.done[k])){ S.pf[it.pf] = S.pf[it.pf] || {}; S.pf[it.pf][it.pfs] = 1; } }
  const xp1 = xpTotal(), L1 = lvOf(xp1), nb = newBadges();
  save(); renderAll(); celebrate(xp1 - xp0, L1 > L0 ? L1 : 0, nb);
}
function celebrate(gain, lvUp, nb, opt = {}){
  const box = $('#celeBox'), rays = Array.from({length:12}, (_, k) => { const a = (k/12)*Math.PI - Math.PI, r1 = 40, r2 = 120; return `<line x1="${180+Math.cos(a)*r1}" y1="${150+Math.sin(a)*r1}" x2="${180+Math.cos(a)*r2}" y2="${150+Math.sin(a)*r2}" style="animation-delay:${k*25}ms"/>`; }).join('');
  const left = todayPlan().filter(x => !S.done[x.key]).length;
  box.innerHTML = `<svg class="burst" viewBox="0 0 360 220" aria-hidden="true">${rays}</svg>
    <div style="display:flex;justify-content:center">${Levels.mascot('wow', 64)}</div><p class="muted" style="margin:0">${esc(opt.label || 'Buổi học đã xong')}</p>
    <div class="xp">+${gain} XP</div>
    <h2 id="celeT" style="margin:.4em 0 .2em">${lvUp ? `Lên cấp ${lvUp}: ${esc(titleOf(lvUp))}` : opt.head || `Chuỗi ${streak()} ngày`}</h2>
    ${nb.length ? `<p class="muted" style="margin:8px 0 0">Huy hiệu mới</p><div class="newb">${nb.map(b => `<div class="badge got" style="width:84px">${badgeSvg(b, true)}<span>${esc(b.n)}</span></div>`).join('')}</div>` : ''}
    <p class="muted">${opt.sub || (left ? `Còn ${left} buổi trong kế hoạch hôm nay.` : 'Kế hoạch hôm nay đã xong.')}</p>
    <div class="row" style="justify-content:center"><button class="primary" id="celeOk">${esc(opt.btn || (left ? 'Sang buổi tiếp theo' : 'Tuyệt'))}</button>${opt.alt ? `<button id="celeAlt">${esc(opt.alt)}</button>` : ''}</div>`;
  $('#cele').classList.add('on'); $('#celeOk').focus();
  const shut = () => $('#cele').classList.remove('on');
  $('#celeOk').onclick = () => { shut(); if (opt.go) opt.go(); else { location.hash = '#hom-nay'; $('#today').scrollIntoView({behavior:'smooth', block:'start'}); } };
  const al = $('#celeAlt'); if (al) al.onclick = () => { shut(); opt.altGo && opt.altGo(); };
}

document.addEventListener('click', ev => {
  const a = ev.target.closest('[data-file],[data-lab],[data-maic]'); if (!a) return;
  if (a.dataset.file) pendingFile = a.dataset.file;
  if (a.dataset.lab) pendingLab = a.dataset.lab;
  if (a.dataset.maic) openMaic(a.dataset.maic);
});

function streak(){
  let n = 0, d = new Date(); if (!S.log[ymd(d)]) d = addDays(d,-1);
  const days = S.days.length ? S.days : [0,1,2,3,4,5,6];
  for (let k=0;k<800;k++){ const s=ymd(d); if (S.log[s]) n++; else if (days.includes(d.getDay())) break; d=addDays(d,-1); }
  return n;
}

// ================= Plan =================
function renderPlan(){
  const ci = curIndex();
  $('#dir').value = S.dir;
  $('#pace').value = S.pace;
  $('#plan').innerHTML = GROUPS().map(ph => {
    const es = SEQ.filter(e => e.ph === ph.id), dn = es.filter(e => S.done[e.key]).length;
    if (!es.length) return '';
    const open = es.some(e => POS[e.key] === ci);
    const mins = es.reduce((a, e) => a + item(e).m, 0), weeks = Math.max(1, (parseD(es[es.length-1].date) - parseD(es[0].date)) / 6048e5);
    return `<details class="phase" data-ph="${ph.id}" ${open?'open':''}><summary><h3>${esc(ph.name)}</h3><span class="muted">${dn}/${es.length} buổi · ${fmtD(es[0].date)} → ${fmtD(es[es.length-1].date)} · ~${Math.round(mins/60/weeks)} giờ/tuần</span><div class="bar" style="grid-column:1/-1"><i style="width:${(100*dn/es.length).toFixed(1)}%"></i></div></summary><div class="ph-body"></div></details>`;
  }).join('');
  document.querySelectorAll('details.phase').forEach(d => {
    const fill = () => { if (!d.open || d.dataset.filled) return; d.dataset.filled = 1; d.querySelector('.ph-body').innerHTML = planTable(d.dataset.ph, ci); };
    d.addEventListener('toggle', fill); fill();
  });
}
function planTable(ph, ci){
  const rows = SEQ.filter(e => e.ph === ph).map(e => {
    const it = item(e), i = POS[e.key], dn = !!S.done[e.key];
    return `<tr class="${dn?'done':''} ${i===ci?'cur':''}"><td><input type="checkbox" data-done="${esc(e.key)}" ${dn?'checked':''} aria-label="Đánh dấu hoàn thành" style="width:20px;height:20px;min-height:0;accent-color:var(--red)"></td><td class="d">${esc(fmtD(e.date))}</td><td>${esc(it.c||'Ôn tập')}${it.lv ? `<br>${lvTag(it.lv)}` : ''}</td><td>${it.u?`<a href="${esc(it.u)}" target="_blank" rel="noopener">${esc(it.t)}</a>`:esc(it.t)}${S.maic[e.key]?` · <a href="${esc(S.maic[e.key])}" target="_blank" rel="noopener">lớp OpenMAIC</a>`:''}</td><td>${e.review?'':`<button data-maic="${esc(e.key)}" style="min-height:36px;padding:4px 10px;font-size:13px">OpenMAIC</button>`}</td></tr>`;
  }).join('');
  return `<table class="stack"><thead><tr><th>Xong</th><th>Ngày</th><th>Khóa</th><th>Nội dung</th><th>Lớp học</th></tr></thead><tbody>${rows}</tbody></table>`;
}
$('#plan').addEventListener('change', ev => {
  const k = ev.target.dataset.done; if (!k) return;
  const e = SEQ[POS[k]];
  if (ev.target.checked){ S.done[k] = todayS(); if (!e.review && !S.rev[k]) S.rev[k] = {due: ymd(addDays(new Date(),1)), iv:1}; }
  else { delete S.done[k]; delete S.rev[k]; }
  save(); renderToday(); renderStats(); renderReview();
});
$('#dir').onchange = ev => { S.dir = ev.target.value; save(); buildSeq(); renderAll(); };
$('#pace').onchange = ev => { S.pace = ev.target.value; save(); buildSeq(); renderAll(); renderCerts(); };

// ================= Review (spaced) =================
const dueCards = () => Object.entries(S.rev).filter(([k,v]) => v.due <= todayS() && D.items[k]).map(([k]) => k).sort((a,b) => POS[a]-POS[b]);
function renderReview(){
  const cards = dueCards();
  if (!cards.length){ $('#review').innerHTML = `<div class="card"><p>Không có thẻ nào đến hạn. Hoàn thành bài học mới để tạo thẻ ôn; mỗi bài sẽ quay lại sau 1, 3, 7, 21 và 60 ngày.</p><a class="btn" href="#bai-tap">Làm trắc nghiệm thay thế</a></div>`; return; }
  const k = cards[0], it = D.items[k];
  $('#review').innerHTML = `<div class="card cardrev"><p class="muted">Còn ${cards.length} thẻ · MIT ${esc(it.c)}</p><h3 style="font-size:24px">${esc(it.t)}</h3>
    <p>Không nhìn ghi chú: nói to hoặc viết ra 3 ý chính của bài này và một ví dụ áp dụng.</p>
    <button id="reveal">Xem ghi chú của tôi</button><div id="rv" hidden><pre class="out">${esc(S.notes[k] || '(Bạn chưa ghi chú cho bài này – hãy mở lại tài liệu để kiểm tra.)')}</pre>
    ${it.u?`<p><a href="${esc(it.u)}" target="_blank" rel="noopener">Mở lại tài liệu OCW</a></p>`:''}
    <div class="row"><button class="primary" data-g="3">Nhớ rõ</button><button data-g="2">Nhớ mơ hồ</button><button data-g="1">Quên</button></div></div></div>`;
  $('#reveal').onclick = () => { $('#rv').hidden = false; $('#reveal').hidden = true; };
  $('#review').querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
    const g = +b.dataset.g, r = S.rev[k], steps = [1,3,7,21,60,150];
    let iv = g === 1 ? 1 : g === 2 ? Math.max(1, Math.round(r.iv*1.3)) : (steps.find(s => s > r.iv) || r.iv*2);
    S.rev[k] = {due: ymd(addDays(new Date(), iv)), iv}; S.revN = (S.revN||0) + 1; S.revLog = S.revLog||{}; S.revLog[todayS()] = (S.revLog[todayS()]||0) + 1; newBadges(); save(); renderReview(); renderStats(); toast('+10 XP');
  });
}

// ================= Quiz bank =================
let qList = [], qi = 0, wrongMode = false;
function shuffle(a){ for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function setupQuiz(){
  $('#topic').innerHTML = `<option value="">Tất cả chủ đề</option>` + BANK.topics.map(t => `<option>${esc(t)}</option>`).join('');
  $('#topic').onchange = () => { wrongMode = false; newQuiz(); };
  $('#qlv').onchange = () => { wrongMode = false; newQuiz(); };
  $('#wrongOnly').onclick = () => { wrongMode = true; newQuiz(); };
  newQuiz(); renderPsets();
}
function newQuiz(){
  const tp = $('#topic').value;
  const lv = $('#qlv').value;
  qList = shuffle(BANK.qs.filter(q => (!tp || q.tp === tp) && (!lv || lv === 'up' || q.lv === +lv) && (!wrongMode || S.wrong.includes(q.id))));
  if (!lv || lv === 'up') qList.sort((a, b) => a.lv - b.lv);
  qi = 0; showQ();
}
function showQ(){
  if (!qList.length){ $('#quiz').innerHTML = `<p>${wrongMode ? 'Không còn câu sai nào. Giỏi lắm!' : 'Chưa có câu hỏi cho chủ đề này.'}</p>`; renderQStats(); return; }
  if (qi >= qList.length){ $('#quiz').innerHTML = `<p>Bạn đã làm hết ${qList.length} câu.</p><button class="primary" id="again">Làm lại (xáo trộn)</button>`; $('#again').onclick = newQuiz; renderQStats(); return; }
  const q = qList[qi]; const order = shuffle(q.o.map((t,i) => i));
  $('#quiz').innerHTML = `<p class="muted">Câu ${qi+1}/${qList.length} · ${esc(q.tp)} · nguồn: ${esc(q.src)} ${lvTag(q.lv, LVQ)}</p><h3 style="font-size:21px;white-space:pre-wrap">${esc(q.q)}</h3>
    ${q.h ? `<button id="hint" class="hintb">💡 Xem gợi ý</button><p id="hintT" class="hintt" hidden>${esc(q.h)}</p>` : ''}
    <div class="opts">${order.map(i => `<button data-i="${i}">${esc(q.o[i])}</button>`).join('')}</div><div id="why"></div>`;
  const hb = $('#hint'); if (hb) hb.onclick = () => { $('#hintT').hidden = false; hb.hidden = true; };
  $('#quiz').querySelectorAll('.opts button').forEach(b => b.onclick = () => {
    const ok = +b.dataset.i === q.a;
    $('#quiz').querySelectorAll('.opts button').forEach(x => { x.disabled = true; if (+x.dataset.i === q.a) x.classList.add('right'); });
    if (!ok) b.classList.add('wrong');
    const st = S.quiz[q.id] || [0,0]; st[ok?0:1]++; S.quiz[q.id] = st; S.qLog = S.qLog||{}; S.qLog[todayS()] = (S.qLog[todayS()]||0) + 1; newBadges(); renderStats();
    S.wrong = S.wrong.filter(x => x !== q.id); if (!ok) S.wrong.push(q.id);
    save();
    $('#why').innerHTML = `<p><b>${ok ? 'Đúng.' : 'Chưa đúng.'}</b> ${esc(q.w)}</p><button class="primary" id="next">Câu tiếp</button>`;
    $('#next').onclick = () => { qi++; showQ(); }; $('#next').focus();
    renderQStats();
  });
}
function renderQStats(){
  $('#qstats').innerHTML = `<table class="stack"><thead><tr><th>Chủ đề</th><th>Dễ / Vừa / Khó</th><th>Đã làm</th><th>Đúng</th><th>Câu sai cần làm lại</th></tr></thead><tbody>` + BANK.topics.map(t => {
    const qs = BANK.qs.filter(q => q.tp === t); let r=0, w=0, n=0;
    qs.forEach(q => { const s = S.quiz[q.id]; if (s){ n++; r+=s[0]; w+=s[1]; } });
    const wr = qs.filter(q => S.wrong.includes(q.id)).length;
    const by = [1,2,3].map(l => qs.filter(q => q.lv === l).length).join(' / ');
    return `<tr><td>${esc(t)}</td><td>${by}</td><td>${n}/${qs.length}</td><td>${r+w ? Math.round(100*r/(r+w))+'%' : '–'}</td><td>${wr}</td></tr>`;
  }).join('') + `</tbody></table>`;
}
function renderPsets(){
  const rows = [
    ['9.40','7 problem set có code (MATLAB gốc → bản Python trong mục Code)','pages/assignments/'],
    ['6.0001','5 problem set Python','pages/assignments/'],
    ['6.0002','5 problem set mô phỏng & dữ liệu','pages/assignments/'],
    ['18.06SC','Bài tập từng session kèm lời giải','' ],
    ['18.05','Problem set có lời giải','' ],
    ['6.006','Problem set có lời giải','pages/assignments/'],
    ['9.07','Bài tập thống kê dữ liệu não, có lời giải','pages/assignments/'],
    ['6.034','Lab Python tự chấm + đề thi','pages/assignments/'],
    ['9.35','Problem set & illusion lab','pages/problem-sets/'],
    ['9.66J','Đề tài dự án mô hình nhận thức','pages/projects/'],
    ['9.641J','Problem set mạng nơ-ron','pages/assignments/'],
    ['RES.9-003','6 tutorial thực hành','pages/tutorials/'],
  ];
  $('#psets').innerHTML = `<table class="stack"><thead><tr><th>Khóa</th><th>Nội dung</th><th>Link</th></tr></thead><tbody>${rows.map(([c,t,p]) => `<tr><td>${esc(c)}</td><td>${esc(D.courses[c].n)} – ${esc(t)}</td><td><a href="${esc(D.courses[c].u+p)}" target="_blank" rel="noopener">Mở trên OCW</a></td></tr>`).join('')}</tbody></table>`;
}

// ================= Code (Pyodide) =================
let curFile = null, pendingFile = null, pyodide = null, pyLoading = null; let src = {};
function setupCode(){
  let last = -1;
  $('#flist').innerHTML = CODE.map((c, k) => { const h = c.lv !== last ? `<p class="flv">${lvTag(c.lv)}</p>` : ''; last = c.lv; return h + `<button data-f="${esc(c.f)}"><span class="fno">${k+1}</span>${esc(c.t)}</button>`; }).join('');
  $('#flist').onclick = ev => { const b = ev.target.closest('button'); if (b) openFile(b.dataset.f); };
  $('#run').onclick = runCode;
  $('#copy').onclick = () => copyText($('#editor').value);
  $('#reset').onclick = () => { $('#editor').value = src[curFile] || ''; };
  $('#dl').onclick = async () => {
    const dl = await use('downloads');
    if (!dl) { if (!window.claude) { blobSave(curFile, $('#editor').value); return; } copyText($('#editor').value); toast('Trang này không tải file được – đã sao chép code'); return; }
    try { await dl.save({filename: curFile, data: $('#editor').value}); } catch(e) { toast('Không tải được file'); }
  };
  $('#editor').addEventListener('keydown', ev => { if (ev.key === 'Tab'){ ev.preventDefault(); const t = ev.target, s = t.selectionStart; t.setRangeText('    ', s, t.selectionEnd, 'end'); } });
  openFile(CODE[0].f);
}
async function openFile(f){
  curFile = f; const meta = CODE.find(c => c.f === f);
  $('#flist').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
  $('#fname').textContent = f; $('#fdesc').textContent = meta ? meta.d : '';
  renderEx(meta);
  if (!Object.keys(src).length) { $('#editor').value = 'Đang tải…'; try { src = await (await fetch('code.json')).json(); } catch(e) { src = {}; } }
  if (!src[f]) src[f] = '# Không tải được file';
  if (curFile === f) $('#editor').value = src[f];
  $('#out').textContent = 'Bấm Chạy để thực thi (lần đầu cần tải Python khoảng 15–30 MB).'; $('#figs').innerHTML = '';
}
function renderEx(meta){
  const ex = (meta && meta.ex) || [];
  const pm = PR.find(x => x.f === (meta && meta.f));
  $('#fex').innerHTML = (pm ? `<p class="hintt" style="margin:10px 0">Muốn được máy chấm ngay? <a href="#thuc-hanh" data-mod="${pm.id}">Làm ${pm.steps.length} bài tự chấm của chủ đề này →</a></p>` : '') + (ex.length ? `<h3 style="margin:18px 0 4px">Bài tập bậc thang cho file này</h3><p class="muted" style="margin:0 0 10px">Đoán kết quả trước, rồi mới sửa code và bấm Chạy. Bí thì mở gợi ý, vẫn bí thì xem lời giải.</p>` + ex.map((x, k) => `<div class="exq"><p><b>Bài ${k+1}</b> ${lvTag(x.lv, LVQ)}</p><p>${esc(x.t)}</p>
    <details><summary>💡 Gợi ý</summary><p>${esc(x.h)}</p></details>
    <details><summary>Lời giải</summary><pre class="out">${esc(x.sol)}</pre><button data-sol="${k}">Sao chép lời giải</button></details></div>`).join('') : '');
  $('#fex').querySelectorAll('[data-sol]').forEach(b => b.onclick = () => copyText(ex[+b.dataset.sol].sol));
}
function loadPy(){
  if (pyLoading) return pyLoading;
  pyLoading = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
    s.onload = async () => { try { const p = await loadPyodide(); await p.loadPackage(['numpy','matplotlib']);
      await p.runPythonAsync(`import matplotlib\nmatplotlib.use('Agg')\nimport matplotlib.pyplot as plt, io, base64\n_figs=[]\ndef _show(*a, **k):\n    for n in plt.get_fignums():\n        b=io.BytesIO(); plt.figure(n).savefig(b, format='png', dpi=90, bbox_inches='tight'); _figs.append(base64.b64encode(b.getvalue()).decode())\n    plt.close('all')\nplt.show=_show`);
      res(p); } catch(e) { rej(e); } };
    s.onerror = () => rej(new Error('Không tải được Pyodide'));
    document.head.appendChild(s);
  });
  return pyLoading;
}
async function runCode(){
  const btn = $('#run'); btn.disabled = true; $('#figs').innerHTML = '';
  $('#out').textContent = pyodide ? 'Đang chạy…' : 'Đang tải Python + NumPy + Matplotlib…';
  try {
    pyodide = await loadPy(); $('#out').textContent = 'Đang chạy…';
    let out = ''; pyodide.setStdout({batched: s => out += s + '\n'}); pyodide.setStderr({batched: s => out += s + '\n'});
    await pyodide.runPythonAsync('_figs.clear()');
    await pyodide.runPythonAsync($('#editor').value);
    await pyodide.runPythonAsync('_show()');
    const figs = pyodide.globals.get('_figs').toJs();
    $('#out').textContent = out || '(Không có dòng in ra)';
    $('#figs').innerHTML = figs.map(b => `<img alt="Hình kết quả" src="data:image/png;base64,${b}">`).join('');
  } catch(e) { $('#out').textContent = 'Lỗi:\n' + String(e.message || e); }
  btn.disabled = false;
}

// ================= Labs =================
const LABS = [
  {id:'illusion', lv:1, t:'Ảo giác Müller-Lyer', d:'Mắt bạn bị lừa bao nhiêu? Tự đo trên chính mình', m:[
    [1,'Làm đủ 10 lượt: kéo đoạn dưới cho tới khi bạn THẤY nó dài bằng đoạn trên.','Đừng đo bằng thước hay ngón tay, cứ tin vào mắt.','Đa số người chỉnh đoạn dưới ngắn hơn đoạn trên khoảng 10 đến 25%. Con số PSE dưới 100% chính là độ lớn ảo giác của bạn.'],
    [2,'Nhìn độ lệch chuẩn. Nó cho biết điều gì về độ chắc chắn của bạn?','Độ lệch chuẩn nhỏ nghĩa là các lượt gần nhau.','Độ lệch chuẩn nhỏ là bạn nhìn rất ổn định. Trong tâm vật lý học, nó liên quan tới ngưỡng phân biệt (JND).'],
    [3,'Bấm Sao chép dữ liệu, sang mục Code, dán vào cuối một file bất kỳ cùng dòng print(np.mean(settings_percent), np.std(settings_percent, ddof=1)) rồi Chạy. Kết quả có khớp với lab không?','Nút Sao chép dữ liệu cho ra một dòng Python settings_percent = [...]. Các file đều đã import numpy as np.','Hai số trùng với PSE trung bình và độ lệch chuẩn lab báo. Bạn vừa tự phân tích dữ liệu thí nghiệm của mình. File psychometric_fit.py làm việc tương tự với cách đo khác (chọn dài hơn hay ngắn hơn), cũng để tìm PSE.']]},
  {id:'bayes', lv:1, t:'Number game Bayes', d:'Đoán "luật bí mật" từ vài con số, như não bạn vẫn làm', m:[
    [1,'Gõ một ví dụ duy nhất: 16. Mô hình đoán những khái niệm nào?','Một ví dụ thì còn rất nhiều khả năng.','Nhiều giả thuyết cùng có xác suất: lũy thừa của 2, số chính phương, bội của 8, bội của 4, khoảng 11 đến 30... Không giả thuyết nào vượt 40%, biểu đồ trải rộng.'],
    [1,'Giờ gõ 16, 8, 2, 64. Biểu đồ thay đổi ra sao?','Giả thuyết nhỏ mà vẫn chứa hết các số sẽ thắng.','"Lũy thừa của 2" gần như chắc chắn. Vì 4 số cùng rơi vào một tập nhỏ thì rất khó là trùng hợp. Đây là nguyên lý kích thước (size principle).'],
    [2,'Gõ 16, 23, 19, 20. Vì sao mô hình chuyển sang các "khoảng"?','Các số này không có tính chất toán học chung.','Không quy luật số học nào chứa cả 4 số, nên "khoảng 11 đến 30" thắng gần như tuyệt đối. Người thật cũng đoán theo kiểu khoảng giá trị như vậy.'],
    [3,'Tìm bộ 3 số làm mô hình phân vân gần 50/50 giữa hai giả thuyết.','Thử các số vừa là số nguyên tố vừa nằm trong một khoảng hẹp.','Ví dụ 3, 7, 13: "số nguyên tố" và "khoảng 1 đến 20" gần ngang nhau. Bạn vừa tạo ra một tình huống mơ hồ thật sự.']]},
  {id:'neuron', lv:2, t:'Neuron: LIF & Hodgkin–Huxley', d:'Kéo dòng kích thích, xem neuron phát xung', m:[
    [1,'Chọn LIF. Kéo dòng từ 0 lên dần. Ở mức nào neuron bắt đầu phát xung?','Để ý đường ngưỡng nằm ngang.','Khoảng 1,6 nA. Dưới mức đó điện thế dừng lại bên dưới ngưỡng vì rò rỉ cân bằng dòng vào.'],
    [2,'Tăng dòng gấp đôi. Số xung có tăng gấp đôi không?','So số Hz ở dòng chữ bên dưới biểu đồ.','Tăng nhưng không đúng gấp đôi. Quan hệ tần số theo dòng (đường cong f-I) là cong, không thẳng.'],
    [3,'Chọn Hodgkin–Huxley, dòng 10. Giảm độ dẫn Na⁺ dần. Khi nào điện thế hoạt động biến mất?','Na⁺ là thứ tạo ra cú vọt lên của xung.','Dưới khoảng 60 mS/cm² neuron không phát xung nữa. Đây là cách thuốc tê lidocaine chặn kênh Na⁺ để cắt cảm giác đau.']]},
  {id:'perceptron', lv:2, t:'Perceptron', d:'Dạy máy chia hai nhóm điểm, từng bước một', m:[
    [1,'Bấm Dữ liệu mẫu rồi bấm Một bước vài lần. Đường thẳng thay đổi thế nào sau mỗi lần sai?','Mỗi lần gặp điểm sai, w được cộng thêm y·x.','Đường thẳng xoay dần về phía tách đúng hai nhóm. Đó là toàn bộ "việc học" của perceptron.'],
    [2,'Bấm Huấn luyện đến khi hội tụ. Cần bao nhiêu lần cập nhật?','Xem dòng chữ bên dưới khung.','Thường chỉ vài đến vài chục lần vì hai nhóm tách xa nhau.'],
    [3,'Xóa hết, tự chấm 4 điểm kiểu bàn cờ: xanh ở góc trên trái và dưới phải, đỏ ở hai góc còn lại. Huấn luyện thử.','Một đường thẳng có chia được bàn cờ không?','Không bao giờ hội tụ. Đây là bài toán XOR, lý do người ta cần mạng nhiều lớp (6.036, 9.641J).']]},
];
let curLab = 'illusion', pendingLab = null, labCleanup = null;
function setupLabs(){
  $('#labpick').innerHTML = LABS.map((l, k) => `<button data-l="${l.id}">${lvTag(l.lv)}<b>${k+1}. ${esc(l.t)}</b><small>${esc(l.d)}</small></button>`).join('');
  $('#labpick').onclick = ev => { const b = ev.target.closest('button'); if (b) openLab(b.dataset.l); };
  openLab(LABS[0].id);
}
function renderMissions(id){
  const l = LABS.find(x => x.id === id); if (!l) { $('#labmis').innerHTML = ''; return; }
  $('#labmis').innerHTML = `<h3 style="margin:0 0 6px">Nhiệm vụ từ dễ đến khó</h3><p class="muted" style="margin:0 0 10px">Đoán trước, thử trên lab, rồi mới mở đáp án.</p><ol class="mis">${l.m.map(([lv, t, h, a]) => `<li><p>${lvTag(lv, LVQ)} ${esc(t)}</p><details><summary>💡 Gợi ý</summary><p>${esc(h)}</p></details><details><summary>Đáp án</summary><p>${esc(a)}</p></details></li>`).join('')}</ol>`;
}
function canvasFig(el, draw){
  const c = el.querySelector('canvas');
  const paint = () => { const r = c.getBoundingClientRect(), dpr = devicePixelRatio || 1; c.width = r.width*dpr; c.height = r.height*dpr; const g = c.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0); draw(g, r.width, r.height); };
  const ro = new ResizeObserver(paint); ro.observe(c); return {paint, stop: () => ro.disconnect(), c};
}
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#c1121f';
function plotLine(g, W, H, xs, ys, {ymin, ymax, color, xlabel, ylabel, hline}){
  const L = 46, B = 28, T = 10, R = 10;
  g.clearRect(0,0,W,H); g.font = '12px Inter, sans-serif'; g.fillStyle = css('--mute'); g.strokeStyle = css('--line'); g.lineWidth = 1;
  g.strokeRect(L, T, W-L-R, H-T-B);
  const X = x => L + (x - xs[0])/(xs[xs.length-1]-xs[0])*(W-L-R), Y = y => T + (ymax - y)/(ymax-ymin)*(H-T-B);
  [ymin, (ymin+ymax)/2, ymax].forEach(v => g.fillText(Math.round(v), 4, Y(v)+4));
  g.fillText(xlabel, W/2-20, H-8); g.save(); g.translate(12, H/2+20); g.restore();
  g.fillText(ylabel, L+6, T+14);
  if (hline !== undefined){ g.setLineDash([4,4]); g.beginPath(); g.moveTo(L, Y(hline)); g.lineTo(W-R, Y(hline)); g.stroke(); g.setLineDash([]); }
  g.strokeStyle = color; g.lineWidth = 1.6; g.beginPath();
  xs.forEach((x,i) => { const y = Math.max(ymin, Math.min(ymax, ys[i])); i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); }); g.stroke();
}
function openLab(id){
  curLab = id; if (labCleanup) { labCleanup(); labCleanup = null; }
  $('#labpick').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === id)); renderMissions(id);
  ({neuron: labNeuron, perceptron: labPerceptron, bayes: labBayes, illusion: labIllusion})[id]();
}
function labNeuron(){
  $('#labbox').innerHTML = `<h3>Neuron mô phỏng</h3><p class="muted">Chủ đề 9.40 bài 3–5. LIF: tau = 10 ms, ngưỡng −54 mV. HH: tham số gốc của Hodgkin–Huxley (1952). Xung dòng từ 10 đến 90 ms.</p>
  <div class="ctl"><label>Mô hình <select id="nm"><option value="lif">Leaky integrate-and-fire</option><option value="hh">Hodgkin–Huxley</option></select></label>
  <label>Dòng kích thích: <span id="niv"></span><input type="range" id="ni" min="0" max="40" step="0.5" value="10"></label>
  <label>Độ dẫn Na⁺ tối đa (HH): <span id="ngv"></span><input type="range" id="ng" min="20" max="160" step="5" value="120"></label></div>
  <div class="fig"><canvas></canvas></div><p id="nres" class="muted"></p>`;
  const f = canvasFig($('#labbox .fig'), (g,W,H) => {
    const m = $('#nm').value, I = +$('#ni').value, gNa = +$('#ng').value;
    $('#niv').textContent = m === 'lif' ? (I/10).toFixed(2)+' nA' : I+' µA/cm²'; $('#ngv').textContent = gNa + ' mS/cm²';
    const dt = m === 'lif' ? 0.1 : 0.01, T = 100, n = Math.round(T/dt), xs = [], ys = []; let spikes = 0;
    if (m === 'lif'){ let V = -70; for (let k=0;k<n;k++){ const t=k*dt, Ii = (t>10&&t<90)? I/10 : 0; V += dt/10*(-(V+70) + 10*Ii); let out=V; if (V >= -54){ out = 30; V = -80; spikes++; } xs.push(t); ys.push(out); } }
    else { let V=-65, nn=0.317, mm=0.053, h=0.596; const ex=Math.exp;
      for (let k=0;k<n;k++){ const t=k*dt, Ii=(t>10&&t<90)?I:0;
        const an=0.01*(V+55)/(1-ex(-(V+55)/10)), bn=0.125*ex(-(V+65)/80), am=0.1*(V+40)/(1-ex(-(V+40)/10)), bm=4*ex(-(V+65)/18), ah=0.07*ex(-(V+65)/20), bh=1/(1+ex(-(V+35)/10));
        const Vp=V; V += dt*(Ii - gNa*mm**3*h*(V-50) - 36*nn**4*(V+77) - 0.3*(V+54.4));
        nn += dt*(an*(1-nn)-bn*nn); mm += dt*(am*(1-mm)-bm*mm); h += dt*(ah*(1-h)-bh*h);
        if (Vp<0 && V>=0) spikes++; if (k%5===0){ xs.push(t); ys.push(V); } } }
    plotLine(g, W, H, xs, ys, {ymin:-90, ymax:50, color: css('--red'), xlabel:'thời gian (ms)', ylabel:'V (mV)', hline: m==='lif'?-54:undefined});
    $('#nres').textContent = `${spikes} spike trong 80 ms kích thích ≈ ${(spikes/0.08).toFixed(0)} Hz. ` + (m==='lif' ? 'Dòng ngưỡng của LIF: (−54 − (−70)) / R = 1,6 nA.' : 'Thử giảm gNa xuống dưới ~60: điện thế hoạt động biến mất.');
  });
  ['#nm','#ni','#ng'].forEach(s => $(s).oninput = f.paint);
  labCleanup = f.stop;
}
function labPerceptron(){
  $('#labbox').innerHTML = `<h3>Perceptron hai chiều</h3><p class="muted">Chủ đề 9.40 bài 14 và 6.036 tuần 2. Chọn lớp rồi bấm vào khung để thêm điểm. Bấm "Một bước" để xem quy tắc cập nhật w ← w + y·x khi phân loại sai.</p>
  <div class="row"><label>Lớp khi bấm <select id="pc"><option value="1">+1 (xanh)</option><option value="-1">−1 (đỏ)</option></select></label><button id="pstep">Một bước</button><button class="primary" id="prun">Huấn luyện đến khi hội tụ</button><button id="prand">Dữ liệu mẫu</button><button id="pclr">Xóa</button></div>
  <div class="fig" style="margin-top:12px;cursor:crosshair"><canvas></canvas></div><p class="muted" id="pres"></p>`;
  let pts = [], w = [0,0], b = 0, ptr = 0, ups = 0;
  const f = canvasFig($('#labbox .fig'), (g,W,H) => {
    g.clearRect(0,0,W,H); const X = x => (x+1)/2*W, Y = y => (1-y)/2*H;
    g.strokeStyle = css('--line'); g.beginPath(); g.moveTo(X(-1),Y(0)); g.lineTo(X(1),Y(0)); g.moveTo(X(0),Y(-1)); g.lineTo(X(0),Y(1)); g.stroke();
    if (w[0]||w[1]){ g.strokeStyle = css('--ink'); g.lineWidth = 2; g.beginPath();
      if (Math.abs(w[1]) > 1e-9){ g.moveTo(X(-1), Y((-b + w[0])/w[1])); g.lineTo(X(1), Y((-b - w[0])/w[1])); } else { g.moveTo(X(-b/w[0]),0); g.lineTo(X(-b/w[0]),H); } g.stroke(); g.lineWidth=1; }
    pts.forEach(p => { g.fillStyle = p.y>0 ? css('--blue') : css('--red'); g.beginPath(); g.arc(X(p.x[0]), Y(p.x[1]), 6, 0, 7); g.fill(); });
    const err = pts.filter(p => p.y*(w[0]*p.x[0]+w[1]*p.x[1]+b) <= 0).length;
    $('#pres').textContent = `${pts.length} điểm · ${err} điểm phân loại sai · ${ups} lần cập nhật · w = (${w[0].toFixed(2)}, ${w[1].toFixed(2)}), b = ${b.toFixed(2)}`;
  });
  f.c.onclick = ev => { const r = f.c.getBoundingClientRect(); pts.push({x:[(ev.clientX-r.left)/r.width*2-1, 1-(ev.clientY-r.top)/r.height*2], y:+$('#pc').value}); f.paint(); };
  const step = () => { if (!pts.length) return false; for (let k=0;k<pts.length;k++){ const p = pts[ptr % pts.length]; ptr++; if (p.y*(w[0]*p.x[0]+w[1]*p.x[1]+b) <= 0){ w=[w[0]+0.2*p.y*p.x[0], w[1]+0.2*p.y*p.x[1]]; b+=0.2*p.y; ups++; return true; } } return false; };
  $('#pstep').onclick = () => { if (!step()) toast('Không còn điểm sai – đã hội tụ'); f.paint(); };
  $('#prun').onclick = () => { let k=0; while (k++ < 5000 && step()); f.paint(); toast(k >= 5000 ? 'Chưa hội tụ – dữ liệu có thể không tách được tuyến tính' : 'Đã hội tụ'); };
  $('#prand').onclick = () => { pts=[]; w=[0,0]; b=0; ups=0; for (let i=0;i<30;i++){ const y = i%2 ? 1 : -1; pts.push({x:[(y>0?0.4:-0.35)+(Math.random()-.5)*0.6, (y>0?0.3:-0.3)+(Math.random()-.5)*0.6], y}); } f.paint(); };
  $('#pclr').onclick = () => { pts=[]; w=[0,0]; b=0; ups=0; f.paint(); };
  $('#prand').onclick(); labCleanup = f.stop;
}
function labBayes(){
  const N = 100, H = {};
  for (let k=2;k<=10;k++) H['bội của '+k] = x => x%k===0;
  H['số lẻ'] = x => x%2===1; H['lũy thừa của 2'] = x => [2,4,8,16,32,64].includes(x); H['số chính phương'] = x => Number.isInteger(Math.sqrt(x));
  H['tận cùng là 3'] = x => x%10===3; H['số nguyên tố'] = x => { if (x<2) return false; for (let d=2;d*d<=x;d++) if (x%d===0) return false; return true; };
  for (let a=1;a<=81;a+=10) H[`khoảng ${a}–${a+19}`] = (lo => x => x>=lo && x<=lo+19)(a);
  H['mọi số 1–100'] = () => true;
  const names = Object.keys(H), size = names.map(n => { let c=0; for (let x=1;x<=N;x++) if (H[n](x)) c++; return c; });
  const prior = names.map(n => n.startsWith('khoảng') ? 0.5 : 1);
  $('#labbox').innerHTML = `<h3>Number game (Tenenbaum, 9.66J)</h3><p class="muted">Nhập vài số từ 1 đến 100 là ví dụ của một "khái niệm" bí mật. Mô hình tính hậu nghiệm với likelihood p(x|h) = 1/|h| (size principle) rồi dự đoán số nào cũng thuộc khái niệm đó.</p>
  <div class="row"><label for="bx">Ví dụ</label><input id="bx" value="16, 8, 2, 64" style="flex:1;max-width:340px"><button class="primary" id="bgo">Suy luận</button></div>
  <div class="grid2" style="margin-top:14px"><div><h3>Khả năng thuộc khái niệm của từng số</h3><div class="fig" style="height:220px"><canvas></canvas></div></div><div><h3>Giả thuyết hàng đầu</h3><div id="btop"></div></div></div>`;
  let gen = [];
  const f = canvasFig($('#labbox .fig'), (g,W,Hh) => { g.clearRect(0,0,W,Hh); const bw = W/N;
    for (let x=1;x<=N;x++){ const v = gen[x-1]||0; g.fillStyle = css('--blue'); g.fillRect((x-1)*bw+0.5, Hh-18-(Hh-28)*v, Math.max(1,bw-1), (Hh-28)*v); }
    g.fillStyle = css('--mute'); g.font='11px Inter'; [1,25,50,75,100].forEach(x => g.fillText(x, (x-1)*bw, Hh-4)); });
  const go = () => {
    const xs = $('#bx').value.split(/[^0-9]+/).map(Number).filter(x => x>=1 && x<=N);
    let post = names.map((n,i) => xs.every(x => H[n](x)) ? prior[i]*Math.pow(1/size[i], xs.length) : 0);
    const Z = post.reduce((a,b)=>a+b,0); if (!Z){ toast('Không giả thuyết nào chứa tất cả các số này'); return; }
    post = post.map(p => p/Z);
    gen = []; for (let x=1;x<=N;x++) gen.push(names.reduce((s,n,i) => s + (H[n](x) ? post[i] : 0), 0));
    const top = names.map((n,i) => [post[i], n]).sort((a,b) => b[0]-a[0]).slice(0,6);
    $('#btop').innerHTML = top.map(([p,n]) => `<div style="margin:6px 0"><div class="row" style="justify-content:space-between"><span>${esc(n)}</span><span class="muted">${(100*p).toFixed(1)}%</span></div><div class="bar"><i style="width:${100*p}%;background:var(--blue)"></i></div></div>`).join('');
    f.paint();
  };
  $('#bgo').onclick = go; $('#bx').onkeydown = e => { if (e.key === 'Enter') go(); }; go(); labCleanup = f.stop;
}
function labIllusion(){
  $('#labbox').innerHTML = `<h3>Ảo giác Müller-Lyer – phương pháp điều chỉnh</h3><p class="muted">Chủ đề 9.35 session 3 (phương pháp tâm vật lý). Kéo thanh trượt để đoạn dưới (mũi tên mở) dài BẰNG đoạn trên (mũi tên khép), rồi bấm Xác nhận. Làm 10 lượt; mỗi lượt bắt đầu ở độ dài ngẫu nhiên.</p>
  <div class="fig" style="height:260px"><svg id="mls"></svg></div>
  <div class="ctl"><label>Độ dài đoạn dưới<input type="range" id="mlr" min="60" max="160" step="0.5" value="100"></label></div>
  <div class="row"><button class="primary" id="mlok">Xác nhận lượt này</button><button id="mlreset">Làm lại từ đầu</button><button id="mlcopy">Sao chép dữ liệu</button></div><p id="mlres" class="muted"></p>`;
  let trials = [];
  const draw = () => {
    const s = $('#mls'), W = s.clientWidth || 600, std = Math.min(240, W*0.4), cmp = std * (+$('#mlr').value)/100, cx = W/2, fin = 22;
    const fig = (y, L, out) => { const a = cx-L/2, b = cx+L/2, d = out ? -1 : 1;
      return `<line x1="${a}" x2="${b}" y1="${y}" y2="${y}"/><path d="M${a+d*fin} ${y-fin} L${a} ${y} L${a+d*fin} ${y+fin} M${b-d*fin} ${y-fin} L${b} ${y} L${b-d*fin} ${y+fin}" fill="none"/>`; };
    s.innerHTML = `<g stroke="currentColor" stroke-width="3" stroke-linecap="round" style="color:var(--ink)">${fig(80, std, false)}${fig(185, cmp, true)}</g>`;
  };
  const report = () => {
    if (!trials.length){ $('#mlres').textContent = 'Chưa có lượt nào.'; return; }
    const m = trials.reduce((a,b)=>a+b,0)/trials.length, sd = Math.sqrt(trials.reduce((a,b)=>a+(b-m)**2,0)/Math.max(1,trials.length-1));
    $('#mlres').textContent = `${trials.length}/10 lượt. PSE trung bình = ${m.toFixed(1)}% độ dài chuẩn (độ lệch chuẩn ${sd.toFixed(1)}%). ` + (m < 100 ? `Bạn chỉnh đoạn có mũi tên mở NGẮN hơn ~${(100-m).toFixed(0)}% – đó là độ lớn ảo giác của bạn.` : 'Ảo giác của bạn yếu hoặc bị đảo – thú vị!');
  };
  const nextT = () => { $('#mlr').value = 70 + Math.random()*80; draw(); };
  $('#mlr').oninput = draw;
  $('#mlok').onclick = () => { if (trials.length >= 10){ toast('Đủ 10 lượt – bấm Làm lại để đo tiếp'); return; } trials.push(+$('#mlr').value); report(); nextT(); };
  $('#mlreset').onclick = () => { trials = []; report(); nextT(); };
  $('#mlcopy').onclick = () => copyText('settings_percent = [' + trials.map(x => x.toFixed(1)).join(', ') + ']');
  const ro = new ResizeObserver(draw); ro.observe($('#mls')); labCleanup = () => ro.disconnect();
  nextT(); report();
}

// ================= Reminders =================
function setupReminders(){
  $('#start').value = S.start; $('#time').value = S.time;
  $('#days').innerHTML = [1,2,3,4,5,6,0].map(d => `<label style="display:flex;gap:6px;align-items:center;min-height:44px;color:var(--ink)"><input type="checkbox" data-dow="${d}" ${S.days.includes(d)?'checked':''} style="width:20px;height:20px;min-height:0;accent-color:var(--red)">${VN_DOW[d]}</label>`).join('');
  $('#start').onchange = ev => { if (ev.target.value){ S.start = ev.target.value; save(); buildSeq(); renderAll(); } };
  $('#time').onchange = ev => { if (ev.target.value){ S.time = ev.target.value; save(); checkReminder(); } };
  $('#days').onchange = () => { S.days = [...document.querySelectorAll('[data-dow]:checked')].map(x => +x.dataset.dow); save(); buildSeq(); renderAll(); };
  $('#ics').onclick = async () => {
    const dl = await use('downloads');
    if (!dl) { if (!window.claude) { blobSave('nhac-hoc-6-9.ics', makeIcs()); return; } copyText(makeIcs()); toast('Không tải file được ở đây – đã sao chép nội dung .ics'); return; }
    try { await dl.save({filename:'nhac-hoc-6-9.ics', data: makeIcs()}); } catch(e) { toast('Bạn đã hủy hoặc trình duyệt chặn tải file'); }
  };
  $('#icscopy').onclick = () => copyText(makeIcs());
}
function makeIcs(){
  const [hh, mm] = S.time.split(':');
  const stamp = new Date().toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z';
  const fold = s => s.replace(/[\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const t = todayS(), days = S.days.length ? S.days : [0,1,2,3,4,5,6];
  const undone = SEQ.filter(e => !S.done[e.key]);
  const byDay = new Map();
  if (S.pace === 'mit') undone.forEach(e => { const d = e.date < t ? t : e.date; if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(e); });
  else { let d = S.log[t] ? addDays(new Date(),1) : new Date(); for (const e of undone.slice(0, 60)){ while (!days.includes(d.getDay())) d = addDays(d,1); byDay.set(ymd(d), [e]); d = addDays(d,1); } }
  const out = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//So hoc 6-9//VI','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Học Computation and Cognition'];
  [...byDay.keys()].sort().slice(0, 60).forEach(day => {
    const es = byDay.get(day), ds = day.replace(/-/g,''), its = es.map(item), mins = its.reduce((a, x) => a + x.m, 0);
    const sum = es.length > 1 ? `Học 6-9: ${es.length} buổi – ${its[0].t}` : 'Học 6-9: ' + its[0].t;
    out.push('BEGIN:VEVENT', `UID:${ds}@so-hoc-69`, `DTSTAMP:${stamp}`, `DTSTART:${ds}T${hh}${mm}00`, `DURATION:PT${Math.min(mins, 600)}M`,
      `SUMMARY:${fold(sum)}`, `DESCRIPTION:${fold(its.map(x => '• ' + (x.c ? x.c + ': ' : '') + x.t + (x.u ? ' ' + x.u : '')).join('\n'))}`,
      'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${fold('Đến giờ học: ' + its[0].t)}`,'TRIGGER:PT0M','END:VALARM','END:VEVENT');
  });
  out.push('END:VCALENDAR');
  return out.map(l => l.length > 74 ? l.match(/.{1,74}/gu).join('\r\n ') : l).join('\r\n');
}
// ================= Certificates =================
const CSTAT = [['', 'Chưa bắt đầu'], ['enrolled', 'Đã đăng ký (audit)'], ['verified', 'Đã nâng cấp Certificate Track'], ['passed', 'Đã đạt chứng chỉ']];
function renderCerts(){
  if (!D) return;
  const semName = id => (D.sems.find(x => x.id === id) || {}).name || '';
  let total = 0, paid = 0;
  $('#certs').innerHTML = D.certs.map(c => {
    const done = c.parts.filter(p => S.certs[p.c] === 'passed').length;
    return `<div class="card" style="margin-bottom:18px"><h3 style="font-size:22px"><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}</a></h3>
    <p class="muted">${esc(c.why)}</p><p><b>Chi phí:</b> ${esc(c.cost)} · <b>Tiến độ:</b> ${done}/${c.parts.length} phần</p>
    <div class="bar" style="margin-bottom:10px"><i style="width:${100*done/c.parts.length}%"></i></div>
    <table class="stack"><thead><tr><th>Khóa</th><th>Kỳ mở lớp</th><th>Trong lộ trình</th><th>Trạng thái</th></tr></thead><tbody>${c.parts.map(p => {
      total += p.price; if (['verified','passed'].includes(S.certs[p.c])) paid += p.price;
      const co = D.courses[p.c] || {n:p.c, u:c.url};
      return `<tr><td><a href="${esc(co.u)}" target="_blank" rel="noopener">${esc(p.c)}</a> – ${esc(co.n.replace('MITx – ',''))}</td><td>${esc(p.run)}</td><td>${S.pace === 'mit' ? esc(semName(p.mitRun)) : 'Nhịp nhẹ: học sau khi xong phần nền tảng'}</td><td><select data-cert="${esc(p.c)}" aria-label="Trạng thái ${esc(p.c)}">${CSTAT.map(([v,l]) => `<option value="${v}" ${(S.certs[p.c]||'')===v?'selected':''}>${l}</option>`).join('')}</select></td></tr>`;
    }).join('')}</tbody></table></div>`;
  }).join('') + `<p class="muted">Đã chi khoảng $${paid} trên tổng $${total} nếu mua lẻ từng phần (gói SDS mua trọn: $1.350). Lịch mở lớp năm 2027 theo lịch chính thức của chương trình, có thể lệch 1–2 tuần; lịch 2028 chưa công bố. Hạn nâng cấp Certificate Track thường khoảng 4 tuần sau ngày khai giảng – hãy kiểm tra trên trang từng khóa.</p>`;
}
document.addEventListener('change', ev => { const k = ev.target.dataset?.cert; if (!k) return; if (ev.target.value) S.certs[k] = ev.target.value; else delete S.certs[k]; save(); renderCerts(); });
let desktop = null;
function todayPending(){ const days = S.days.length ? S.days : [0,1,2,3,4,5,6]; return days.includes(new Date().getDay()) && !S.log[todayS()]; }
function pastTime(){ const [h,m] = S.time.split(':').map(Number), n = new Date(); return n.getHours()*60+n.getMinutes() >= h*60+m; }
function checkReminder(){
  const e = SEQ[curIndex()]; if (!e) return;
  const on = todayPending() && pastTime();
  const b = $('#banner'); b.classList.toggle('on', on);
  if (on) b.innerHTML = `Đã quá ${esc(S.time)} mà bạn chưa học hôm nay: <a href="#hom-nay">${esc(item(e).t)}</a>`;
  if (desktop?.notification && on && S.notified !== todayS()){
    desktop.notification.show({body: ('Đến giờ học 6-9: ' + item(e).t + (SEQ.filter(x => !S.done[x.key] && x.date <= todayS()).length > 1 ? ' (và các buổi khác trong ngày)' : '')).slice(0, 300)}).then(() => { S.notified = todayS(); save(); }).catch(() => {});
  }
  if (desktop?.app) desktop.app.dock.setBadge(on ? '1' : '').catch(() => {});
}
async function setupDesktop(){
  try { desktop = await use('desktop'); } catch(e) { desktop = null; }
  const box = $('#desk');
  if (desktop?.notification){
    const st = await desktop.permissions.state().catch(() => ({}));
    const ok = st.notifications === 'granted';
    box.innerHTML = ok ? '<span class="muted">Thông báo đã bật. Giữ ứng dụng mở (hoặc thu nhỏ) để nhận nhắc.</span>' : '<button class="primary" id="perm">Bật thông báo &amp; biểu tượng khay</button>';
    const p = $('#perm'); if (p) p.onclick = async () => { try { await desktop.permissions.request(['notifications','menu-bar']); } catch(e){} setupDesktop(); };
    if (st['menu-bar'] === 'granted') {
      const e = SEQ[curIndex()];
      desktop.tray.set({title:'6-9', toolTip: ('Hôm nay: ' + item(e).t).slice(0,100), menu:[{label:'Mở bài hôm nay', click: () => desktop.window.show()}]}).catch(() => {});
    }
    drawIcon(); setInterval(checkReminder, 60000); checkReminder();
    return;
  }
  const st = await desktop?.install?.state().catch(() => 'unavailable');
  if (st === 'available') { box.innerHTML = '<button class="primary" id="inst">Cài thành ứng dụng</button>'; $('#inst').onclick = () => desktop.install.request().then(setupDesktop, () => {}); }
  else if (st === 'installed' && desktop.install.open) { box.innerHTML = '<button class="primary" id="openapp">Mở ứng dụng</button>'; $('#openapp').onclick = () => desktop.install.open().catch(() => {}); }
  else box.innerHTML = '<span class="muted">Mở trang này trong ứng dụng Claude trên máy tính để cài và nhận thông báo.</span>';
}
function drawIcon(){
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0,0,256,256); g.strokeStyle = '#c1121f'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(24,170); g.lineTo(90,170); g.lineTo(112,40); g.lineTo(140,215); g.lineTo(160,150); g.lineTo(232,150); g.stroke();
  g.fillStyle = '#0b4f8a'; g.font = 'bold 54px Georgia'; g.fillText('6-9', 140, 100);
  desktop.app.dock.setIcon(c.toDataURL('image/png')).catch(() => {});
}

// ================= routing =================
const VIEWS = ['hom-nay','thuc-hanh','nhap-mon','lo-trinh','chung-chi','portfolio','on-tap','bai-tap','code','lab','nhac-nho'];
function route(){
  let v = location.hash.slice(1); if (!VIEWS.includes(v)) v = 'hom-nay';
  VIEWS.forEach(x => $('#v-' + x).classList.toggle('on', x === v));
  document.querySelectorAll('nav.tabs a').forEach(a => { if (a.getAttribute('href') === '#' + v) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
  if (v === 'thuc-hanh' && pendingMod && PR.length){ openMod(pendingMod[0], pendingMod[1]); pendingMod = null; }
  if (v === 'code' && pendingFile){ openFile(pendingFile); pendingFile = null; }
  if (v === 'lab' && pendingLab){ openLab(pendingLab); pendingLab = null; }
  if (v === 'nhap-mon' && pendingPr){ const d = document.getElementById('pr-' + pendingPr.replace(/\W/g,'_')); pendingPr = null; if (d){ d.open = true; setTimeout(() => d.scrollIntoView({behavior:'smooth', block:'start'}), 60); } }
}
window.addEventListener('hashchange', route);

let pendingPr = null;
document.addEventListener('click', ev => { const a = ev.target.closest('[data-pr]'); if (a) pendingPr = a.dataset.pr; }, true);
function renderIntro(){
  const P = D.primers || {}, order = {};
  SEQ.forEach((e, i) => { const c = !e.review && D.items[e.key].c; if (c && !(c in order)) order[c] = i; });
  const cnt = c => SEQ.filter(e => !e.review && D.items[e.key].c === c).length;
  const card = c => { const p = P[c], C = D.courses[c] || {}, id = 'pr-' + c.replace(/\W/g,'_');
    return `<details class="prim" id="${id}"><summary><span class="pc">${esc(c)}</span><b>${esc(p.vi)}</b><small>${esc(p.idea)}</small></summary>
      <div class="pbody"><p><b>Hình dung đời thường:</b> ${esc(p.vd)}</p><p><b>Vì sao cần cho bạn:</b> ${esc(p.why)}</p><p><b>Nên biết trước:</b> ${esc(p.before)}</p>
      <table class="stack terms"><thead><tr><th>Thuật ngữ gốc</th><th>Tiếng Việt</th><th>Hiểu đơn giản</th></tr></thead><tbody>${p.terms.map(([a,b,x]) => `<tr><td><i>${esc(a)}</i></td><td><b>${esc(b)}</b></td><td>${esc(x)}</td></tr>`).join('')}</tbody></table>
      <p class="tip">Mẹo học: ${esc(p.tip)}</p>
      <p class="muted">${cnt(c)} buổi trong lộ trình của bạn${C.u ? ` · <a href="${esc(C.u)}" target="_blank" rel="noopener">Tài liệu gốc MIT</a>` : ''}</p></div></details>`; };
  const codes = Object.keys(P).sort((a, b) => (order[a] ?? 1e9) - (order[b] ?? 1e9));
  $('#intro').innerHTML = [1,2,3].map(lv => { const cs = codes.filter(c => P[c].lv === lv); return cs.length ? `<h3 class="tier">${lvTag(lv)} <span>${['','Bắt đầu ở đây: não, tâm lý, lập trình','Nền móng: toán, xác suất, AI cổ điển','Chuyên sâu: thần kinh tính toán, học máy, mô hình nhận thức'][lv]}</span></h3><div class="prims">${cs.map(card).join('')}</div>` : ''; }).join('');
}
function renderPortfolio(){
  if (!D) return;
  let tot = 0, dn = 0;
  $('#pf').innerHTML = D.pf.map(p => {
    const st = S.pf[p.id] || {}, n = p.steps.filter((_, i) => st[i]).length; tot += p.steps.length; dn += n;
    const sess = SEQ.filter(e => !e.review && D.items[e.key].pf === p.id), when = sess.length ? `${fmtD(sess[0].date)} → ${fmtD(sess[sess.length-1].date)}` : '';
    const url = S.pfurl[p.id];
    return `<details class="phase" ${n && n < p.steps.length ? 'open' : ''}><summary><h3>${esc(p.name)}</h3><span class="muted">${n}/${p.steps.length} bước${when ? ' · ' + esc(when) : ''}</span><div class="bar" style="grid-column:1/-1"><i style="width:${100*n/p.steps.length}%"></i></div></summary>
    <p class="muted">Hướng tới: ${esc(p.jobs)} · Tên repo gợi ý: <code>${esc(p.repo)}</code></p>
    <ol class="steps">${p.steps.map((x, i) => `<li><input type="checkbox" data-pf="${p.id}" data-pfs="${i}" id="pf-${p.id}-${i}" ${st[i]?'checked':''}><label for="pf-${p.id}-${i}" style="color:var(--ink);font-size:16px">${esc(x)}</label></li>`).join('')}</ol>
    <p class="muted" style="margin-bottom:4px">Cấu trúc repo gợi ý</p><pre class="out">${esc(p.tree)}</pre>
    <div class="row"><input type="url" data-pfurl="${p.id}" placeholder="https://github.com/ten-ban/${esc(p.repo.split(' ')[0])}" value="${esc(url||'')}" style="flex:1" aria-label="Link repo"><button data-pfsave="${p.id}">Lưu link repo</button>${url ? `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Mở repo</a>` : ''}</div></details>`;
  }).join('');
  const repos = D.pf.filter(p => S.pfurl[p.id]).length;
  $('#pfstat').innerHTML = `<div><b>${dn}/${tot}</b><span>bước đã xong</span></div><div><b>${D.pf.filter(p => p.steps.every((_, i) => (S.pf[p.id]||{})[i])).length}/${D.pf.length}</b><span>dự án hoàn thành</span></div><div><b>${repos}</b><span>repo đã có link</span></div>`;
  $('#readme').textContent = D.readme;
}
$('#readmeCopy').onclick = () => copyText(D.readme);
$('#pf').addEventListener('change', ev => { const p = ev.target.dataset.pf; if (!p) return; S.pf[p] = S.pf[p] || {}; if (ev.target.checked) S.pf[p][ev.target.dataset.pfs] = 1; else delete S.pf[p][ev.target.dataset.pfs]; save(); renderPortfolio(); });
$('#pf').addEventListener('click', ev => { const id = ev.target.dataset?.pfsave; if (!id) return; const v = document.querySelector(`[data-pfurl="${id}"]`).value.trim(); if (v && !/^https:\/\//.test(v)) { toast('Link phải bắt đầu bằng https://'); return; } if (v) S.pfurl[id] = v; else delete S.pfurl[id]; save(); renderPortfolio(); toast('Đã lưu link repo'); });
function renderAll(){ renderIntro(); renderToday(); renderStats(); renderPlan(); renderReview(); renderCerts(); renderPortfolio(); renderPracCard(); checkReminder(); }

async function connectDb(){
  try {
    const db = await use('db'), user = await use('user');
    const id = user ? await user.id() : null;
    if (!db || !id) { $('#sync').textContent = 'Tiến độ lưu trong trình duyệt này'; return; }
    dbRef = db.doc('data/users/' + id + '/state');
    const snap = await dbRef.get();
    if (snap.exists) {
      const remote = snap.data();
      const remoteN = Object.keys(remote.done || {}).length, localN = Object.keys(S.done).length;
      if (remoteN >= localN) { S = Object.assign(structuredClone(DEF), JSON.parse(JSON.stringify(remote))); try { LS && LS.setItem('so-hoc-69', JSON.stringify(S)); } catch(e){} buildSeq(); renderAll(); renderHero(); setupReminders(); }
      else flush();
    } else flush();
    $('#sync').textContent = 'Tiến độ đồng bộ với tài khoản Claude của bạn';
  } catch(e) { $('#sync').textContent = 'Tiến độ lưu trong trình duyệt này'; }
}

async function init(){
  try {
    const [d, b, lad, pr] = await Promise.all([fetch('lessons.json').then(r => r.json()), fetch('bank.json').then(r => r.json()), fetch('ladder.json').then(r => r.json()).catch(() => null), fetch('practice.json').then(r => r.json()).catch(() => [])]);
    D = d; BANK = b; vietnamize(); if (lad && lad.length) CODE = lad; PR = pr || [];
  } catch(e) { $('#today').innerHTML = '<div class="card"><p>Không tải được dữ liệu bài học. Hãy tải lại trang.</p></div>'; return; }
  buildSeq(); renderAll(); renderHero(); setupQuiz(); setupCode(); setupPractice(); setupLabs(); setupReminders(); route();
  setInterval(checkReminder, 60000);
  if (window.claude?.use) { connectDb(); setupDesktop(); } else { $('#sync').textContent = 'Tiến độ lưu trong trình duyệt này'; $('#desk').innerHTML = '<span class="muted">Mở trang này trong ứng dụng Claude trên máy tính để cài và nhận thông báo.</span>'; }
}
// ================= Thực hành code tự chấm (practice.json) =================
let PR = [], curMod = null, curStep = 0, pendingMod = null, prBusy = false;
const PR_XP = 15;
const prAll = () => PR.flatMap(m => m.steps.map(s => ({m, s})));
const prDoneN = m => m.steps.filter(s => S.pr[s.id]).length;
function prNext(){ const x = prAll().find(({s}) => !S.pr[s.id]); return x || null; }
const KLAB = {play:'Thí nghiệm kéo thả', code:'Code tự chấm', scratch:'Tự viết lại từ đầu'};
function fillT(code, vals){ return code.replace(/\{\{(\w+)\}\}/g, (_, k) => vals[k]); }

async function pyExec(code, test, outEl, figEl){
  if (prBusy) return null; prBusy = true;
  outEl.textContent = pyodide ? 'Đang chạy…' : 'Đang tải Python + NumPy + Matplotlib (lần đầu khoảng 15–30 giây)…'; figEl.innerHTML = '';
  let res = {ok: false, out: '', err: ''};
  try {
    pyodide = await loadPy();
    let out = ''; pyodide.setStdout({batched: s => out += s + '\n'}); pyodide.setStderr({batched: s => out += s + '\n'});
    await pyodide.runPythonAsync('_figs.clear()');
    const ns = pyodide.globals.get('dict')();
    try {
      await pyodide.runPythonAsync(code, {globals: ns});
      if (test) await pyodide.runPythonAsync(test, {globals: ns});
      res.ok = true;
    } catch(e) {
      const lines = String(e.message || e).trim().split('\n').filter(Boolean), last = lines[lines.length - 1] || 'Lỗi';
      const lineNo = [...String(e.message || '').matchAll(/File "<exec>", line (\d+)/g)].pop();
      res.err = /^AssertionError/.test(last) ? last.replace(/^AssertionError:?\s*/, '') || 'Kết quả chưa đúng' : last + (lineNo && !test ? ` (dòng ${lineNo[1]})` : '');
      res.kind = /^AssertionError/.test(last) ? 'wrong' : 'error';
    }
    ns.destroy && ns.destroy();
    await pyodide.runPythonAsync('_show()');
    const figs = pyodide.globals.get('_figs').toJs();
    res.out = out;
    outEl.textContent = out || (res.err ? '' : '(Không có dòng in ra)');
    figEl.innerHTML = figs.map(b => `<img alt="Hình kết quả" src="data:image/png;base64,${b}">`).join('');
  } catch(e) { res.err = 'Không tải được Python. Kiểm tra mạng rồi thử lại.'; res.kind = 'error'; outEl.textContent = res.err; }
  prBusy = false; return res;
}

function renderPracCard(){
  const el = $('#pracCard'); if (!el || !PR.length) return;
  const all = prAll(), dn = all.filter(({s}) => S.pr[s.id]).length, nx = prNext();
  el.innerHTML = `<h3 style="margin:0 0 4px">Thực hành code</h3><p class="muted" style="margin:0 0 8px">${dn}/${all.length} bài tự chấm</p>
    <div class="bar"><i style="width:${100*dn/all.length}%"></i></div>
    ${nx ? `<p style="margin:10px 0 8px"><b>Tiếp theo:</b> ${esc(nx.m.icon)} ${esc(nx.s.t)} <span class="muted">(${esc(nx.m.t)})</span></p><a class="btn primary" href="#thuc-hanh" data-mod="${nx.m.id}" data-step="${nx.m.steps.indexOf(nx.s)}">Làm tiếp, +${PR_XP} XP</a>` : '<p>Bạn đã làm hết bài thực hành. Thử tự viết lại các file trong mục Code mà không nhìn mẫu.</p>'}`;
  const nav = document.querySelector('nav.tabs a[href="#thuc-hanh"]'); if (nav) nav.dataset.n = all.length - dn ? String(all.length - dn) : '';
}

function renderPracList(){
  const all = prAll(), dn = all.filter(({s}) => S.pr[s.id]).length;
  $('#prStat').innerHTML = `<div><b>${dn}/${all.length}</b><span>bài đã qua</span></div><div><b>${PR.filter(m => prDoneN(m) === m.steps.length).length}/${PR.length}</b><span>chủ đề xong</span></div><div><b>${dn * PR_XP}</b><span>XP từ code</span></div>`;
  let last = -1;
  $('#prMods').innerHTML = PR.map(m => { const n = prDoneN(m), h = m.lv !== last ? `<li class="prlv">${lvTag(m.lv)}</li>` : ''; last = m.lv;
    return h + `<li><button data-pm="${m.id}" aria-pressed="${curMod === m.id}"><span class="pri" aria-hidden="true">${m.icon}</span><span><b>${esc(m.t)}</b><small>${n}/${m.steps.length} bài${m.core ? ' · cốt lõi 6-9' : ''}</small></span>${n === m.steps.length ? '<span class="prok" aria-label="Đã xong">✓</span>' : ''}</button></li>`; }).join('');
}

function openMod(id, step){
  const m = PR.find(x => x.id === id) || PR[0]; curMod = m.id;
  curStep = step != null ? +step : Math.max(0, m.steps.findIndex(s => !S.pr[s.id]));
  renderPracList(); renderStep();
}

function renderStep(){
  const m = PR.find(x => x.id === curMod), s = m.steps[curStep], done = !!S.pr[s.id];
  const dots = m.steps.map((x, k) => `<button class="sd ${S.pr[x.id] ? 'ok' : ''}" data-sk="${k}" aria-pressed="${k === curStep}" title="${esc(x.t)}">${S.pr[x.id] ? '✓' : k + 1}</button>`).join('');
  let body = '';
  if (s.k === 'play') {
    const vals = Object.fromEntries(s.params.map(p => [p.n, (S.prv && S.prv[s.id] && S.prv[s.id][p.n]) ?? p.v]));
    body = `<p>${esc(s.intro)}</p>
      <div class="ctl">${s.params.map(p => p.opts ? `<label>${esc(p.l)}<select data-pp="${p.n}">${p.opts.map(([v, l]) => `<option value="${esc(v)}" ${String(vals[p.n]) === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`
        : `<label>${esc(p.l)}: <b data-pv="${p.n}">${vals[p.n]}</b><input type="range" data-pp="${p.n}" min="${p.min}" max="${p.max}" step="${p.step}" value="${vals[p.n]}"></label>`).join('')}</div>
      <div class="row"><button class="primary" id="prRun">Chạy thí nghiệm</button><span class="muted" style="font-size:14px">Kéo xong là tự chạy lại.</span></div>
      <pre class="out" id="prOut">Bấm Chạy thí nghiệm (lần đầu cần tải Python).</pre><div class="figs" id="prFigs"></div>
      <div class="prq"><p><b>Câu hỏi:</b> ${esc(s.q)}</p><div class="opts" id="prOpts">${s.ch.map((c, k) => `<button data-ch="${k}">${esc(c)}</button>`).join('')}</div><div id="prEx"></div></div>
      <details><summary>Xem code Python của thí nghiệm này</summary><pre class="out" id="prCode"></pre><button id="prToCode">Mở trong trình soạn để sửa tự do</button></details>`;
  } else {
    const draft = (S.prc && S.prc[s.id]) || s.starter;
    body = `<p class="prtask">${esc(s.task)}</p>
      <textarea class="code" id="prEd" spellcheck="false" aria-label="Code của bạn" style="min-height:${Math.min(420, 60 + 20 * draft.split('\n').length)}px">${esc(draft)}</textarea>
      <div class="row"><button class="primary" id="prCheck">Kiểm tra</button><button id="prTry">Chạy thử</button><button id="prReset">Về code ban đầu</button></div>
      <div id="prVerdict" aria-live="polite"></div>
      <pre class="out" id="prOut">Viết code rồi bấm Kiểm tra. Máy sẽ chạy và chấm ngay.</pre><div class="figs" id="prFigs"></div>
      <details><summary>💡 Gợi ý</summary><p class="hintt">${esc(s.h)}</p></details>
      <details><summary>Lời giải</summary><p class="muted" style="margin:.3em 0">Thử thêm một lần trước khi mở nhé. Xem rồi thì gõ lại bằng tay, đừng sao chép.</p><pre class="out">${esc(s.sol)}</pre></details>`;
  }
  $('#prWork').innerHTML = `<div class="prhead"><span class="pri big" aria-hidden="true">${m.icon}</span><div><h3 style="margin:0">${esc(m.t)}</h3><p class="muted" style="margin:.2em 0 0">${esc(m.why)}</p></div></div>
    <div class="steps-dots">${dots}</div>
    <div class="kind" style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 4px"><span class="tag">${KLAB[s.k]}</span>${lvTag(s.lv, LVQ)}<span class="tag xp">+${PR_XP} XP</span>${done ? '<span class="tag" style="background:var(--ok);color:#fff">Đã qua ✓</span>' : ''}</div>
    <h3 style="margin:.4em 0">Bài ${curStep + 1}. ${esc(s.t)}</h3>${body}
    <div class="row" style="justify-content:space-between;margin-top:16px">${curStep > 0 ? '<button id="prPrev">← Bài trước</button>' : '<span></span>'}<span><a class="btn" href="#code" data-file="${esc(m.f)}">File đầy đủ ${esc(m.f)}</a> ${curStep < m.steps.length - 1 ? '<button id="prNextB">Bài sau →</button>' : ''}</span></div>`;
  $('#prWork').querySelectorAll('[data-sk]').forEach(b => b.onclick = () => { curStep = +b.dataset.sk; renderStep(); });
  const pv = $('#prPrev'); if (pv) pv.onclick = () => { curStep--; renderStep(); };
  const nx = $('#prNextB'); if (nx) nx.onclick = () => { curStep++; renderStep(); };
  if (s.k === 'play') wirePlay(m, s); else wireCode(m, s);
}

function wirePlay(m, s){
  const vals = () => Object.fromEntries([...$('#prWork').querySelectorAll('[data-pp]')].map(i => [i.dataset.pp, i.value]));
  const show = () => { $('#prCode').textContent = fillT(s.code, vals()); };
  const run = async () => { const v = vals(); S.prv = S.prv || {}; S.prv[s.id] = v; save(); show(); await pyExec(fillT(s.code, v), null, $('#prOut'), $('#prFigs')); };
  $('#prWork').querySelectorAll('[data-pp]').forEach(i => { i.oninput = () => { const b = $('#prWork').querySelector(`[data-pv="${i.dataset.pp}"]`); if (b) b.textContent = i.value; show(); }; i.onchange = run; });
  show(); $('#prRun').onclick = run;
  $('#prToCode').onclick = () => { location.hash = '#code'; setTimeout(() => { $('#editor').value = fillT(s.code, vals()); $('#fname').textContent = m.f.replace('.py', '_thi_nghiem.py'); }, 50); };
  const showEx = (k) => { $('#prOpts').querySelectorAll('button').forEach((b, j) => { b.classList.toggle('right', j === s.a && k === s.a); b.classList.toggle('wrong', j === k && k !== s.a); });
    $('#prEx').innerHTML = k === s.a ? `<p class="hintt"><b>Chính xác.</b> ${esc(s.ex)}</p>` : `<p class="hintt"><b>Chưa đúng.</b> Kéo thanh trượt để thử đúng tình huống trong câu hỏi rồi chọn lại.</p>`; };
  if (S.pr[s.id]) showEx(s.a);
  $('#prOpts').onclick = ev => { const b = ev.target.closest('[data-ch]'); if (!b) return; const k = +b.dataset.ch; showEx(k); if (k === s.a) prPass(m, s); };
}

function wireCode(m, s){
  const ed = $('#prEd');
  ed.addEventListener('keydown', ev => { if (ev.key === 'Tab'){ ev.preventDefault(); const t = ev.target, p = t.selectionStart; t.setRangeText('    ', p, t.selectionEnd, 'end'); } });
  ed.oninput = () => { S.prc = S.prc || {}; S.prc[s.id] = ed.value; save(); };
  $('#prReset').onclick = () => { ed.value = s.starter; S.prc && delete S.prc[s.id]; save(); };
  const verdict = (r, checked) => { if (!r) return; const v = $('#prVerdict');
    if (r.ok && checked) v.innerHTML = `<p class="verd ok">✓ Đúng rồi! Code của bạn qua hết các phép kiểm tra.</p>`;
    else if (r.ok) v.innerHTML = `<p class="verd">Code chạy được. Bấm Kiểm tra để máy chấm.</p>`;
    else if (r.kind === 'wrong') v.innerHTML = `<p class="verd bad">✗ Chưa đúng: ${esc(r.err)}</p>`;
    else v.innerHTML = `<p class="verd bad">⚠ Code bị lỗi: <code>${esc(r.err)}</code></p><p class="muted" style="font-size:14px">Đọc dòng lỗi: NameError là dùng tên chưa có, SyntaxError là gõ sai cú pháp (thiếu dấu : hoặc ngoặc), IndentationError là thụt lề sai.</p>`; };
  $('#prTry').onclick = async () => verdict(await pyExec(ed.value, null, $('#prOut'), $('#prFigs')), false);
  $('#prCheck').onclick = async () => { const r = await pyExec(ed.value, s.test, $('#prOut'), $('#prFigs')); verdict(r, true); if (r && r.ok) prPass(m, s); };
}

function prPass(m, s){
  if (S.pr[s.id]) return;
  const t = todayS(), xp0 = xpTotal(), L0 = lvOf(xp0);
  S.pr[s.id] = t; if (!S.log[t]) S.log[t] = 0.5;
  const xp1 = xpTotal(), L1 = lvOf(xp1), nb = newBadges(); save();
  renderHud(); renderStats(); renderPracCard(); renderPracList();
  const k = m.steps.indexOf(s), more = k < m.steps.length - 1, nm = PR[PR.indexOf(m) + 1];
  setTimeout(() => celebrate(xp1 - xp0, L1 > L0 ? L1 : 0, nb, {label: 'Thực hành: ' + m.t, head: prDoneN(m) === m.steps.length ? 'Xong cả chủ đề ' + m.icon : 'Qua bài ' + (k + 1) + '/' + m.steps.length,
    sub: s.k === 'scratch' ? 'Bạn vừa tự viết lại từ đầu. Đây là cách học code chắc nhất.' : 'Máy đã chấm đúng. Tiến độ được lưu lại.',
    btn: more ? 'Bài tiếp theo' : nm ? 'Sang chủ đề: ' + nm.t : 'Về trang chủ',
    go: () => { if (more) { curStep = k + 1; renderStep(); } else if (nm) openMod(nm.id); else location.hash = '#hom-nay'; $('#prWork').scrollIntoView({behavior:'smooth', block:'start'}); },
    alt: 'Ở lại bài này', altGo: () => renderStep()}), s.k === 'play' ? 900 : 300);
}

function setupPractice(){
  if (!PR.length) { $('#prWork').innerHTML = '<p>Không tải được bài thực hành. Hãy tải lại trang.</p>'; return; }
  $('#prMods').onclick = ev => { const b = ev.target.closest('[data-pm]'); if (b) { openMod(b.dataset.pm); if (matchMedia('(max-width:760px)').matches) $('#prWork').scrollIntoView({behavior:'smooth'}); } };
  const nx = prNext(); openMod(nx ? nx.m.id : PR[0].id); renderPracCard();
}
document.addEventListener('click', ev => { const a = ev.target.closest('[data-mod]'); if (a) pendingMod = [a.dataset.mod, a.dataset.step]; }, true);

init();
}
