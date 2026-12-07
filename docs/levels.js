// Bài tương tác kiểu "làm trước, hiểu sau": mỗi cấp độ là vài thẻ, kéo mô phỏng rồi trả lời, có phản hồi ngay.
(() => {
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NS = 'http://www.w3.org/2000/svg';
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';
function slider(el, label, min, max, step, val, fmt, on){
  const id = 'r' + Math.random().toString(36).slice(2,8);
  const w = document.createElement('label'); w.className = 'sl'; w.htmlFor = id;
  w.innerHTML = `<span>${esc(label)} <b></b></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}">`;
  const inp = w.querySelector('input'), b = w.querySelector('b');
  const up = () => { b.textContent = fmt(+inp.value); on(+inp.value); };
  inp.addEventListener('input', up); el.appendChild(w); up(); return inp;
}
function svgEl(el, w, h, cls='sim'){ const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('class', cls); el.appendChild(s); return s; }

// ---------- widgets ----------
const W = {};
W.lif = (el, o={}) => {
  const st = {I: o.I ?? 1.0, spikes: 0};
  const s = svgEl(el, 560, 220); s.setAttribute('role','img');
  const draw = () => {
    const tau = 20, R = 10, th = 15, dt = .25, T = 200; let v = 0, ref = 0, pts = [], sp = [];
    for (let t = 0; t <= T; t += dt){ if (ref > 0){ ref -= dt; v = 0; } else { v += dt * (-v + R*st.I) / tau; if (v >= th){ sp.push(t); v = 0; ref = 2; } } pts.push([t, v]); }
    st.spikes = sp.length;
    const X = t => 30 + t*2.6, Y = v => 180 - v*7;
    let d = pts.map((p,k) => (k?'L':'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
    s.innerHTML = `<line x1="30" x2="550" y1="${Y(th)}" y2="${Y(th)}" stroke="${css('--warn')}" stroke-dasharray="6 5"/><text x="552" y="${Y(th)-6}" text-anchor="end" class="lb" fill="${css('--warn')}">ngưỡng</text>
      <line x1="30" x2="550" y1="180" y2="180" stroke="${css('--line')}"/><text x="30" y="205" class="lb">0 ms</text><text x="550" y="205" text-anchor="end" class="lb">200 ms</text>
      <path d="${d}" fill="none" stroke="${css('--red')}" stroke-width="2.5" stroke-linejoin="round"/>
      ${sp.map(t => `<line x1="${X(t)}" x2="${X(t)}" y1="${Y(th)}" y2="18" stroke="#f5a524" stroke-width="3" stroke-linecap="round"/>`).join('')}
      <text x="40" y="22" class="big2">${sp.length} xung</text>`;
    s.setAttribute('aria-label', `Điện thế màng trong 200 ms, ${sp.length} xung`);
  };
  slider(el, 'Dòng điện bơm vào I (nA)', 0, 4, .05, st.I, v => v.toFixed(2), v => { st.I = v; draw(); });
  return {get: () => st};
};
W.nernst = (el, o={}) => {
  const st = {out: o.out ?? 20, inn: o.inn ?? 20, E: 0};
  const s = svgEl(el, 560, 200);
  const rnd = (n, x0, x1, seed) => { let a = seed, r = () => (a = (a*9301+49297)%233280)/233280; return Array.from({length:n}, () => [x0 + r()*(x1-x0), 20 + r()*160]); };
  const draw = () => {
    st.E = 61.5 * Math.log10(st.out / st.inn);
    const o1 = rnd(Math.round(st.out/3), 20, 250, 7), i1 = rnd(Math.round(st.inn/3), 310, 540, 3);
    s.innerHTML = `<rect x="0" y="0" width="275" height="200" fill="${css('--bg')}"/><rect x="285" y="0" width="275" height="200" fill="color-mix(in srgb, ${css('--red')} 8%, transparent)"/>
      <rect x="275" y="0" width="10" height="200" fill="${css('--ink')}" opacity=".7"/>
      <text x="12" y="194" class="lb">ngoài tế bào</text><text x="548" y="194" text-anchor="end" class="lb">trong tế bào</text>
      ${o1.concat(i1).map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#f5a524" stroke="${css('--ink')}" stroke-width="1"/>`).join('')}
      <rect x="190" y="70" width="180" height="56" rx="12" fill="${css('--paper')}" stroke="${css('--ink')}" stroke-width="2"/><text x="280" y="106" text-anchor="middle" class="big2">E = ${st.E.toFixed(0)} mV</text>`;
  };
  slider(el, 'K⁺ ngoài tế bào (mM)', 1, 160, 1, st.out, v => v, v => { st.out = v; draw(); });
  slider(el, 'K⁺ trong tế bào (mM)', 1, 160, 1, st.inn, v => v, v => { st.inn = v; draw(); });
  return {get: () => st};
};
W.bayes = (el, o={}) => {
  const st = {base: o.base ?? 1, post: 0}, sens = .9, fp = .09;
  const s = svgEl(el, 560, 250);
  const draw = () => {
    const N = 1000, sick = Math.round(N*st.base/100), tp = Math.round(sick*sens), fpos = Math.round((N-sick)*fp);
    st.post = tp / (tp + fpos);
    let dots = '';
    for (let k = 0; k < N; k++){
      const x = 14 + (k % 50) * 10.6, y = 14 + Math.floor(k/50) * 9.6;
      const isSick = k < sick, pos = isSick ? k < tp : (k - sick) < fpos;
      dots += `<circle cx="${x}" cy="${y}" r="3.6" fill="${isSick ? css('--warn') : css('--line')}" ${pos ? `stroke="${css('--ink')}" stroke-width="1.6"` : ''}/>`;
    }
    s.innerHTML = dots + `<text x="14" y="214" class="lb">● đỏ = bị bệnh (${sick}/1000) · có viền = xét nghiệm dương tính (${tp + fpos})</text><text x="14" y="240" class="big2">P(bệnh | dương tính) = ${tp} / ${tp + fpos} ≈ ${(100*st.post).toFixed(0)}%</text>`;
  };
  slider(el, 'Tỉ lệ người mắc bệnh trong dân số (%)', .5, 30, .5, st.base, v => v + '%', v => { st.base = v; draw(); });
  return {get: () => st};
};
W.perc = (el, o={}) => {
  const st = {a: o.a ?? 20, b: o.b ?? 0, wrong: 0};
  const P = [[-2,1.5,1],[-1.2,2.4,1],[-.5,1.1,1],[-2.4,.2,1],[.3,2.6,1],[-1.6,-.4,1],[1.6,-1,-1],[2.2,.4,-1],[.9,-2,-1],[2.6,-1.8,-1],[.2,-.9,-1],[1.4,1.1,-1]];
  const s = svgEl(el, 400, 300);
  const draw = () => {
    const th = st.a * Math.PI/180, nx = Math.cos(th), ny = Math.sin(th);
    const X = x => 200 + x*55, Y = y => 150 - y*55;
    let wr = 0;
    const pts = P.map(([x,y,c]) => { const side = nx*x + ny*y - st.b > 0 ? 1 : -1, ok = side === c; if (!ok) wr++;
      return c > 0 ? `<circle cx="${X(x)}" cy="${Y(y)}" r="9" fill="${css('--red')}" ${ok?'':`stroke="${css('--warn')}" stroke-width="4"`}/>` : `<rect x="${X(x)-8}" y="${Y(y)-8}" width="16" height="16" rx="3" fill="#f5a524" ${ok?'':`stroke="${css('--warn')}" stroke-width="4"`}/>`; });
    st.wrong = wr;
    const px = nx*st.b, py = ny*st.b, dx = -ny*6, dy = nx*6;
    s.innerHTML = `<rect width="400" height="300" fill="${css('--bg')}" rx="10"/>
      <line x1="${X(px-dx)}" y1="${Y(py-dy)}" x2="${X(px+dx)}" y2="${Y(py+dy)}" stroke="${css('--ink')}" stroke-width="3"/>
      <line x1="${X(px)}" y1="${Y(py)}" x2="${X(px+nx*.8)}" y2="${Y(py+ny*.8)}" stroke="${css('--ink')}" stroke-width="2" marker-end="url(#ar)"/>
      <defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="${css('--ink')}"/></marker></defs>
      ${pts.join('')}<text x="12" y="24" class="big2">${wr} điểm bị phân sai</text>`;
  };
  slider(el, 'Góc của vector trọng số w', -180, 180, 1, st.a, v => v + '°', v => { st.a = v; draw(); });
  slider(el, 'Độ lệch b', -2, 2, .05, st.b, v => v.toFixed(2), v => { st.b = v; draw(); });
  return {get: () => st};
};
W.gd = (el, o={}) => {
  const st = {lr: o.lr ?? .05, w: -3, path: []};
  const s = svgEl(el, 560, 240);
  const f = w => (w-3)*(w-3);
  const draw = () => {
    let w = -3; st.path = [w]; for (let k = 0; k < 10; k++){ w = w - st.lr * 2*(w-3); st.path.push(w); }
    st.w = w;
    const X = w => 280 + (w-3)*38, Y = y => 210 - y*4.6;
    let c = ''; for (let x = -4; x <= 10; x += .1) c += (c?'L':'M') + X(x).toFixed(1) + ' ' + Math.max(-40, Y(f(x))).toFixed(1);
    const vis = st.path.filter(p => Math.abs(p-3) < 8);
    s.innerHTML = `<path d="${c}" fill="none" stroke="${css('--line')}" stroke-width="3"/><line x1="${X(3)}" x2="${X(3)}" y1="205" y2="215" stroke="${css('--ok')}" stroke-width="3"/><text x="${X(3)}" y="232" text-anchor="middle" class="lb">w = 3 (đáy)</text>
      <path d="${vis.map((p,k) => (k?'L':'M') + X(p).toFixed(1) + ' ' + Y(f(p)).toFixed(1)).join('')}" fill="none" stroke="${css('--red')}" stroke-width="1.5" stroke-dasharray="4 3"/>
      ${vis.map((p,k) => `<circle cx="${X(p)}" cy="${Y(f(p))}" r="${k===vis.length-1?7:4.5}" fill="${k===vis.length-1?'#f5a524':css('--red')}"/>`).join('')}
      <text x="14" y="24" class="big2">Sau 10 bước: w = ${Math.abs(st.w) > 999 ? 'bay mất' : st.w.toFixed(2)}</text>`;
  };
  slider(el, 'Tốc độ học η', .01, 1.1, .01, st.lr, v => v.toFixed(2), v => { st.lr = v; draw(); });
  return {get: () => st};
};
W.numgame = (el, o={}) => {
  const H = [['Số chẵn', n => n%2===0], ['Lũy thừa của 2', n => [1,2,4,8,16,32,64].includes(n)], ['Chia hết cho 4', n => n%4===0], ['Số tận cùng là 6', n => n%10===6], ['Số từ 10 đến 30', n => n>=10&&n<=30]];
  const sizes = H.map(h => { let c = 0; for (let n = 1; n <= 100; n++) if (h[1](n)) c++; return c; });
  const ALL = [16, 8, 2, 64, 6, 36, 24, 12], st = {ex: new Set(o.ex || [16]), top: ''};
  const box = document.createElement('div'); el.appendChild(box);
  const draw = () => {
    const ex = [...st.ex];
    const L = H.map((h, k) => ex.every(n => h[1](n)) ? Math.pow(1/sizes[k], ex.length) : 0), Z = L.reduce((a,b)=>a+b,0) || 1;
    const post = L.map(l => l/Z); st.top = H[post.indexOf(Math.max(...post))][0];
    box.innerHTML = `<p class="lb" style="margin:0 0 6px">Bấm để thêm/bớt ví dụ. Các ví dụ được rút ngẫu nhiên từ một khái niệm bí ẩn trong 1..100.</p>
      <div class="chips">${ALL.map(n => `<button type="button" class="nchip" aria-pressed="${st.ex.has(n)}" data-n="${n}">${n}</button>`).join('')}</div>
      <div class="bars">${H.map((h,k) => `<div class="brow"><span>${esc(h[0])} <small>(${sizes[k]} số)</small></span><i><b style="width:${(100*post[k]).toFixed(1)}%"></b></i><em>${(100*post[k]).toFixed(0)}%</em></div>`).join('')}</div>`;
    box.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const n = +b.dataset.n; if (st.ex.has(n)) { if (st.ex.size > 1) st.ex.delete(n); } else st.ex.add(n); draw(); });
  };
  draw(); return {get: () => ({...st, n: st.ex.size, ex: [...st.ex]})};
};
W.ml = (el, o={}) => {
  const st = {len: 160, set: false};
  const s = svgEl(el, 560, 200);
  const draw = () => {
    const L = 200, x0 = 180;
    const head = (x, y, dx) => `<path d="M${x} ${y}l${dx} -18M${x} ${y}l${dx} 18" stroke="${css('--ink')}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    s.innerHTML = `<line x1="${x0}" x2="${x0+L}" y1="60" y2="60" stroke="${css('--ink')}" stroke-width="3"/>${head(x0,60,-22)}${head(x0+L,60,22)}
      <line x1="${x0}" x2="${x0+st.len}" y1="150" y2="150" stroke="${css('--red')}" stroke-width="3"/>${head(x0,150,22)}${head(x0+st.len,150,-22)}
      ${st.set ? `<line x1="${x0+L}" x2="${x0+L}" y1="30" y2="180" stroke="${css('--ok')}" stroke-dasharray="5 4" stroke-width="2.5"/>` : ''}`;
  };
  slider(el, 'Độ dài đoạn dưới', 120, 280, 1, st.len, v => '', v => { st.len = v; st.set = false; draw(); });
  return {get: () => st, reveal: () => { st.set = true; draw(); }};
};

// ---------- levels ----------
const L = [
 {id:'lif', ch:'Võng mạc · Neuron là gì', t:'Làm một neuron phát xung', c:'9.40', cards:[
  {k:'learn', w:'lif', o:{I:1.0}, txt:'Một neuron giống chiếc xô bị thủng: dòng điện đổ vào làm điện thế màng tăng, còn rò rỉ thì kéo nó xuống. Kéo thanh trượt và xem điều gì xảy ra.'},
  {k:'task', w:'lif', o:{I:.5}, txt:'Hãy làm cho neuron phát từ 4 đến 6 xung trong 200 ms.', ok: s => s.spikes >= 4 && s.spikes <= 6, good:'Chuẩn. Mỗi lần điện thế chạm ngưỡng, neuron phát một xung rồi bị đặt lại về 0.', bad: s => s.spikes < 4 ? `Mới ${s.spikes} xung. Tăng dòng điện thêm chút.` : `${s.spikes} xung là nhiều quá. Giảm dòng điện một chút.`},
  {k:'mcq', w:'lif', o:{I:1.2}, txt:'Với dòng 1,2 nA, neuron không bao giờ phát xung dù chờ bao lâu. Vì sao?', opts:['Điện thế dừng lại ở mức cân bằng nằm dưới ngưỡng, vì rò rỉ bằng đúng dòng đổ vào','Neuron cần nghỉ sau mỗi lần nhận dòng','Dòng điện thay đổi quá nhanh'], a:0, why:'Ở trạng thái ổn định, V = I·R = 12 mV, thấp hơn ngưỡng 15 mV. Phải có I > 1,5 nA thì neuron mới phát xung. Đó gọi là dòng ngưỡng (rheobase).'},
  {k:'mcq', w:'lif', o:{I:2}, txt:'Neuron đang phát xung ở 2 nA. Nếu tăng lên 4 nA, tần số phát xung sẽ thế nào? Thử trên mô phỏng trước khi chọn.', opts:['Tăng, nhưng không đúng gấp đôi','Tăng đúng gấp đôi','Giảm đi','Giữ nguyên'], a:0, why:'Tần số tăng theo dòng nhưng không tuyến tính. Đường cong tần số theo dòng (đường cong f–I) là thứ bạn sẽ tự vẽ trong 9.40 PS2.'},
  {k:'learn', txt:'Bạn vừa chơi với mô hình leaky integrate-and-fire, mô hình neuron đơn giản và nổi tiếng nhất. Trong lộ trình, bạn sẽ tự code nó bằng Python (file ps2_lif_hh.py).'}]},
 {id:'nernst', ch:'Võng mạc · Neuron là gì', t:'Pin bên trong mỗi tế bào', c:'9.40', cards:[
  {k:'learn', w:'nernst', o:{out:20, inn:20}, txt:'Ion K⁺ ở trong và ngoài tế bào với nồng độ khác nhau. Sự chênh lệch đó tạo ra một điện áp, giống một cục pin nhỏ. Thử thay đổi nồng độ hai bên.'},
  {k:'mcq', w:'nernst', o:{out:50, inn:50}, txt:'Khi nồng độ K⁺ trong và ngoài bằng nhau, điện thế cân bằng E bằng bao nhiêu?', opts:['0 mV','−70 mV','+60 mV'], a:0, why:'E = 61,5 · log₁₀(ngoài/trong). Hai bên bằng nhau thì log(1) = 0.'},
  {k:'task', w:'nernst', o:{out:20, inn:20}, txt:'Một neuron thật có khoảng 5 mM K⁺ bên ngoài. Hãy chỉnh để E ≈ −90 mV (sai số 5 mV).', ok: s => Math.abs(s.E + 90) <= 5, good:'Đúng vậy: bên trong tế bào giàu K⁺ hơn bên ngoài khoảng 30 lần. Đây là lý do màng tế bào lúc nghỉ mang điện âm.', bad: s => `Đang là ${s.E.toFixed(0)} mV. Muốn âm hơn, K⁺ bên trong phải nhiều hơn bên ngoài.`},
  {k:'mcq', w:'nernst', o:{out:5, inn:140}, txt:'Nếu K⁺ ngoài tế bào tăng lên (ví dụ khi thận suy), E_K sẽ…', opts:['Bớt âm hơn, tế bào dễ bị kích thích hơn','Âm hơn','Không đổi'], a:0, why:'Tăng tử số trong log làm E tăng về phía 0. Đây là lý do tăng kali máu nguy hiểm cho tim.'}]},
 {id:'bayes', ch:'Hồi hải mã · Xác suất', t:'Xét nghiệm dương tính có đáng sợ?', c:'6.431x', cards:[
  {k:'learn', w:'bayes', o:{base:1}, txt:'Một xét nghiệm phát hiện đúng 90% người bệnh, nhưng báo nhầm 9% người khỏe. Mỗi chấm là một người trong 1000 người.'},
  {k:'mcq', w:'bayes', o:{base:1}, txt:'Bệnh hiếm (1% dân số). Bạn xét nghiệm dương tính. Xác suất bạn thật sự bị bệnh gần nhất với số nào?', opts:['Khoảng 9%','Khoảng 90%','Khoảng 50%','Khoảng 1%'], a:0, why:'Có 9 người bệnh dương tính, nhưng tới 89 người khỏe cũng dương tính. 9/98 ≈ 9%. Đây là định lý Bayes: tỉ lệ nền quyết định rất nhiều.'},
  {k:'task', w:'bayes', o:{base:1}, txt:'Tìm tỉ lệ bệnh nhỏ nhất để một kết quả dương tính có nghĩa là "nhiều khả năng bị bệnh" (trên 50%).', ok: s => s.post > .5 && s.base <= 12, good:'Khoảng 9–10%. Bác sĩ chỉ định xét nghiệm cho nhóm nguy cơ cao chính vì lý do này.', bad: s => s.post <= .5 ? `Mới ${(100*s.post).toFixed(0)}%. Tăng tỉ lệ nền lên.` : 'Đúng là trên 50%, nhưng hãy tìm mức nhỏ nhất có thể.'}]},
 {id:'perc', ch:'Đồi thị · Học máy đầu tiên', t:'Dạy máy chia đôi thế giới', c:'6.034', cards:[
  {k:'learn', w:'perc', o:{a:20, b:0}, txt:'Một perceptron nhìn mỗi điểm và hỏi: điểm nằm phía nào của đường thẳng? Mũi tên là vector trọng số w, chỉ về phía "tròn đỏ".'},
  {k:'task', w:'perc', o:{a:20, b:0}, txt:'Xoay và dịch đường thẳng để không còn điểm nào bị phân sai.', ok: s => s.wrong === 0, good:'Bạn vừa làm bằng tay việc thuật toán perceptron tự làm: chỉnh w và b cho tới khi không còn lỗi.', bad: s => `Còn ${s.wrong} điểm sai (có viền đỏ). Thử xoay góc về phía trên bên trái.`},
  {k:'mcq', txt:'Nếu điểm đỏ nằm ở góc trên-trái và dưới-phải, điểm vàng ở hai góc còn lại (kiểu XOR), một perceptron…', opts:['Không thể chia đúng hết, vì không có đường thẳng nào làm được','Chia được nếu chỉnh đủ lâu','Chia được nếu tăng độ lệch b'], a:0, why:'Đây là bài toán XOR nổi tiếng. Cần nhiều lớp neuron (mạng nhiều lớp) mới giải được, và đó là lý do deep learning ra đời.'}]},
 {id:'gd', ch:'Vỏ não trước trán · Học máy', t:'Lăn xuống đáy thung lũng', c:'6.86x', cards:[
  {k:'learn', w:'gd', o:{lr:.05}, txt:'Máy học bằng cách bước từng bước xuống dốc của hàm lỗi. Tốc độ học η quyết định mỗi bước dài bao nhiêu. Đáy nằm ở w = 3.'},
  {k:'task', w:'gd', o:{lr:.05}, txt:'Chọn η để sau 10 bước, w nằm sát đáy (sai số dưới 0,05).', ok: s => Math.abs(s.w - 3) < .05, good:'Chuẩn. Bước quá ngắn thì chậm, bước vừa thì tới nơi nhanh.', bad: s => Math.abs(s.w-3) > 50 ? 'Bước quá dài, điểm bay ra ngoài. Giảm η.' : s.lr > .5 ? 'Bước hơi dài, điểm nhảy qua lại quanh đáy. Giảm η một chút.' : 'Chưa tới đáy. Thử η lớn hơn.'},
  {k:'mcq', w:'gd', o:{lr:1.05}, txt:'Với η = 1,05, điều gì xảy ra?', opts:['Nhảy qua lại hai bên đáy và ngày càng xa hơn (phân kỳ)','Hội tụ chậm','Dừng ngay tại đáy'], a:0, why:'Mỗi bước vượt quá đáy một đoạn còn dài hơn trước. Khi huấn luyện mạng neuron mà lỗi tăng vọt, thường là do tốc độ học quá lớn.'}]},
 {id:'num', ch:'Vỏ não liên hợp · Nhận thức Bayes', t:'Đoán khái niệm từ vài ví dụ', c:'9.66J', cards:[
  {k:'learn', w:'numgame', o:{ex:[16]}, txt:'Mình nghĩ tới một khái niệm về các số từ 1 đến 100, và cho bạn ví dụ: 16. Khái niệm đó là gì? Thanh ngang là niềm tin theo kiểu Bayes.'},
  {k:'task', w:'numgame', o:{ex:[16]}, txt:'Thêm ví dụ sao cho "Lũy thừa của 2" chiếm ưu thế rõ ràng.', ok: s => s.top === 'Lũy thừa của 2' && s.n >= 3, good:'Chỉ ba bốn ví dụ là đủ để bạn chắc chắn. Con người học khái niệm nhanh như vậy đấy.', bad: () => 'Thử chọn thêm 8, 2, 64.'},
  {k:'mcq', w:'numgame', o:{ex:[16,8,2,64]}, txt:'"Số chẵn" vẫn đúng với mọi ví dụ 16, 8, 2, 64. Vì sao nó thua?', opts:['Nó rộng hơn nhiều, nên khó có chuyện bốn ví dụ ngẫu nhiên đều rơi đúng vào lũy thừa của 2','Vì số chẵn không chứa 64','Vì máy chọn ngẫu nhiên'], a:0, why:'Đó là nguyên lý kích thước (size principle) của Tenenbaum, giảng ở MIT 9.66J: giả thuyết hẹp mà vẫn khớp dữ liệu thì đáng tin hơn.'}]},
 {id:'ml', ch:'Vỏ não liên hợp · Tri giác', t:'Mắt bạn bị lừa bao nhiêu?', c:'9.35', cards:[
  {k:'task', w:'ml', txt:'Kéo cho đoạn đỏ phía dưới trông dài bằng đoạn đen phía trên, rồi bấm Kiểm tra.', ok: () => true, after: (s, api) => api.reveal && api.reveal(), good: s => `Đường xanh là độ dài thật. Bạn đã chỉnh đoạn dưới ${s.len > 200 ? 'dài hơn' : 'ngắn hơn'} ${(Math.abs(s.len-200)/2).toFixed(0)}%. Đa số người chỉnh đoạn dưới dài hơn khoảng 10–30%, vì hai đầu mũi tên làm nó trông ngắn lại.`},
  {k:'mcq', txt:'Độ dài mà bạn thấy hai đoạn bằng nhau, trong tâm lý vật lý gọi là gì?', opts:['Điểm cân bằng chủ quan (PSE)','Ngưỡng tuyệt đối','Tốc độ học'], a:0, why:'Chạy thí nghiệm nhiều lần rồi khớp hàm tâm trắc (psychometric function) để tìm PSE. Bạn sẽ làm việc này trong lab 9.35 và file psychometric_fit.py.'}]},
];

// ---------- mascot ----------
const mascot = (mood='happy', size=72) => `<svg class="mascot" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
  <g stroke="#1d1b3f" stroke-width="5" stroke-linecap="round" fill="none"><path d="M30 30L14 14M22 26L8 30M70 30l16-16M78 26l14 4M50 78v16M50 94l-10 4M50 94l10 4"/></g>
  <circle cx="50" cy="52" r="30" fill="#f5a524" stroke="#1d1b3f" stroke-width="5"/>
  ${mood === 'sad' ? '<path d="M38 50h6M56 50h6" stroke="#1d1b3f" stroke-width="5" stroke-linecap="round"/><path d="M40 66q10-7 20 0" stroke="#1d1b3f" stroke-width="4.5" fill="none" stroke-linecap="round"/>'
   : '<circle cx="41" cy="48" r="4.6" fill="#1d1b3f"/><circle cx="59" cy="48" r="4.6" fill="#1d1b3f"/>' + (mood === 'wow' ? '<ellipse cx="50" cy="64" rx="6" ry="7" fill="#1d1b3f"/>' : '<path d="M39 60q11 10 22 0" stroke="#1d1b3f" stroke-width="4.5" fill="none" stroke-linecap="round"/>')}
  <circle cx="34" cy="58" r="4" fill="#ff7a45" opacity=".55"/><circle cx="66" cy="58" r="4" fill="#ff7a45" opacity=".55"/></svg>`;

// ---------- player ----------
function play(root, id, {onDone, onExit, compact} = {}){
  const lv = L.find(x => x.id === id); let k = 0, api = null, tries = 0, wrongs = 0;
  const show = () => {
    const c = lv.cards[k]; tries = 0;
    root.innerHTML = `<div class="player">
      <div class="phead"><div class="pbar" role="progressbar" aria-valuemin="0" aria-valuemax="${lv.cards.length}" aria-valuenow="${k}"><i style="width:${100*k/lv.cards.length}%"></i></div>${onExit ? '<button class="pclose" aria-label="Đóng bài">✕</button>' : ''}</div>
      <p class="pch">${esc(lv.t)} · thẻ ${k+1}/${lv.cards.length}</p>
      <p class="ptxt">${esc(c.txt)}</p>
      <div class="pw"></div>
      ${c.k === 'mcq' ? `<div class="popts" role="radiogroup">${c.opts.map((o,j) => `<button type="button" role="radio" aria-checked="false" data-j="${j}">${esc(o)}</button>`).join('')}</div>` : ''}
      <div class="pfb" aria-live="polite"></div>
      <div class="pact"><button class="primary pgo">${c.k === 'learn' ? (k === lv.cards.length-1 ? 'Hoàn thành' : 'Tiếp tục') : 'Kiểm tra'}</button></div></div>`;
    const pw = root.querySelector('.pw'); api = c.w ? W[c.w](pw, c.o || {}) : null;
    const x = root.querySelector('.pclose'); if (x) x.onclick = onExit;
    let pick = null;
    root.querySelectorAll('.popts button').forEach(b => b.onclick = () => { pick = +b.dataset.j; root.querySelectorAll('.popts button').forEach(z => z.setAttribute('aria-checked', z === b)); root.querySelector('.pfb').innerHTML = ''; root.querySelector('.pfb').className = 'pfb'; });
    const go = root.querySelector('.pgo');
    go.onclick = () => {
      if (go.dataset.next) { next(); return; }
      if (c.k === 'learn') { next(); return; }
      const fb = root.querySelector('.pfb');
      let ok, msg;
      if (c.k === 'mcq') { if (pick === null) { fb.className = 'pfb hint'; fb.innerHTML = 'Chọn một đáp án trước đã.'; return; } ok = pick === c.a; msg = ok ? c.why : (tries ? c.why : 'Chưa đúng. Nghĩ lại một chút, hoặc thử trên mô phỏng.'); }
      else { const s = api.get(); ok = c.ok(s); if (ok && c.after) c.after(s, api); msg = ok ? (typeof c.good === 'function' ? c.good(s) : c.good) : c.bad(s); }
      tries++;
      if (!ok) wrongs++;
      fb.className = 'pfb ' + (ok ? 'yes' : 'no');
      fb.innerHTML = `${mascot(ok ? 'happy' : 'sad', 54)}<div><b>${ok ? ['Chính xác!','Tuyệt!','Chuẩn luôn!'][k % 3] : 'Chưa đúng'}</b><p>${esc(msg)}</p></div>`;
      if (ok || (c.k === 'mcq' && tries >= 2)) {
        if (c.k === 'mcq') root.querySelectorAll('.popts button').forEach(b => { b.disabled = true; if (+b.dataset.j === c.a) b.classList.add('right'); else if (+b.dataset.j === pick) b.classList.add('wrong'); });
        go.textContent = k === lv.cards.length-1 ? 'Hoàn thành' : 'Tiếp tục'; go.dataset.next = 1;
      } else go.textContent = 'Thử lại';
      go.focus();
    };
  };
  const next = () => { k++; if (k < lv.cards.length) show(); else onDone && onDone({id, wrongs, stars: wrongs === 0 ? 3 : wrongs <= 2 ? 2 : 1}); };
  show();
}
window.Levels = {list: L, play, mascot};
})();
