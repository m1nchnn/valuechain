/* 거시·심리 탭. 원본: 볼트 _system/tools/valuechain_macro.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   data/macro.json(macro.py가 FRED로 만든다): 미 국채 수익률 곡선, 장단기 금리차, 지표별 5년 중 위치.
   valuechain.js가 탭을 열 때 Macro.mount(칸)를 부른다. */
(function(){
"use strict";
const VER = ((document.currentScript || {}).src || "").split("?v=")[1] || "";
const st = {el:null, data:null, err:"", sp:0};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const num = (v, nd) => v == null ? "—" : v.toLocaleString("ko-KR", {minimumFractionDigits:nd, maximumFractionDigits:nd});
const md = d => d.slice(2).replace(/-/g, ".");

function load(){
  if(st.data || st.err) return Promise.resolve();
  return fetch("data/macro.json?v=" + VER).then(r => { if(!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { st.data = d; }).catch(e => { st.err = "거시 데이터를 불러오지 못했습니다: " + e.message; });
}
function curve(c){
  const W = 560, H = 250, PL = 44, PR = 16, PT = 16, PB = 28, all = c.rows.flatMap(r => r[2]);
  let lo = Math.floor(Math.min(...all) * 2) / 2 - .25, hi = Math.ceil(Math.max(...all) * 2) / 2 + .25;
  const X = i => PL + i / (c.tenors.length - 1) * (W - PL - PR), Y = v => PT + (hi - v) / (hi - lo) * (H - PT - PB);
  let g = "";
  for(let v = Math.ceil(lo * 2) / 2; v <= hi; v += .5) g += `<line x1="${PL}" x2="${W - PR}" y1="${Y(v)}" y2="${Y(v)}" class="fm-grid"/><text x="${PL - 6}" y="${Y(v) + 3}" text-anchor="end" class="fm-tick">${v.toFixed(1)}%</text>`;
  c.tenors.forEach((t, i) => g += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" class="fm-tick">${t}</text>`);
  const cls = ["mc-now", "mc-m1", "mc-y1"];
  c.rows.slice().reverse().forEach((r, k) => { const j = c.rows.length - 1 - k;
    g += `<path d="${r[2].map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1)).join("")}" class="mc-line ${cls[j]}"/>`
      + r[2].map((v, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${j ? 2.5 : 3.5}" class="mc-dot ${cls[j]}"><title>${r[0]} ${c.tenors[i]} ${v.toFixed(2)}%</title></circle>`).join("")
      + (j ? "" : r[2].map((v, i) => `<text x="${X(i)}" y="${Y(v) - 8}" text-anchor="middle" class="mc-val">${v.toFixed(2)}</text>`).join("")); });
  return `<svg class="fm-svg cp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="미 국채 수익률 곡선">${g}</svg>
    <div class="mc-leg">${c.rows.map((r, j) => `<span><i class="${cls[j]}"></i>${r[0]} · ${md(r[1])}</span>`).join("")}</div>`;
}
function spreadChart(s){
  const W = 560, H = 210, PL = 44, PR = 16, PT = 14, PB = 24, v = s.s.map(r => r[1]);
  let lo = Math.min(0, ...v), hi = Math.max(0, ...v); const pad = (hi - lo) * .1 || .1; lo -= pad; hi += pad;
  const X = i => PL + i / (s.s.length - 1) * (W - PL - PR), Y = x => PT + (hi - x) / (hi - lo) * (H - PT - PB);
  let g = `<line x1="${PL}" x2="${W - PR}" y1="${Y(0)}" y2="${Y(0)}" class="fm-axis"/><text x="${PL - 6}" y="${Y(0) + 3}" text-anchor="end" class="fm-tick">0</text>`;
  [lo + pad, hi - pad].forEach(x => { if(Math.abs(x) > .05) g += `<text x="${PL - 6}" y="${Y(x) + 3}" text-anchor="end" class="fm-tick">${x > 0 ? "+" : ""}${x.toFixed(2)}</text>`; });
  let last = "";
  s.s.forEach((r, i) => { const q = r[0].slice(0, 4) + Math.floor((+r[0].slice(5, 7) - 1) / 3); if(q !== last && i) g += `<text x="${X(i)}" y="${H - 7}" text-anchor="middle" class="fm-tick">${r[0].slice(2, 7).replace("-", ".")}</text>`; last = q; });
  const d = s.s.map((r, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(r[1]).toFixed(1)).join("");
  return `<svg class="fm-svg cp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(s.name)} 흐름"><path d="${d}L${X(s.s.length - 1)} ${Y(0)}L${X(0)} ${Y(0)}Z" class="mc-area"/><path d="${d}" class="mc-line mc-now"/>${g}</svg>`;
}
function gauge(g){
  const w = 150, h = 34, a = g.s, lo = Math.min(...a), hi = Math.max(...a), sp = (hi - lo) || 1;
  const pts = a.map((v, i) => (i / (a.length - 1) * w).toFixed(1) + "," + (h - 2 - (v - lo) / sp * (h - 4)).toFixed(1)).join(" ");
  const zone = g.pos >= 90 ? "5년 고점 근처" : g.pos >= 70 ? "높은 편" : g.pos > 30 ? "평균대" : g.pos > 10 ? "낮은 편" : "5년 저점 근처";
  const read = g.pos >= 70 ? g.hi_txt : g.pos <= 30 ? g.lo_txt : "";
  const d = (v, l) => v == null ? "" : `${l} ${num(v, g.nd)}`;
  return `<div class="mc-g"><div class="mc-gt"><b>${esc(g.name)}</b><span>${md(g.date)}</span></div>
    <div class="mc-gv"><b>${num(g.v, g.nd)}${g.unit ? `<small>${esc(g.unit)}</small>` : ""}</b><svg viewBox="0 0 ${w} ${h}" class="mc-sp" aria-hidden="true"><polyline points="${pts}"/></svg></div>
    <div class="mc-bar"><i style="left:${g.pos}%"></i></div>
    <div class="mc-gp"><b>${g.pos}%</b> · ${zone}${read ? ` · ${esc(read)}` : ""}</div>
    <div class="mc-gs">최저 ${num(g.lo[1], g.nd)}(${md(g.lo[0])}) · 최고 ${num(g.hi[1], g.nd)}(${md(g.hi[0])})<br>${d(g.m1, "한 달 전")}${g.y1 != null ? " · " + d(g.y1, "1년 전") : ""}</div></div>`;
}
function draw(){
  const el = st.el; if(!el || !el.isConnected) return;
  if(st.err){ el.innerHTML = `<p class="fm-hint">${esc(st.err)}</p>`; return; }
  if(!st.data){ el.innerHTML = `<p class="fm-hint">거시 데이터를 불러오는 중…</p>`; return; }
  const D = st.data, c = D.curve, now = c.rows[0][2], m1 = c.rows[1][2], bp = (a, b) => Math.round((a - b) * 100), s = D.spread[st.sp];
  const i2 = c.tenors.indexOf("2년"), i10 = c.tenors.indexOf("10년"), d2 = bp(now[i2], m1[i2]), d10 = bp(now[i10], m1[i10]), ds = d10 - d2;
  const w = v => v > 0 ? `${v}bp 올랐` : v < 0 ? `${-v}bp 내렸` : "그대로였";
  el.innerHTML = `<div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">지금 어디쯤인가</h4><span class="fm-mut">지난 5년 중 현재 값의 위치 · 100%면 5년 중 가장 높음</span></div>
      <div class="mc-grid">${D.gauges.map(gauge).join("")}</div></div>
    <div class="mc-two"><div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">미 국채 수익률 곡선</h4><span class="fm-mut">${md(c.date)} 기준</span></div>${curve(c)}
      <p class="fm-hint">한 달 전보다 2년물은 ${w(d2)}고 10년물은 ${w(d10)}습니다. 그래서 10년 − 2년 금리차는 ${ds > 0 ? ds + "bp 벌어졌" : ds < 0 ? -ds + "bp 좁아졌" : "그대로였"}습니다.</p></div>
    <div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">장단기 금리차</h4><span class="tr-span">${D.spread.map((x, i) => `<button class="chip${st.sp === i ? " on" : ""}" data-mcs="${i}">${esc(x.name)}</button>`).join("")}</span></div>
      <div class="mc-sv"><b style="color:${s.last < 0 ? "var(--blue)" : "var(--text)"}">${s.last > 0 ? "+" : ""}${s.last.toFixed(2)}%p</b><span>${s.last < 0 ? "역전" : "정상"} · 한 달 전 ${s.m1 > 0 ? "+" : ""}${s.m1.toFixed(2)}%p · 최근 2년</span></div>${spreadChart(s)}
      <p class="fm-hint">금리차가 0 아래(역전)로 내려가면 경기 둔화 신호로 읽습니다.</p></div></div>
    ${st.funds || ""}
    <p class="fm-hint">자료: FRED(세인트루이스 연은). 미국 장 마감 다음 날 반영되고 지표마다 기준일이 다를 수 있습니다. 하이일드 스프레드는 ICE BofA 지수, 달러 지수는 연준의 광의 지수입니다. ${esc(D.built)} 수집.</p>`;
}
document.addEventListener("click", e => {
  if(!st.el || !st.el.contains(e.target)) return;
  const x = e.target.closest("[data-mcs]"); if(x){ st.sp = +x.dataset.mcs; draw(); }
});
window.Macro = {mount(el){ st.el = el; draw(); load().then(draw); if(window.Flows) Flows.funds().then(h => { st.funds = h; draw(); }); }};
})();
