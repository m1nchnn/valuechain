/* 수급 지도 탭. 원본: 볼트 _system/tools/valuechain_flowmap.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   data/flowmap.json(flowmap.py가 만든다)을 받아 그린다. valuechain.js가 탭을 열 때 Flowmap.mount(칸, D)를 부른다.
   화면 셋: 지도(묶음별 강도×수급) · 고객사 선행(강한 고객사에 납품하는데 뒤처진 공급사) · 특이 종목(신고가·급등·거래대금 급증).
   다른 탭에서는 Flowmap.decorate(칸, D, 중심 회사)가 회사 이름 옆에 수급 점을, 공급망 탭 가운데에 수급 줄을 붙인다. */
(function(){
"use strict";
const W = 860, H = 540, PL = 46, PR = 18, PT = 38, PB = 34;
const QUAD = {
  strong_in:  ["강하고 수급 더 붙음", "var(--green)"],
  weak_in:    ["약한데 수급 더 붙음", "var(--cyan)"],
  strong_out: ["강한데 수급 덜 붙음", "var(--orange)"],
  weak_out:   ["약하고 수급 덜 붙음", "var(--muted)"],
};
const QDESC = {strong_in:"주도: 시장보다 강하고 돈도 더 붙음", weak_in:"바닥 신호: 시장보다 약한데 돈은 더 붙음", strong_out:"과열 주의: 시장보다 강한데 돈은 덜 붙음", weak_out:"소외: 시장보다 약하고 돈도 덜 붙음"};
const SIG = {"신고가":"var(--red)", "급등":"var(--red)", "신저가":"var(--blue)", "급락":"var(--blue)"};
const VER = ((document.currentScript || {}).src || "").split("?v=")[1] || "";  // 옛 데이터 파일을 쓰지 않게 주소에 붙인다
const st = {data:null, err:"", sel:null, day:null, timer:null, sort:"x", help:false, semi:"all", el:null, D:null, view:"map", lead:null, odd:"all"};
const LEAD = {rs:10, gap:15}, VOL = 3;   // 고객사 선행: 고객사 강도 하한·공급사와의 격차(%p). 특이 종목: 거래대금 배수
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const sg = (v, d=1) => v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(d);
const cls = v => v == null || v === 0 ? "" : v > 0 ? "fm-up" : "fm-dn";
const won = m => m >= 10000 ? (m/10000).toFixed(1) + "조" : m.toLocaleString("ko-KR") + "억";

// 종목 값: flowmap.json의 stocks[회사] 배열을 이름 붙여 꺼낸다
const SF = ["m","r5","r20","r60","rs","f","v","up","sig"], sc = new Map();
function S(n){
  if(sc.has(n)) return sc.get(n);
  const a = st.data && st.data.stocks && st.data.stocks[n], o = a ? Object.fromEntries(SF.map((k, i) => [k, a[i]])) : null;
  if(st.data) sc.set(n, o);
  return o;
}
const quadOf = s => ((s.rs || 0) >= 0 ? "strong" : "weak") + ((s.f || 0) >= 0 ? "_in" : "_out");
const sigB = g => g ? ` <span class="fm-sig" style="color:${SIG[g]};border-color:${SIG[g]}">${g}</span>` : "";
const coL = n => `<span class="fm-co" data-c="${esc(n)}" title="공급망 보기">${esc(n)}</span>`;
const pct = v => `<td class="num ${cls(v)}">${sg(v)}%</td>`;

function load(){
  if(st.data || st.err) return Promise.resolve();
  return fetch("data/flowmap.json?v=" + VER).then(r => { if(!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { st.data = d; }).catch(e => { st.err = "수급 지도 데이터를 불러오지 못했습니다: " + e.message; });
}

function themes(){ return st.data.themes.filter(t => st.semi === "all" || t.grp === st.semi); }

function scale(){
  // 축 범위: 보이는 묶음의 지금 위치와 3일 꼬리가 들어가게 잡는다(0은 항상 포함). 재생 중 밖으로 나간 점은 가장자리에 붙인다
  let x0 = -5, x1 = 5, y0 = -5, y1 = 5;
  for(const t of themes()) for(const [x, y] of t.hist.slice(-4)){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  // 혼자 멀리 튄 묶음 하나 때문에 나머지가 한곳에 뭉치지 않게, 범위는 95번째 백분위의 1.8배까지만 잡는다(넘는 점은 가장자리에 붙고 값은 표에 그대로 나온다)
  const lim = k => { const v = themes().map(t => Math.abs(t.hist[t.hist.length - 1][k])).sort((p, q) => p - q); return Math.max(8, (v[Math.floor((v.length - 1) * 0.95)] || 0) * 1.8); };
  const lx = lim(0), ly = lim(1); x0 = Math.max(x0, -lx); x1 = Math.min(x1, lx); y0 = Math.max(y0, -ly); y1 = Math.min(y1, ly);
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
  const w = text.length * 12 + 2, h = 14;
  const tries = [[px + r + 4, py - 6, "start"], [px - r - 4 - w, py - 6, "end"], [px - w / 2, py - r - 16, "middle"], [px - w / 2, py + r + 3, "middle"],
    [px + r + 2, py - r - 12, "start"], [px + r + 2, py + r - 2, "start"], [px - r - 2 - w, py - r - 12, "end"], [px - r - 2 - w, py + r - 2, "end"]];
  for(const [x, y, anchor] of tries){
    if(x < PL + 2 || x + w > W - PR - 2 || y < PT + 2 || y + h > H - PB - 2) continue;
    if(boxes.some(b => x < b[0] + b[2] && b[0] < x + w && y < b[1] + b[3] && b[1] < y + h)) continue;
    boxes.push([x, y, w, h]);
    return {x: anchor === "start" ? x : anchor === "end" ? x + w : x + w / 2, y: y + 10, anchor};
  }
  return {x: px + r + 4, y: py + 4, anchor: "start", hid: true};  // 빈 자리가 없으면 이름표를 숨긴다(고르면 보인다)
}

function chart(){
  const s = scale(), d = st.data, di = st.day == null ? d.dates.length - 1 : st.day;
  const cx = s.X(0), cy = s.Y(0);
  const qn = {}, qt = q => `${QUAD[q][0]} (${qn[q] || 0})`;
  for(const t of themes()){ const [x, y] = t.hist[di], q = (x >= 0 ? "strong" : "weak") + (y >= 0 ? "_in" : "_out"); qn[q] = (qn[q] || 0) + 1; }
  let g = `<rect x="${PL}" y="${PT}" width="${W-PL-PR}" height="${H-PT-PB}" class="fm-plot"/>`;
  for(const v of s.tx) g += `<line x1="${s.X(v)}" x2="${s.X(v)}" y1="${PT}" y2="${H-PB}" class="fm-grid"/><text x="${s.X(v)}" y="${H-PB+14}" class="fm-tick" text-anchor="middle">${sg(v,0)}</text>`;
  for(const v of s.ty) g += `<line y1="${s.Y(v)}" y2="${s.Y(v)}" x1="${PL}" x2="${W-PR}" class="fm-grid"/><text y="${s.Y(v)+4}" x="${PL-6}" class="fm-tick" text-anchor="end">${sg(v,0)}</text>`;
  g += [["strong_in", cx, PT, W-PR-cx, cy-PT], ["weak_in", PL, PT, cx-PL, cy-PT], ["strong_out", cx, cy, W-PR-cx, H-PB-cy], ["weak_out", PL, cy, cx-PL, H-PB-cy]]
    .map(([q, x, y, w, h]) => `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" class="fm-qbg" style="fill:${QUAD[q][1]}"/>`).join("");
  g += `<line x1="${cx}" x2="${cx}" y1="${PT}" y2="${H-PB}" class="fm-axis"/><line y1="${cy}" y2="${cy}" x1="${PL}" x2="${W-PR}" class="fm-axis"/>`;
  g += `<text x="${W-PR-2}" y="${PT-12}" text-anchor="end" class="fm-q" style="fill:${QUAD.strong_in[1]}">${qt("strong_in")}</text>`
     + `<text x="${PL+2}" y="${PT-12}" class="fm-q" style="fill:${QUAD.weak_in[1]}">${qt("weak_in")}</text>`
     + `<text x="${W-PR-8}" y="${H-PB-10}" text-anchor="end" class="fm-q" style="fill:${QUAD.strong_out[1]}">${qt("strong_out")}</text>`
     + `<text x="${PL+8}" y="${H-PB-10}" class="fm-q" style="fill:${QUAD.weak_out[1]}">${qt("weak_out")}</text>`;
  g += `<text x="${(PL+W-PR)/2}" y="${H-4}" text-anchor="middle" class="fm-axl">60거래일 강도(%p, 삼성전자·SK하이닉스 뺀 코스피 대비) →</text>`
     + `<text transform="translate(11 ${(PT+H-PB)/2}) rotate(-90)" text-anchor="middle" class="fm-axl">20거래일 수급(시장 평균 대비) →</text>`;
  const list = themes().slice().sort((a, b) => b.size - a.size);  // 큰 원을 먼저 그려 작은 원이 가려지지 않게
  let marks = "", labels = "";
  const boxes = [[W - PR - 190, H - PB - 28, 190, 28], [PL, H - PB - 28, 190, 28]];  // 사분면 이름 자리
  const pos = t => { const [x, y] = t.hist[di]; return [s.X(x), s.Y(y), Math.max(4, Math.min(list.length > 30 ? 15 : 26, (list.length > 30 ? 3 : 5) + Math.sqrt(t.size) * (list.length > 30 ? 6 : 9)))]; };
  for(const t of list){ const [a, b, r] = pos(t); boxes.push([a - r, b - r, 2 * r, 2 * r]); }  // 원 위에는 이름표를 놓지 않는다
  for(const t of list){
    const [x, y] = t.hist[di], px = s.X(x), py = s.Y(y);
    const q = (x >= 0 ? "strong" : "weak") + (y >= 0 ? "_in" : "_out"), col = QUAD[q][1];
    const r = pos(t)[2];
    const on = st.sel === t.id, dim = st.sel && !on;
    const from = on ? 0 : Math.max(0, di - 3);   // 평소엔 3일 꼬리, 고른 묶음은 20일 궤적
    const pts = t.hist.slice(from, di + 1).map(([a, b]) => s.X(a).toFixed(1) + "," + s.Y(b).toFixed(1)).join(" ");
    marks += `<g class="fm-b${dim ? " dim" : ""}${on ? " on" : ""}" data-fm="${esc(t.id)}" tabindex="0" role="button" aria-label="${esc(t.id)} 강도 ${sg(x)} 수급 ${sg(y)}"><title>${esc(t.id)} · 강도 ${sg(x)} · 수급 ${sg(y)}</title>`
      + `<polyline points="${pts}" style="stroke:${col}" class="fm-trail"/>`
      + (t.sig && di === d.dates.length - 1 ? `<circle cx="${px}" cy="${py}" r="${r+3.5}" class="fm-ring" style="stroke:${SIG[t.sig]}"/>` : "")
      + `<circle cx="${px}" cy="${py}" r="${r}" style="fill:${col}" class="fm-dot"/><circle cx="${px}" cy="${py}" r="${Math.max(r, 12)}" class="fm-hit"/></g>`;
    const lb = place(boxes, px, py, r, t.id);
    labels += `<text x="${lb.x.toFixed(1)}" y="${lb.y.toFixed(1)}" text-anchor="${lb.anchor}" class="fm-lb${dim ? " dim" : ""}${on ? " on" : ""}${lb.hid && !on ? " hid" : ""}">${esc(t.id)}</text>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" class="fm-svg" role="img" aria-label="수급 지도: 묶음별 시장 대비 강도와 수급">${g}${marks}${labels}</svg>`;
}

function table(){
  const key = st.sort, rows = themes().slice().sort((a, b) => key === "id" ? a.id.localeCompare(b.id, "ko") : b[key] - a[key]);
  const th = (k, l, t) => `<th class="num sortable" data-fms="${k}" title="${t}">${l}${st.sort === k ? " ↓" : ""}</th>`;
  return `<table class="fm-t"><thead><tr><th>묶음</th><th>위치</th>${th("x","강도","60거래일 수익률 − 삼성전자·SK하이닉스를 뺀 코스피 수익률(%p)")}${th("y","수급","20거래일 오른 날·내린 날 거래대금 차이를 1년 평균 거래대금으로 나눈 뒤 시장 전체 값을 뺀 것")}${th("size","거래대금","최근 5거래일 평균 ÷ 1년 평균")}${th("breadth","20일선 위","20일 이동평균 위에 있는 종목 비율")}${th("r5","5일","묶음 5거래일 수익률")}${th("r20","20일","묶음 20거래일 수익률")}<th class="num">종목</th></tr></thead><tbody>`
    + rows.map(t => `<tr class="fm-row${st.sel === t.id ? " on" : ""}" data-fm="${esc(t.id)}"><td><b>${esc(t.id)}</b>${t.sig ? ` <span class="fm-sig" style="color:${SIG[t.sig]};border-color:${SIG[t.sig]}">${t.sig}</span>` : ""}</td>`
      + `<td><span class="fm-qp" style="color:${QUAD[t.quad][1]}">${QUAD[t.quad][0]}</span></td><td class="num">${sg(t.x)}</td><td class="num">${sg(t.y)}</td><td class="num">${t.size.toFixed(2)}배</td><td class="num">${t.breadth}%</td>`
      + `<td class="num ${cls(t.r5)}">${sg(t.r5)}%</td><td class="num ${cls(t.r20)}">${sg(t.r20)}%</td><td class="num">${t.n}</td></tr>`).join("") + `</tbody></table>`;
}

function detail(){
  const t = st.data.themes.find(t => t.id === st.sel);
  if(!t) return `<p class="fm-hint">원이나 표의 줄을 누르면 그 묶음의 20일 궤적과 구성 종목이 나옵니다.</p>`;
  const a = t.hist[0], move = `20일 전 (${sg(a[0])}, ${sg(a[1])}) → 지금 (${sg(t.x)}, ${sg(t.y)})`;
  return `<div class="fm-dh"><b>${esc(t.id)}</b><span class="fm-qd" style="background:${QUAD[t.quad][1]}"></span>${QUAD[t.quad][0]}`
    + `<span class="fm-meta">종목 ${t.n}개 · 하루 거래대금 ${won(t.tv)} · 20일선 위 ${t.breadth}% · ${move}</span>`
    + `<button class="chip" data-fmplay="1">${st.timer ? "■ 멈춤" : "▶ 20일 궤적 재생"}</button><button class="chip" data-fm="">닫기</button></div>`
    + `<table class="fm-t cards"><thead><tr><th>종목</th><th class="num">시총</th><th class="num">1일</th><th class="num">5일</th><th class="num">20일</th><th class="num">60일</th><th class="num" title="60거래일 수익률 − 삼성전자·SK하이닉스를 뺀 코스피 수익률(%p)">강도</th><th class="num" title="최근 5거래일 평균 ÷ 1년 평균">거래대금</th><th>20일선</th></tr></thead><tbody>`
    + t.stocks.map(s => `<tr><td><span class="fm-co" data-c="${esc(s.n)}" title="공급망 보기">${esc(s.n)}</span> <span class="fm-code">${s.c}</span></td><td class="num" data-l="시총">${won(s.m)}</td>`
      + ["r1","r5","r20","r60"].map((k, i) => `<td class="num ${cls(s[k])}" data-l="${["1일","5일","20일","60일"][i]}">${sg(s[k])}%</td>`).join("")
      + `<td class="num" data-l="강도">${sg(s.rs)}</td><td class="num" data-l="거래대금">${s.v == null ? "—" : s.v.toFixed(2) + "배"}</td><td data-l="20일선">${s.up ? "위" : '<span class="fm-mut">아래</span>'}</td></tr>`).join("")
    + `</tbody></table>`;
}

// 고객사 선행: 강하고 수급 붙는 상장 고객사 → 그 회사에 납품하는데 강도가 뒤처진 상장 공급사
let leadCache = null;
function leads(){
  if(leadCache) return leadCache;
  const out = {};
  for(const r of st.D.rows){
    if(r.type === "간접") continue;
    const c = S(r.c), s = S(r.s);
    if(!c || !s || c.rs == null || s.rs == null || c.f == null || !(c.rs >= LEAD.rs && c.f > 0)) continue;
    const o = out[r.c] || (out[r.c] = {n:r.c, c, all:new Set(), sup:{}});
    o.all.add(r.s);
    if(c.rs - s.rs >= LEAD.gap && !o.sup[r.s]) o.sup[r.s] = {r, s, gap:c.rs - s.rs, on:(s.f || 0) > 0};
  }
  leadCache = Object.values(out).map(o => ({...o, sup:Object.values(o.sup)})).filter(o => o.sup.length).sort((a, b) => b.c.m - a.c.m);   // 큰 고객사부터
  return leadCache;
}

function leadView(){
  const L = leads();
  const sub = o => { const xv = x => x.r.xb === "매출 비중" ? x.r.xv || 0 : 0;
    const rows = o.sup.slice().sort((a, b) => b.on - a.on || xv(b) - xv(a) || b.gap - a.gap);
    return `<tr class="fm-subrow"><td colspan="9"><table class="fm-t fm-sub"><thead><tr><th>공급사</th><th>품목</th><th>노출</th><th class="num" title="60거래일 수익률 − 삼성전자·SK하이닉스를 뺀 코스피 수익률(%p)">강도</th><th class="num" title="고객사 강도 − 공급사 강도">격차</th><th class="num">수급</th><th class="num">5일</th><th class="num">20일</th><th class="num">거래대금</th><th>상태</th></tr></thead><tbody>`
      + rows.map(x => `<tr><td>${coL(x.r.s)}${sigB(x.s.sig)}${x.r.stage ? ` <span class="fm-mut">${esc(x.r.stage)}</span>` : ""}</td><td class="fm-item">${esc(x.r.noitem ? "품목 미확인" : x.r.item)}</td><td class="fm-mut">${esc(x.r.xt || "")}</td>`
        + `<td class="num">${sg(x.s.rs)}</td><td class="num">${x.gap.toFixed(1)}</td><td class="num">${sg(x.s.f)}</td>${pct(x.s.r5)}${pct(x.s.r20)}<td class="num">${x.s.v == null ? "—" : x.s.v.toFixed(2) + "배"}</td>`
        + `<td>${x.on ? `<span style="color:var(--cyan)">수급 더 붙는 중</span>` : '<span class="fm-mut">아직 조용</span>'}</td></tr>`).join("") + `</tbody></table></td></tr>`; };
  return `<p class="fm-hint">고객사가 먼저 강해졌는데(60거래일 강도 +${LEAD.rs}%p 이상, 수급이 시장 평균보다 더 붙음) 그 회사에 납품하는 상장 공급사는 강도가 ${LEAD.gap}%p 넘게 뒤처진 관계입니다. 고객사 줄을 누르면 공급사가 나옵니다(시총 큰 고객사부터). 기준값은 임의로 잡았고, 뒤처진 데는 이유가 있을 수 있어 후보 목록으로만 씁니다.</p>`
    + (L.length ? `<table class="fm-t"><thead><tr><th>고객사</th><th class="num">시총</th><th class="num" title="60거래일 수익률 − 삼성전자·SK하이닉스를 뺀 코스피 수익률(%p)">강도</th><th class="num">수급</th><th class="num">5일</th><th class="num">20일</th><th class="num">60일</th><th class="num" title="뒤처진 공급사 / 관계표의 상장 공급사">뒤처진 공급사</th><th class="num" title="뒤처진 공급사 중 수급이 시장 평균보다 더 붙은 곳">수급 더 붙는 곳</th></tr></thead><tbody>`
      + L.map(o => `<tr class="fm-row${st.lead === o.n ? " on" : ""}" data-fml="${esc(o.n)}"><td><b>${esc(o.n)}</b>${sigB(o.c.sig)}</td><td class="num">${won(o.c.m)}</td><td class="num">${sg(o.c.rs)}</td><td class="num">${sg(o.c.f)}</td>${pct(o.c.r5)}${pct(o.c.r20)}${pct(o.c.r60)}`
        + `<td class="num">${o.sup.length} / ${o.all.size}</td><td class="num">${o.sup.filter(x => x.on).length}</td></tr>` + (st.lead === o.n ? sub(o) : "")).join("") + `</tbody></table>`
      : `<p class="fm-hint">지금 기준에 맞는 관계가 없습니다.</p>`);
}

// 특이 종목: 관계표 상장사 중 신호가 붙었거나 거래대금이 평소의 VOL배 이상인 종목. 옆에 누구에게 납품하는지 붙인다
function oddView(){
  const cust = {};
  for(const r of st.D.rows) if(!r.stage) (cust[r.s] || (cust[r.s] = new Set())).add(r.c);
  const mcap = n => (st.D.nodes[n] || {}).mcap || 0;
  const kind = s => s.sig === "신고가" || s.sig === "급등" ? "hi" : s.sig ? "lo" : "";
  let rows = Object.keys(st.data.stocks).map(n => [n, S(n)]).filter(([, s]) => s.sig || (s.v || 0) >= VOL);
  const cnt = {all:rows.length, hi:0, lo:0, vol:0};
  for(const [, s] of rows){ if(kind(s)) cnt[kind(s)]++; if((s.v || 0) >= VOL) cnt.vol++; }
  rows = rows.filter(([, s]) => st.odd === "all" || (st.odd === "vol" ? (s.v || 0) >= VOL : kind(s) === st.odd)).sort((a, b) => (b[1].v || 0) - (a[1].v || 0));
  return `<div class="fm-head">` + [["all","전체"],["hi","신고가·급등"],["vol",`거래대금 ${VOL}배 이상`],["lo","신저가·급락"]].map(([k, l]) => `<button class="chip${st.odd === k ? " on" : ""}" data-fmo="${k}">${l} ${cnt[k]}</button>`).join("") + `</div>`
    + `<p class="fm-hint">관계표에 있는 상장사 중 5거래일 안에 1년 신고가·신저가를 찍었거나, 5거래일 수익률이 코스피보다 15%p 이상 벌어졌거나, 최근 5거래일 거래대금이 1년 평균의 ${VOL}배 이상인 종목입니다. 거래대금 배수가 큰 순서입니다.</p>`
    + `<table class="fm-t"><thead><tr><th>종목</th><th class="num">시총</th><th class="num">5일</th><th class="num">20일</th><th class="num" title="60거래일 수익률 − 삼성전자·SK하이닉스를 뺀 코스피 수익률(%p)">강도</th><th class="num">수급</th><th class="num" title="최근 5거래일 평균 ÷ 1년 평균">거래대금</th><th>주요 고객사(시총순)</th></tr></thead><tbody>`
    + rows.map(([n, s]) => { const cs = [...(cust[n] || [])].sort((a, b) => mcap(b) - mcap(a));
        return `<tr><td>${coL(n)}${sigB(s.sig)}</td><td class="num">${won(s.m)}</td>${pct(s.r5)}${pct(s.r20)}<td class="num">${sg(s.rs)}</td><td class="num">${sg(s.f)}</td><td class="num">${s.v == null ? "—" : s.v.toFixed(2) + "배"}</td>`
          + `<td class="fm-item">${cs.slice(0, 3).map(coL).join(" · ")}${cs.length > 3 ? ` <span class="fm-mut">외 ${cs.length - 3}</span>` : ""}</td></tr>`; }).join("") + `</tbody></table>`;
}

function draw(){
  const el = st.el; if(!el || !el.isConnected) return;
  if(st.err){ el.innerHTML = `<p class="fm-hint">${esc(st.err)}</p>`; return; }
  if(!st.data){ el.innerHTML = `<p class="fm-hint">수급 지도를 불러오는 중…</p>`; return; }
  const d = st.data, di = st.day == null ? d.dates.length - 1 : st.day, cnt = {};
  for(const t of themes()) cnt[t.quad] = (cnt[t.quad] || 0) + 1;
  const views = "";  // 화면 전환은 사이트 메뉴가 한다(홈 = 지도, 발굴 = 고객사 선행·특이 종목)
  if(st.view !== "map" && d.stocks && st.D){
    el.innerHTML = `<div class="fm-head"><span class="fm-ttl">${st.view === "lead" ? "고객사 선행" : "특이 종목"}</span>${views}<span class="fm-meta">${d.date} 종가 기준 · 관계표 상장사 ${Object.keys(d.stocks).length}개 · 코스피 60일 ${sg(d.kospi.r60)}% (삼성전자·SK하이닉스 빼면 ${sg(d.base.r60)}%) · 20일 ${sg(d.kospi.r20)}%</span></div>`
      + (st.view === "lead" ? leadView() : oddView());
    return;
  }
  el.innerHTML = `<div class="fm-head"><span class="fm-ttl">수급 지도</span>${views}`
    + `<span class="fm-meta">${d.date} 종가 기준 · 묶음 ${themes().length}개 · 코스피 60일 ${sg(d.kospi.r60)}% (삼성전자·SK하이닉스 빼면 ${sg(d.base.r60)}%) · 20일 ${sg(d.kospi.r20)}%</span>`
    + [["all","전체"], ...[...new Set(d.themes.map(t => t.grp))].map(g => [g, g])].map(([k, l]) => `<button class="chip${st.semi === k ? " on" : ""}" data-fmf="${k}">${l}</button>`).join("")
    + `<button class="chip${st.help ? " on" : ""}" data-fmhelp="1">? 읽는 법</button>`
    + (di < d.dates.length - 1 ? `<span class="fm-day">${d.dates[di]}</span>` : "") + `</div>`
    + (st.help ? `<div class="fm-help"><b>묶음</b> 밸류체인 관계표에서 그 산업·공정에 납품하는 상장사를 모은 것입니다(한 회사가 여러 묶음에 들어갈 수 있음). 수익률은 시가총액 가중이고 한 종목 비중은 15%까지만 잡습니다.<br>`
      + `<b>가로</b> 최근 60거래일 수익률이 삼성전자·SK하이닉스를 뺀 코스피(지금 ${sg(d.base.r60)}%)보다 얼마나 높은가(%p). 두 종목이 코스피 시총의 절반 가까이를 차지해, 지수를 그대로 쓰면 두 종목이 움직이는 대로 모든 테마가 한쪽에 몰립니다. 오른쪽이라도 주가가 오른 것은 아닐 수 있습니다.<br>`
      + `<b>세로</b> 최근 20거래일 동안 오른 날 거래대금에서 내린 날 거래대금을 뺀 값을 1년 평균 거래대금으로 나누고, 전 종목을 합쳐 같은 식으로 낸 시장 값(지금 ${sg(d.base.flow)})을 뺀 것. 0보다 위면 시장 평균보다 돈이 더 붙었고, 아래면 덜 붙었습니다. 아래쪽이 돈이 빠져나갔다는 뜻은 아닙니다. 외국인·기관 순매수는 아닙니다.<br>`
      + `<b>원 크기</b> 최근 5거래일 거래대금 ÷ 1년 평균. <b>꼬리</b> 최근 3거래일 이동. <b>테두리</b> 5거래일 안에 1년 신고가·신저가, 또는 코스피 대비 8%p 이상 급등·급락.</div>` : "")
    + (() => { const r = themes().slice().sort((a, b) => b.y - a.y), f = t => `<b data-fm="${esc(t.id)}">${esc(t.id)}</b> <span class="${cls(t.y)}">${sg(t.y)}</span>`;
        return `<div class="fm-race"><span>20일 수급(시장 대비) BEST</span>${r.slice(0, 5).map(f).join(" · ")}<span>WORST</span>${r.slice(-5).reverse().map(f).join(" · ")}</div>`; })()
    + `<div class="fm-stage">${chart()}<div class="fm-leg"><i><b></b>원 크기 = 최근 5거래일 거래대금 ÷ 1년 평균</i><i><b class="tl"></b>꼬리 = 최근 3거래일 이동</i><i><b class="rg"></b>신고가·급등</i><i><b class="rg dn"></b>신저가·급락</i></div></div>`
    + summary() + `<div class="fm-detail">${detail()}</div>` + table();
}

// 지도 아래 한 문단: 사분면마다 앞선 묶음 이름을 적는다(누르면 그 묶음을 고른다)
function summary(){
  const by = q => themes().filter(t => t.quad === q), top = (a, k, n) => a.slice().sort((p, r) => r[k] - p[k]).slice(0, n);
  const tc = (t, q) => `<span class="fm-tc" data-fm="${esc(t.id)}" style="--c:${QUAD[q][1]}">${esc(t.id)}</span>`;
  const nm = q => `<b style="--c:${QUAD[q][1]}">${QUAD[q][0]}</b>`;
  const si = by("strong_in"), wi = by("weak_in"), so = by("strong_out"), out = [];
  if(si.length) out.push(`${nm("strong_in")} ${si.length}개 중 강도가 가장 높은 묶음은 ${top(si, "x", 4).map(t => tc(t, "strong_in")).join(" ")}입니다.`);
  if(wi.length) out.push(`${nm("weak_in")} ${wi.length}개 중 수급이 가장 많이 붙은 묶음은 ${top(wi, "y", 4).map(t => tc(t, "weak_in")).join(" ")}입니다.`);
  if(so.length) out.push(`${nm("strong_out")} ${so.length}개 중 강도가 가장 높은 묶음은 ${top(so, "x", 3).map(t => tc(t, "strong_out")).join(" ")}입니다.`);
  return out.length ? `<div class="fm-sum">${out.join(" ")}</div>` : "";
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
  const g = e.target.closest("[data-fmgo]");   // 다른 탭의 수급 줄에서 묶음을 누르면 지도에서 그 묶음을 고른 채로 연다
  if(g){ st.view = "map"; st.semi = "all"; st.sel = g.dataset.fmgo; location.hash = "#/flow"; return; }
  if(!st.el || !st.el.contains(e.target)) return;
  const v = e.target.closest("[data-fmv]"); if(v){ if(st.timer) play(); st.view = v.dataset.fmv; draw(); return; }
  const o = e.target.closest("[data-fmo]"); if(o){ st.odd = o.dataset.fmo; draw(); return; }
  if(e.target.closest("[data-c]")) return;
  const l = e.target.closest("[data-fml]"); if(l){ st.lead = st.lead === l.dataset.fml ? null : l.dataset.fml; draw(); return; }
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

// 다른 탭: 회사 이름 옆에 수급 점(색 = 그 종목의 강도×수급 위치), 공급망 탭 가운데 칸에 수급 줄
function decorate(el, D, center){
  st.D = D;
  load().then(() => {
    if(!st.data || !st.data.stocks || !el.isConnected) return;
    el.querySelectorAll(".co[data-c]").forEach(x => {
      const s = S(x.dataset.c); if(!s || s.rs == null || x.dataset.fmd) return;
      x.dataset.fmd = "1";
      x.insertAdjacentHTML("beforebegin", `<span class="fm-qd fm-mini${s.sig ? " sig" : ""}" style="background:${QUAD[quadOf(s)][1]}" title="${QUAD[quadOf(s)][0]}${s.sig ? " · " + s.sig : ""} · 강도 ${sg(s.rs)} · 수급 ${sg(s.f)} · 20일 ${sg(s.r20)}% (${st.data.date})"></span>`);
    });
    const kv = el.querySelector(".center .kv"), s = center && S(center);
    if(!kv || !s || kv.querySelector(".fm-kv")) return;
    const q = quadOf(s), row = (k, v) => `<div class="fm-kv"><span class="k">${k}</span><span>${v}</span></div>`;
    const sp = v => `<span class="${cls(v)}">${sg(v)}%</span>`;
    const th = st.data.themes.filter(t => t.stocks.some(z => z.n === center));
    kv.insertAdjacentHTML("beforeend",
      row("수급 위치", `<span class="fm-qd" style="background:${QUAD[q][1]}"></span>${QUAD[q][0]}${sigB(s.sig)}`)
      + row("강도 · 수급", `${sg(s.rs)}%p · ${sg(s.f)}`)
      + row("5일 · 20일 · 60일", `${sp(s.r5)} ${sp(s.r20)} ${sp(s.r60)}`)
      + row("거래대금", s.v == null ? "—" : `평소의 ${s.v.toFixed(2)}배`)
      + (th.length ? row("묶음", th.map(t => `<span class="fm-co" data-fmgo="${esc(t.id)}" title="수급 지도에서 보기"><span class="fm-qd" style="background:${QUAD[t.quad][1]}"></span>${esc(t.id)}</span>`).join(" ")) : "")
      + `<div class="fm-kv fm-mut">수급 지도 ${st.data.date} 종가 기준</div>`);
  });
}

// 지도 탭: 노드 이름 앞에 찍을 수급 점(색·설명). 데이터가 아직 없거나 시세가 없는 회사는 null
function dot(n){
  const s = S(n); if(!s || s.rs == null) return null;
  const q = quadOf(s);
  return {col:QUAD[q][1], sig:s.sig, tip:`수급 ${QUAD[q][0]}${s.sig ? " · " + s.sig : ""} · 강도 ${sg(s.rs)} · 수급 ${sg(s.f)} · 20일 ${sg(s.r20)}% (${st.data.date})`};
}

window.Flowmap = {mount(el, D, view){ st.el = el; st.D = D || st.D; if(st.timer && view !== "map") play(); st.view = view || "map"; draw(); load().then(draw); }, decorate, dot, get: () => load().then(() => st.data),
  loaded: () => !!st.data, ready: () => load().then(() => !!(st.data && st.data.stocks))};
})();
