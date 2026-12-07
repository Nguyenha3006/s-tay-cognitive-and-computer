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
const KIND = {video:'Video bài giảng', read:'Đọc tài liệu', pset:'Bài tập', code:'Code', lab:'Lab', project:'Dự án', review:'Ôn tập'};
let toastT;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'),2200); }
function blobSave(name, data){ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], {type:'text/plain;charset=utf-8'})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
async function copyText(txt){ try{ await navigator.clipboard.writeText(txt); toast('Đã sao chép'); }catch(e){ toast('Trình duyệt chặn sao chép – hãy bôi đen và sao chép thủ công'); } }

// ================= state =================
const DEF = {v:1, start: todayS(), time:'20:00', days:[1,2,3,4,5,6,0], dir:'hmi', pace:'mit', certs:{}, pf:{}, pfurl:{}, done:{}, notes:{}, maic:{}, rev:{}, quiz:{}, wrong:[], log:{}, notified:''};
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
const CODE = [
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
Chủ đề buổi học: ${it.t}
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

// ================= Today =================
function renderToday(){
  const i = curIndex(), e = SEQ[i], it = item(e), c = D.courses[it.c];
  const done = !!S.done[e.key];
  const steps = it.s.map((s,n) => `<li><input type="checkbox" id="st${n}" aria-label="Bước ${n+1}"><label for="st${n}" style="color:var(--ink);font-size:16px">${esc(s)}</label></li>`).join('');
  const maicUrl = S.maic[e.key];
  $('#today').innerHTML = `<div class="card lesson">
    <div class="meta"><span class="pill red">Buổi ${i+1}/${SEQ.length}</span><span class="pill">${esc(KIND[it.k]||'')}</span><span class="pill">~${it.m} phút</span><span class="pill">${esc(fmtD(e.date))}</span></div>
    <p class="muted" style="margin:0 0 4px">${esc(phaseName(e.ph))}${c ? ' · MIT ' + esc(it.c) + ' – ' + esc(c.n) : ''}</p>
    <h2>${esc(it.t)}</h2>
    <ol class="steps">${steps}</ol>
    <div class="row">
      ${it.u ? `<a class="btn" href="${esc(it.u)}" target="_blank" rel="noopener">Mở tài liệu MIT OCW</a>` : `<a class="btn" href="#on-tap">Mở mục Ôn tập</a>`}
      ${it.code ? `<a class="btn" href="#code" data-file="${esc(it.code)}">Mở code ${esc(it.code)}</a>` : ''}
      ${it.lab ? `<a class="btn" href="#lab" data-lab="${esc(it.lab)}">Mở lab</a>` : ''}
      ${e.review ? '' : `<button data-maic="${esc(e.key)}">${maicUrl ? 'Sửa lớp học OpenMAIC' : 'Tạo lớp học OpenMAIC'}</button>`}
      ${maicUrl ? `<a class="btn" href="${esc(maicUrl)}" target="_blank" rel="noopener">Vào lớp học OpenMAIC</a>` : ''}
    </div>
    <label for="note" style="display:block;margin-top:18px">Ghi chú của bạn (dùng lại khi ôn tập)</label>
    <textarea id="note" placeholder="3–5 ý chính, công thức, câu hỏi còn thắc mắc…">${esc(S.notes[e.key]||'')}</textarea>
    <div class="row" style="margin-top:12px">
      <button class="primary" id="finish" ${done?'disabled':''}>${done ? 'Đã hoàn thành' : 'Hoàn thành buổi học hôm nay'}</button>
      ${i>0 ? '<button id="undo">Hoàn tác buổi trước</button>' : ''}
    </div></div>`;
  const t = todayS(), more = SEQ.filter((x, j) => j > i && !S.done[x.key] && x.date <= t);
  if (more.length) $('#today').insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:18px"><h3>Còn ${more.length} buổi nữa trong kế hoạch hôm nay</h3><ol class="steps">${more.slice(0,8).map(x => { const y = item(x); return `<li><span class="pill">${esc(y.c || 'Ôn tập')}</span><span style="flex:1">${esc(y.t)} <span class="muted">· ~${y.m} phút</span></span></li>`; }).join('')}</ol><p class="muted">Hoàn thành buổi ở trên, buổi kế tiếp sẽ tự hiện ra.</p></div>`);
  $('#note').oninput = ev => { S.notes[e.key] = ev.target.value; save(); };
  $('#finish').onclick = () => finish(e);
  const u = $('#undo'); if (u) u.onclick = () => { const p = SEQ[i-1]; delete S.done[p.key]; delete S.rev[p.key]; save(); renderAll(); toast('Đã mở lại buổi trước'); };
}
function finish(e){
  const t = todayS();
  S.done[e.key] = t; S.log[t] = (S.log[t]||0) + 1;
  if (!e.review && item(e).k !== 'project') S.rev[e.key] = {due: ymd(addDays(new Date(),1)), iv:1};
  const it = item(e);
  if (it.pf){ const sib = Object.entries(D.items).filter(([k, x]) => x.pf === it.pf && x.pfs === it.pfs); if (sib.every(([k]) => S.done[k])){ S.pf[it.pf] = S.pf[it.pf] || {}; S.pf[it.pf][it.pfs] = 1; } }
  save(); renderAll(); toast('Tuyệt! Đã ghi nhận buổi học hôm nay');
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
function renderStats(){
  // raster: 7 rows (weekday) x 10 weeks; a spike = a study day
  const end = new Date();
  let svg = '';
  const W = 420, top = 8, rowH = 21, left = 30;
  ['T2','T3','T4','T5','T6','T7','CN'].forEach((l,r) => { svg += `<text x="0" y="${top+r*rowH+15}" font-size="11" fill="currentColor" opacity=".55">${l}</text><line x1="${left}" x2="${W}" y1="${top+r*rowH+18}" y2="${top+r*rowH+18}" stroke="currentColor" opacity=".12"/>`; });
  const first = addDays(end, -69);
  for (let k=0;k<70;k++){
    const d = addDays(first,k), r = (d.getDay()+6)%7, x = left + k*(W-left-6)/70 + 3;
    const y = top + r*rowH;
    const isT = ymd(d) === todayS();
    if (S.log[ymd(d)]) svg += `<line x1="${x}" x2="${x}" y1="${y+2}" y2="${y+18}" stroke="var(--red)" stroke-width="2.4" stroke-linecap="round"/>`;
    if (isT) svg += `<circle cx="${x}" cy="${y+10}" r="5" fill="none" stroke="var(--blue)" stroke-width="1.5"/>`;
  }
  $('#raster').innerHTML = svg; $('#raster').style.color = 'var(--ink)';
  const doneN = SEQ.filter(e => S.done[e.key]).length;
  const due = dueCards().length;
  $('#stats').innerHTML = `<div><b>${streak()}</b><span>ngày liên tiếp</span></div><div><b>${doneN}</b><span>buổi xong / ${SEQ.length}</span></div><div><b>${Object.keys(S.log).length}</b><span>ngày đã học</span></div><div><b>${due}</b><span>thẻ cần ôn</span></div>`;
  $('#progbar').style.width = (100*doneN/SEQ.length).toFixed(1)+'%';
  const i = curIndex(), planned = SEQ[i].date, t = todayS();
  const lag = SEQ.filter(e => e.date < t && !S.done[e.key]).length;
  const endD = SEQ[SEQ.length-1].date;
  $('#paceTxt').textContent = lag > 0 ? (S.pace === 'mit' ? `Bạn đang chậm ${lag} buổi so với lịch học kỳ. Hạn của khóa MITx là cố định, nên hãy học bù vào ngày nghỉ.` : `Bạn đang chậm ${lag} buổi so với kế hoạch. Không sao: cứ học bài kế tiếp, hoặc dời ngày bắt đầu ở mục Nhắc nhở.`) : `Đúng tiến độ. Dự kiến hoàn thành lộ trình vào ${fmtD(endD)}.` + (S.pace === 'mit' ? ' Hôm nay kế hoạch có ' + SEQ.filter(x => x.date === t).length + ' buổi.' : '');
  const cards = dueCards();
  $('#duebox').innerHTML = `<h3>Ôn tập hôm nay</h3><p class="muted">${cards.length ? `Có ${cards.length} bài đến hạn ôn.` : 'Chưa có bài nào đến hạn ôn.'}</p><div class="row"><a class="btn" href="#on-tap">Ôn ngay</a><a class="btn" href="#bai-tap">Làm 5 câu trắc nghiệm</a></div>`;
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
    return `<tr class="${dn?'done':''} ${i===ci?'cur':''}"><td><input type="checkbox" data-done="${esc(e.key)}" ${dn?'checked':''} aria-label="Đánh dấu hoàn thành" style="width:20px;height:20px;min-height:0;accent-color:var(--red)"></td><td class="d">${esc(fmtD(e.date))}</td><td>${esc(it.c||'Ôn tập')}</td><td>${it.u?`<a href="${esc(it.u)}" target="_blank" rel="noopener">${esc(it.t)}</a>`:esc(it.t)}${S.maic[e.key]?` · <a href="${esc(S.maic[e.key])}" target="_blank" rel="noopener">lớp OpenMAIC</a>`:''}</td><td>${e.review?'':`<button data-maic="${esc(e.key)}" style="min-height:36px;padding:4px 10px;font-size:13px">OpenMAIC</button>`}</td></tr>`;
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
    S.rev[k] = {due: ymd(addDays(new Date(), iv)), iv}; save(); renderReview(); renderStats();
  });
}

// ================= Quiz bank =================
let qList = [], qi = 0, wrongMode = false;
function shuffle(a){ for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function setupQuiz(){
  $('#topic').innerHTML = `<option value="">Tất cả chủ đề</option>` + BANK.topics.map(t => `<option>${esc(t)}</option>`).join('');
  $('#topic').onchange = () => { wrongMode = false; newQuiz(); };
  $('#wrongOnly').onclick = () => { wrongMode = true; newQuiz(); };
  newQuiz(); renderPsets();
}
function newQuiz(){
  const tp = $('#topic').value;
  qList = shuffle(BANK.qs.filter(q => (!tp || q.tp === tp) && (!wrongMode || S.wrong.includes(q.id))));
  qi = 0; showQ();
}
function showQ(){
  if (!qList.length){ $('#quiz').innerHTML = `<p>${wrongMode ? 'Không còn câu sai nào. Giỏi lắm!' : 'Chưa có câu hỏi cho chủ đề này.'}</p>`; renderQStats(); return; }
  if (qi >= qList.length){ $('#quiz').innerHTML = `<p>Bạn đã làm hết ${qList.length} câu.</p><button class="primary" id="again">Làm lại (xáo trộn)</button>`; $('#again').onclick = newQuiz; renderQStats(); return; }
  const q = qList[qi]; const order = shuffle(q.o.map((t,i) => i));
  $('#quiz').innerHTML = `<p class="muted">Câu ${qi+1}/${qList.length} · ${esc(q.tp)} · nguồn: ${esc(q.src)}</p><h3 style="font-size:21px">${esc(q.q)}</h3>
    <div class="opts">${order.map(i => `<button data-i="${i}">${esc(q.o[i])}</button>`).join('')}</div><div id="why"></div>`;
  $('#quiz').querySelectorAll('.opts button').forEach(b => b.onclick = () => {
    const ok = +b.dataset.i === q.a;
    $('#quiz').querySelectorAll('.opts button').forEach(x => { x.disabled = true; if (+x.dataset.i === q.a) x.classList.add('right'); });
    if (!ok) b.classList.add('wrong');
    const st = S.quiz[q.id] || [0,0]; st[ok?0:1]++; S.quiz[q.id] = st;
    S.wrong = S.wrong.filter(x => x !== q.id); if (!ok) S.wrong.push(q.id);
    save();
    $('#why').innerHTML = `<p><b>${ok ? 'Đúng.' : 'Chưa đúng.'}</b> ${esc(q.w)}</p><button class="primary" id="next">Câu tiếp</button>`;
    $('#next').onclick = () => { qi++; showQ(); }; $('#next').focus();
    renderQStats();
  });
}
function renderQStats(){
  $('#qstats').innerHTML = `<table class="stack"><thead><tr><th>Chủ đề</th><th>Đã làm</th><th>Đúng</th><th>Câu sai cần làm lại</th></tr></thead><tbody>` + BANK.topics.map(t => {
    const qs = BANK.qs.filter(q => q.tp === t); let r=0, w=0, n=0;
    qs.forEach(q => { const s = S.quiz[q.id]; if (s){ n++; r+=s[0]; w+=s[1]; } });
    const wr = qs.filter(q => S.wrong.includes(q.id)).length;
    return `<tr><td>${esc(t)}</td><td>${n}/${qs.length}</td><td>${r+w ? Math.round(100*r/(r+w))+'%' : '–'}</td><td>${wr}</td></tr>`;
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
  $('#flist').innerHTML = CODE.map(c => `<button data-f="${esc(c.f)}">${esc(c.t)}</button>`).join('');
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
  if (!Object.keys(src).length) { $('#editor').value = 'Đang tải…'; try { src = await (await fetch('code.json')).json(); } catch(e) { src = {}; } }
  if (!src[f]) src[f] = '# Không tải được file';
  if (curFile === f) $('#editor').value = src[f];
  $('#out').textContent = 'Bấm Chạy để thực thi (lần đầu cần tải Python khoảng 15–30 MB).'; $('#figs').innerHTML = '';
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
  {id:'neuron', t:'Neuron: LIF & Hodgkin–Huxley', d:'Kéo dòng kích thích, xem điện thế màng'},
  {id:'perceptron', t:'Perceptron', d:'Chấm điểm hai lớp, huấn luyện từng bước'},
  {id:'bayes', t:'Number game Bayes', d:'Nhập ví dụ, xem mô hình khái quát hóa'},
  {id:'illusion', t:'Ảo giác Müller-Lyer', d:'Đo PSE bằng phương pháp điều chỉnh'},
];
let curLab = 'neuron', pendingLab = null, labCleanup = null;
function setupLabs(){
  $('#labpick').innerHTML = LABS.map(l => `<button data-l="${l.id}"><b>${esc(l.t)}</b><small>${esc(l.d)}</small></button>`).join('');
  $('#labpick').onclick = ev => { const b = ev.target.closest('button'); if (b) openLab(b.dataset.l); };
  openLab('neuron');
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
  $('#labpick').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === id));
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
const VIEWS = ['hom-nay','lo-trinh','chung-chi','portfolio','on-tap','bai-tap','code','lab','nhac-nho'];
function route(){
  let v = location.hash.slice(1); if (!VIEWS.includes(v)) v = 'hom-nay';
  VIEWS.forEach(x => $('#v-' + x).classList.toggle('on', x === v));
  document.querySelectorAll('nav.tabs a').forEach(a => { if (a.getAttribute('href') === '#' + v) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
  if (v === 'code' && pendingFile){ openFile(pendingFile); pendingFile = null; }
  if (v === 'lab' && pendingLab){ openLab(pendingLab); pendingLab = null; }
}
window.addEventListener('hashchange', route);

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
function renderAll(){ renderToday(); renderStats(); renderPlan(); renderReview(); renderCerts(); renderPortfolio(); checkReminder(); }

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
      if (remoteN >= localN) { S = Object.assign(structuredClone(DEF), JSON.parse(JSON.stringify(remote))); try { LS && LS.setItem('so-hoc-69', JSON.stringify(S)); } catch(e){} buildSeq(); renderAll(); setupReminders(); }
      else flush();
    } else flush();
    $('#sync').textContent = 'Tiến độ đồng bộ với tài khoản Claude của bạn';
  } catch(e) { $('#sync').textContent = 'Tiến độ lưu trong trình duyệt này'; }
}

async function init(){
  try {
    const [d, b] = await Promise.all([fetch('lessons.json').then(r => r.json()), fetch('bank.json').then(r => r.json())]);
    D = d; BANK = b;
  } catch(e) { $('#today').innerHTML = '<div class="card"><p>Không tải được dữ liệu bài học. Hãy tải lại trang.</p></div>'; return; }
  buildSeq(); renderAll(); setupQuiz(); setupCode(); setupLabs(); setupReminders(); route();
  setInterval(checkReminder, 60000);
  if (window.claude?.use) { connectDb(); setupDesktop(); } else { $('#sync').textContent = 'Tiến độ lưu trong trình duyệt này'; $('#desk').innerHTML = '<span class="muted">Mở trang này trong ứng dụng Claude trên máy tính để cài và nhận thông báo.</span>'; }
}
init();
}
