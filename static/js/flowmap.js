/* 수급 지도 탭. 원본: 볼트 _system/tools/valuechain_flowmap.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   data/flowmap.json(flowmap.py가 만든다)을 받아 그린다. valuechain.js가 탭을 열 때 Flowmap.mount(칸, D)를 부른다. */
(function(){
"use strict";
const W = 860, H = 500, PL = 46, PR = 18, PT = 22, PB = 34;
const QUAD = {
  strong_in:  ["강하고 수급 붙음", "var(--green)"],
  weak_in:    ["약한데 수급 붙음", "var(--cyan)"],
  strong_out: ["강한데 수급 빠짐", "var(--amber)"],
  weak_out:   ["약하고 수급 빠짐", "var(--muted)"],
};
const SIG = {"신고가":"var(--red)", "급등":"var(--red)", "신저가":"var(--blue)", "급락":"var(--blue)"};
const VER = ((document.currentScript || {}).src || "").split("?v=")[1] || "";  // 옛 데이터 파일을 쓰지 않게 주소에 붙인다
const st = {data:null, err:"", sel:null, day:null, timer:null, sort:"x", help:false, semi:"all", el:null};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const sg = (v, d=1) => v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(d);
const cls = v => v == null || v === 0 ? "" : v > 0 ? "fm-up" : "fm-dn";
const won = m => m >= 10000 ? (m/10000).toFixed(1) + "조" : m.toLocaleString("ko-KR") + "억";

function load(){
  if(st.data || st.err) return Promise.resolve();
  return fetch("data/flowmap.json?v=" + VER).then(r => { if(!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { st.data = d; }).catch(e => { st.err = "수급 지도 데이터를 불러오지 못했습니다: " + e.message; });
}

function themes(){ return st.data.themes.filter(t => st.semi === "all" || (st.semi === "semi") === t.semi); }

function scale(){
  // 축 범위: 보이는 묶음의 지금 위치와 3일 꼬리가 들어가게 잡는다(0은 항상 포함). 재생 중 밖으로 나간 점은 가장자리에 붙인다
  let x0 = -5, x1 = 5, y0 = -5, y1 = 5;
  for(const t of themes()) for(const [x, y] of t.hist.slice(-4)){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const pad = (a, b) => (b - a) * 0.09;
  const px = pad(x0, x1), py = pad(y0, y1); x0 -= px; x1 += px * 1.6; y0 -= py; y1 += py;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const ticks = (a, b) => { const raw = (b - a) / 6, step = [1, 2, 5, 10, 20, 50, 100].find(s => s >= raw) || 100, out = [];
    for(let v = Math.ceil(a / step) * step; v <= b; v += step) if(v !== 0) out.push(v); return out; };
  return {tx: ticks(x0, x1), ty: ticks(y0, y1),
    X: x => PL + (cl(x, x0, x1) - x0) / (x1 - x0) * (W - PL - PR), Y: y => PT + (y1 - cl(y, y0, y1)) / (y1 - y0) * (H - PT - PB)};
}

// 이름표가 겹치지 않게 오른쪽 → 왼쪽 → 위 → 아래 순서로 빈 자리를 찾는다
function place(boxes, px, py, r, text){
  const w = text.length * 11 + 2, h = 13;
  const tries = [[px + r + 4, py - 6, "start"], [px - r - 4 - w, py - 6, "end"], [px - w / 2, py - r - 16, "middle"], [px - w / 2, py + r + 3, "middle"]];
  for(const [x, y, anchor] of tries){
    if(x < PL + 2 || x + w > W - PR - 2 || y < PT + 2 || y + h > H - PB - 2) continue;
    if(boxes.some(b => x < b[0] + b[2] && b[0] < x + w && y < b[1] + b[3] && b[1] < y + h)) continue;
    boxes.push([x, y, w, h]);
    return {x: anchor === "start" ? x : anchor === "end" ? x + w : x + w / 2, y: y + 10, anchor};
  }
  return {x: px + r + 4, y: py + 4, anchor: "start"};
}

function chart(){
  const s = scale(), d = st.data, di = st.day == null ? d.dates.length - 1 : st.day;
  const cx = s.X(0), cy = s.Y(0);
  let g = `<rect x="${PL}" y="${PT}" width="${W-PL-PR}" height="${H-PT-PB}" class="fm-plot"/>`;
  for(const v of s.tx) g += `<line x1="${s.X(v)}" x2="${s.X(v)}" y1="${PT}" y2="${H-PB}" class="fm-grid"/><text x="${s.X(v)}" y="${H-PB+14}" class="fm-tick" text-anchor="middle">${sg(v,0)}</text>`;
  for(const v of s.ty) g += `<line y1="${s.Y(v)}" y2="${s.Y(v)}" x1="${PL}" x2="${W-PR}" class="fm-grid"/><text y="${s.Y(v)+4}" x="${PL-6}" class="fm-tick" text-anchor="end">${sg(v,0)}</text>`;
  g += `<line x1="${cx}" x2="${cx}" y1="${PT}" y2="${H-PB}" class="fm-axis"/><line y1="${cy}" y2="${cy}" x1="${PL}" x2="${W-PR}" class="fm-axis"/>`;
  g += `<text x="${W-PR-6}" y="${PT+15}" text-anchor="end" class="fm-q" style="fill:${QUAD.strong_in[1]}">${QUAD.strong_in[0]}</text>`
     + `<text x="${PL+6}" y="${PT+15}" class="fm-q" style="fill:${QUAD.weak_in[1]}">${QUAD.weak_in[0]}</text>`
     + `<text x="${W-PR-6}" y="${H-PB-8}" text-anchor="end" class="fm-q" style="fill:${QUAD.strong_out[1]}">${QUAD.strong_out[0]}</text>`
     + `<text x="${PL+6}" y="${H-PB-8}" class="fm-q" style="fill:${QUAD.weak_out[1]}">${QUAD.weak_out[0]}</text>`;
  g += `<text x="${(PL+W-PR)/2}" y="${H-4}" text-anchor="middle" class="fm-axl">60거래일 코스피 대비 강도(%p) →</text>`
     + `<text transform="translate(11 ${(PT+H-PB)/2}) rotate(-90)" text-anchor="middle" class="fm-axl">20거래일 수급 →</text>`;
  const list = themes().slice().sort((a, b) => b.size - a.size);  // 큰 원을 먼저 그려 작은 원이 가려지지 않게
  let marks = "", labels = "";
  const boxes = [[W - PR - 120, PT, 120, 20], [PL, PT, 120, 20], [W - PR - 120, H - PB - 22, 120, 22], [PL, H - PB - 22, 120, 22]];  // 사분면 이름 자리
  const pos = t => { const [x, y] = t.hist[di]; return [s.X(x), s.Y(y), Math.max(5, Math.min(26, 5 + Math.sqrt(t.size) * 9))]; };
  for(const t of list){ const [a, b, r] = pos(t); boxes.push([a - r, b - r, 2 * r, 2 * r]); }  // 원 위에는 이름표를 놓지 않는다
  for(const t of list){
    const [x, y] = t.hist[di], px = s.X(x), py = s.Y(y);
    const q = (x >= 0 ? "strong" : "weak") + (y >= 0 ? "_in" : "_out"), col = QUAD[q][1];
    const r = pos(t)[2];
    const on = st.sel === t.id, dim = st.sel && !on;
    const from = on ? 0 : Math.max(0, di - 3);   // 평소엔 3일 꼬리, 고른 묶음은 20일 궤적
    const pts = t.hist.slice(from, di + 1).map(([a, b]) => s.X(a).toFixed(1) + "," + s.Y(b).toFixed(1)).join(" ");
    marks += `<g class="fm-b${dim ? " dim" : ""}${on ? " on" : ""}" data-fm="${esc(t.id)}" tabindex="0" role="button" aria-label="${esc(t.id)} 강도 ${sg(x)} 수급 ${sg(y)}">`
      + `<polyline points="${pts}" style="stroke:${col}" class="fm-trail"/>`
      + (t.sig && di === d.dates.length - 1 ? `<circle cx="${px}" cy="${py}" r="${r+3.5}" class="fm-ring" style="stroke:${SIG[t.sig]}"/>` : "")
      + `<circle cx="${px}" cy="${py}" r="${r}" style="fill:${col}" class="fm-dot"/><circle cx="${px}" cy="${py}" r="${Math.max(r, 12)}" class="fm-hit"/></g>`;
    const lb = place(boxes, px, py, r, t.id);
    labels += `<text x="${lb.x.toFixed(1)}" y="${lb.y.toFixed(1)}" text-anchor="${lb.anchor}" class="fm-lb${dim ? " dim" : ""}${on ? " on" : ""}">${esc(t.id)}</text>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" class="fm-svg" role="img" aria-label="수급 지도: 묶음별 시장 대비 강도와 수급">${g}${marks}${labels}</svg>`;
}

function table(){
  const key = st.sort, rows = themes().slice().sort((a, b) => key === "id" ? a.id.localeCompare(b.id, "ko") : b[key] - a[key]);
  const th = (k, l, t) => `<th class="num sortable" data-fms="${k}" title="${t}">${l}${st.sort === k ? " ↓" : ""}</th>`;
  return `<table class="fm-t"><thead><tr><th>묶음</th><th>위치</th>${th("x","강도","60거래일 코스피 대비 수익률 차이(%p)")}${th("y","수급","20거래일 오른 날·내린 날 거래대금 차이를 1년 평균 거래대금으로 나눈 값")}${th("size","거래대금","최근 5거래일 평균 ÷ 1년 평균")}${th("breadth","20일선 위","20일 이동평균 위에 있는 종목 비율")}${th("r5","5일","묶음 5거래일 수익률")}${th("r20","20일","묶음 20거래일 수익률")}<th class="num">종목</th></tr></thead><tbody>`
    + rows.map(t => `<tr class="fm-row${st.sel === t.id ? " on" : ""}" data-fm="${esc(t.id)}"><td><b>${esc(t.id)}</b>${t.sig ? ` <span class="fm-sig" style="color:${SIG[t.sig]};border-color:${SIG[t.sig]}">${t.sig}</span>` : ""}</td>`
      + `<td><span class="fm-qd" style="background:${QUAD[t.quad][1]}"></span>${QUAD[t.quad][0]}</td><td class="num">${sg(t.x)}</td><td class="num">${sg(t.y)}</td><td class="num">${t.size.toFixed(2)}배</td><td class="num">${t.breadth}%</td>`
      + `<td class="num ${cls(t.r5)}">${sg(t.r5)}%</td><td class="num ${cls(t.r20)}">${sg(t.r20)}%</td><td class="num">${t.n}</td></tr>`).join("") + `</tbody></table>`;
}

function detail(){
  const t = st.data.themes.find(t => t.id === st.sel);
  if(!t) return `<p class="fm-hint">원이나 표의 줄을 누르면 그 묶음의 20일 궤적과 구성 종목이 나옵니다.</p>`;
  const a = t.hist[0], move = `20일 전 (${sg(a[0])}, ${sg(a[1])}) → 지금 (${sg(t.x)}, ${sg(t.y)})`;
  return `<div class="fm-dh"><b>${esc(t.id)}</b><span class="fm-qd" style="background:${QUAD[t.quad][1]}"></span>${QUAD[t.quad][0]}`
    + `<span class="fm-meta">종목 ${t.n}개 · 하루 거래대금 ${won(t.tv)} · 20일선 위 ${t.breadth}% · ${move}</span>`
    + `<button class="chip" data-fmplay="1">${st.timer ? "■ 멈춤" : "▶ 20일 궤적 재생"}</button><button class="chip" data-fm="">닫기</button></div>`
    + `<table class="fm-t cards"><thead><tr><th>종목</th><th class="num">시총</th><th class="num">1일</th><th class="num">5일</th><th class="num">20일</th><th class="num">60일</th><th class="num" title="60거래일 코스피 대비 수익률 차이(%p)">강도</th><th class="num" title="최근 5거래일 평균 ÷ 1년 평균">거래대금</th><th>20일선</th></tr></thead><tbody>`
    + t.stocks.map(s => `<tr><td><span class="fm-co" data-c="${esc(s.n)}" title="공급망 보기">${esc(s.n)}</span> <span class="fm-code">${s.c}</span></td><td class="num" data-l="시총">${won(s.m)}</td>`
      + ["r1","r5","r20","r60"].map((k, i) => `<td class="num ${cls(s[k])}" data-l="${["1일","5일","20일","60일"][i]}">${sg(s[k])}%</td>`).join("")
      + `<td class="num" data-l="강도">${sg(s.rs)}</td><td class="num" data-l="거래대금">${s.v == null ? "—" : s.v.toFixed(2) + "배"}</td><td data-l="20일선">${s.up ? "위" : '<span class="fm-mut">아래</span>'}</td></tr>`).join("")
    + `</tbody></table>`;
}

function draw(){
  const el = st.el; if(!el || !el.isConnected) return;
  if(st.err){ el.innerHTML = `<p class="fm-hint">${esc(st.err)}</p>`; return; }
  if(!st.data){ el.innerHTML = `<p class="fm-hint">수급 지도를 불러오는 중…</p>`; return; }
  const d = st.data, di = st.day == null ? d.dates.length - 1 : st.day, cnt = {};
  for(const t of themes()) cnt[t.quad] = (cnt[t.quad] || 0) + 1;
  el.innerHTML = `<div class="fm-head"><span class="fm-ttl">수급 지도</span>`
    + `<span class="fm-meta">${d.date} 종가 기준 · 묶음 ${themes().length}개 · 코스피 60일 ${sg(d.kospi.r60)}% · 20일 ${sg(d.kospi.r20)}%</span>`
    + [["all","전체"],["semi","반도체 공정"],["ind","산업"]].map(([k, l]) => `<button class="chip${st.semi === k ? " on" : ""}" data-fmf="${k}">${l}</button>`).join("")
    + `<button class="chip${st.help ? " on" : ""}" data-fmhelp="1">? 읽는 법</button>`
    + (di < d.dates.length - 1 ? `<span class="fm-day">${d.dates[di]}</span>` : "") + `</div>`
    + (st.help ? `<div class="fm-help"><b>묶음</b> 밸류체인 관계표에서 그 산업·공정에 납품하는 상장사를 모은 것입니다(한 회사가 여러 묶음에 들어갈 수 있음). 수익률은 시가총액 가중이고 한 종목 비중은 15%까지만 잡습니다.<br>`
      + `<b>가로</b> 최근 60거래일 수익률이 코스피보다 얼마나 높은가(%p). 오른쪽일수록 주도, 왼쪽일수록 소외.<br>`
      + `<b>세로</b> 최근 20거래일 동안 오른 날 거래대금에서 내린 날 거래대금을 뺀 값을 1년 평균 거래대금으로 나눈 것. 위쪽일수록 오르는 날에 돈이 붙습니다. 외국인·기관 순매수는 아닙니다.<br>`
      + `<b>원 크기</b> 최근 5거래일 거래대금 ÷ 1년 평균. <b>꼬리</b> 최근 3거래일 이동. <b>테두리</b> 5거래일 안에 1년 신고가·신저가, 또는 코스피 대비 8%p 이상 급등·급락.</div>` : "")
    + `<div class="fm-cnt">${Object.keys(QUAD).map(q => `<span><span class="fm-qd" style="background:${QUAD[q][1]}"></span>${QUAD[q][0]} <b>${cnt[q] || 0}</b></span>`).join("")}</div>`
    + chart() + `<div class="fm-detail">${detail()}</div>` + table();
}

function play(){
  if(st.timer){ clearInterval(st.timer); st.timer = null; st.day = null; draw(); return; }
  st.day = 0; draw();
  st.timer = setInterval(() => {
    if(!st.el.isConnected || st.day >= st.data.dates.length - 1){ clearInterval(st.timer); st.timer = null; st.day = null; draw(); return; }
    st.day++; draw();
  }, 350);
}

document.addEventListener("click", e => {
  if(!st.el || !st.el.contains(e.target)) return;
  const f = e.target.closest("[data-fmf]"); if(f){ st.semi = f.dataset.fmf; st.sel = null; draw(); return; }
  if(e.target.closest("[data-fmhelp]")){ st.help = !st.help; draw(); return; }
  if(e.target.closest("[data-fmplay]")){ play(); return; }
  const s = e.target.closest("[data-fms]"); if(s){ st.sort = s.dataset.fms; draw(); return; }
  const b = e.target.closest("[data-fm]"); if(b){ st.sel = st.sel === b.dataset.fm ? null : (b.dataset.fm || null); draw(); }
});
document.addEventListener("keydown", e => {
  if(e.key !== "Enter" || !st.el || !e.target.matches || !e.target.matches(".fm-b")) return;
  st.sel = e.target.dataset.fm; draw();
});

window.Flowmap = {mount(el){ st.el = el; draw(); load().then(draw); }};
})();
