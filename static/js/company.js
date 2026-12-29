/* 종목 페이지 탭. 원본: 볼트 _system/tools/valuechain_company.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   data/company.json(재무·공시·추정치·수출 품목)과 data/prices.json(일별 종가·시총)을 company.py가 만든다.
   종목을 열면 data/co/<종목코드>.json(전체 재무제표·재무비율·밴드·증권사별 목표주가·주주·지분 변동·투자지표·컨센서스 이력·업종 비교)을 그 종목 것만 불러온다.
   valuechain.js가 탭을 열 때 Company.mount(칸, D, 회사)를 부른다. 관계는 D.rows(관계표)에서 바로 읽는다. */
(function(){
"use strict";
const VER = ((document.currentScript || {}).src || "").split("?v=")[1] || "";
const st = {el:null, D:null, name:null, co:null, px:null, err:"", span:250, mode:"q", sec:"sum", dx:{}, byT:null, fsv:"A", fst:"IS", bandk:"per", trk:"op", ivk:"val", cspan:250, cadd:{}, coff:{}, nw:{}};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const col = v => v == null || v === 0 ? "var(--muted)" : v > 0 ? "var(--red)" : "var(--blue)";
const pct = (v, d = 1) => v == null || !isFinite(v) ? "—" : (v > 0 ? "+" : "") + v.toFixed(Math.abs(v) >= 100 ? 0 : d) + "%";
const won = v => v == null ? "—" : Math.round(v).toLocaleString("ko-KR");
const eok = v => { if(v == null) return "—"; const a = Math.abs(v), s = v < 0 ? "-" : ""; return a >= 10000 ? s + (a / 10000).toLocaleString("ko-KR", {maximumFractionDigits: a >= 1e5 ? 1 : 2}) + "조" : s + a.toLocaleString("ko-KR") + "억"; };
const chg = (a, b) => a != null && b > 0 ? (a / b - 1) * 100 : null;
const ymq = ym => ym.slice(2, 4) + "." + ym.slice(4);
const day = d => d.slice(0, 4) + "-" + d.slice(4, 6) + "-" + d.slice(6);

function load(){
  if((st.co && st.px) || st.err) return Promise.resolve();
  const get = f => fetch("data/" + f + "?v=" + VER).then(r => { if(!r.ok) throw new Error(f + " " + r.status); return r.json(); });
  return Promise.all([get("company.json"), get("prices.json")]).then(([c, p]) => { st.co = c; st.px = p; }).catch(e => { st.err = "종목 데이터를 불러오지 못했습니다: " + e.message; });
}
function priceChart(s, dates, tall){
  const W = 860, H = tall ? 372 : 260, PL = 56, PR = 12, PT = 14, PB = 24;
  const pts = s.map((v, i) => [i, v]).filter(p => p[1] != null); if(pts.length < 2) return "";
  let lo = Math.min(...pts.map(p => p[1])), hi = Math.max(...pts.map(p => p[1])); const pad = (hi - lo) * .08 || hi * .05; lo -= pad; hi += pad;
  const X = i => PL + i / (s.length - 1) * (W - PL - PR), Y = v => PT + (hi - v) / (hi - lo) * (H - PT - PB);
  const up = pts[pts.length - 1][1] >= pts[0][1], c = up ? "var(--red)" : "var(--blue)";
  let g = "";
  for(let i = 0; i <= 4; i++){ const v = lo + (hi - lo) * i / 4; g += `<line x1="${PL}" x2="${W - PR}" y1="${Y(v)}" y2="${Y(v)}" class="fm-grid"/><text x="${PL - 6}" y="${Y(v) + 3}" text-anchor="end" class="fm-tick">${won(v)}</text>`; }
  let last = "";
  dates.forEach((d, i) => { const m = d.slice(0, 6); if(m !== last && i){ g += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" class="fm-tick">${d.slice(2, 4)}.${d.slice(4, 6)}</text>`; } last = m; });
  const d = pts.map((p, i) => (i ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join("");
  const e = pts[pts.length - 1];
  return `<svg class="fm-svg cp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="주가"><path d="${d}L${X(e[0]).toFixed(1)} ${H - PB}L${X(pts[0][0]).toFixed(1)} ${H - PB}Z" style="fill:${c};opacity:.07"/><path d="${d}" style="fill:none;stroke:${c};stroke-width:1.8;stroke-linejoin:round"/><circle cx="${X(e[0])}" cy="${Y(e[1])}" r="3.5" style="fill:${c}"/>${g}</svg>`;
}
function barChart(rows, idx, title, sub){
  const W = 420, H = 200, PL = 50, PR = 8, PT = 24, PB = 22, v = rows.map(r => r[idx]);
  if(!v.some(x => x != null)) return "";
  const hi = Math.max(0, ...v.filter(x => x != null)), lo = Math.min(0, ...v.filter(x => x != null)), span = (hi - lo) || 1;
  const Y = x => PT + (hi - x) / span * (H - PT - PB), bw = (W - PL - PR) / rows.length;
  let g = `<line x1="${PL}" x2="${W - PR}" y1="${Y(0)}" y2="${Y(0)}" class="fm-axis"/><text x="${PL - 5}" y="${Y(hi) + 4}" text-anchor="end" class="fm-tick">${eok(hi)}</text>` + (lo < 0 ? `<text x="${PL - 5}" y="${Y(lo)}" text-anchor="end" class="fm-tick">${eok(lo)}</text>` : "");
  rows.forEach((r, i) => { const x = r[idx], cx = PL + i * bw;
    if(x != null){ const y0 = Y(Math.max(x, 0)), h = Math.abs(Y(x) - Y(0)); g += `<rect x="${(cx + bw * .16).toFixed(1)}" y="${y0.toFixed(1)}" width="${(bw * .68).toFixed(1)}" height="${Math.max(h, 1).toFixed(1)}" rx="2" class="cp-bar${x < 0 ? " neg" : ""}${r[4] === "E" ? " est" : i === rows.length - 1 ? " last" : ""}"><title>${ymq(r[0])}${r[4] === "E" ? "E" : ""}  ${eok(x)}원</title></rect>`;
      g += `<text x="${cx + bw / 2}" y="${x < 0 ? (Y(x) + 12).toFixed(1) : (Y(x) - 5).toFixed(1)}" text-anchor="middle" class="cp-val${r[4] === "E" ? " est" : ""}"${rows.length > 8 ? ' style="font-size:9px"' : ""}>${eok(x)}</text>`; }   // 막대마다 값
    g += `<text x="${cx + bw / 2}" y="${H - 7}" text-anchor="middle" class="fm-tick">${ymq(r[0])}${r[4] === "E" ? "E" : ""}</text>`; });
  return `<div><h4 class="tr-h">${title} <span class="fm-mut">${sub}</span></h4><svg class="fm-svg cp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">${g}</svg></div>`;
}
function finTable(rows, all, quarterly){
  const find = ym => all.find(r => r[0] === ym), prev = ym => (+ym.slice(0, 4) - 1) + ym.slice(4);
  const line = (label, f, cls) => `<tr${cls ? ` class="${cls}"` : ""}><th>${label}</th>${rows.map(r => `<td class="num">${f(r)}</td>`).join("")}</tr>`;
  const yoy = i => r => { const p = find(prev(r[0])), v = p ? (p[i] > 0 ? chg(r[i], p[i]) : null) : null; return `<span style="color:${col(v)}">${pct(v)}</span>`; };
  return `<div class="scroll"><table class="cp-t"><thead><tr><th>${quarterly ? "분기(끝 달)" : "연도(끝 달)"}</th>${rows.map(r => `<th class="num">${ymq(r[0])}${r[4] === "E" ? "E" : ""}</th>`).join("")}</tr></thead><tbody>
    ${line("매출", r => eok(r[1]))}${line("전년비", yoy(1), "sub")}${line("영업이익", r => `<span style="color:${r[2] < 0 ? "var(--blue)" : "inherit"}">${eok(r[2])}</span>`)}${line("전년비", yoy(2), "sub")}
    ${line("영업이익률", r => r[1] > 0 && r[2] != null ? (r[2] / r[1] * 100).toFixed(1) + "%" : "—", "sub")}${line("순이익", r => `<span style="color:${r[3] < 0 ? "var(--blue)" : "inherit"}">${eok(r[3])}</span>`)}</tbody></table></div>`;
}
// 상세 파일(data/co/<코드>.json)로 그리는 것들
const amt = (v, b) => v == null ? "—" : b === 3 ? won(v) : Math.abs(v) >= 1000 ? Math.round(v).toLocaleString("ko-KR") : v.toLocaleString("ko-KR", {maximumFractionDigits: 1});
const neg = (v, txt) => v < 0 ? `<span style="color:var(--blue)">${txt}</span>` : txt;
function trendChart(pts, unit){
  // pts: [{t: ms, v, lo, hi, own}] 시간 순. 흐린 띠는 최저~최고, 선은 평균, 네모 점은 날마다 쌓은 값
  const W = 860, H = 250, PL = 62, PR = 14, PT = 14, PB = 24; if(pts.length < 2) return "";
  const all = pts.flatMap(p => [p.v, p.lo, p.hi]).filter(x => x != null); let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * .1 || Math.abs(hi) * .05 || 1, pos = lo >= 0; lo -= pad; hi += pad; if(pos) lo = Math.max(0, lo);
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t, X = t => PL + (t - t0) / ((t1 - t0) || 1) * (W - PL - PR), Y = v => PT + (hi - v) / (hi - lo) * (H - PT - PB);
  let g = "";
  for(let i = 0; i <= 4; i++){ const v = lo + (hi - lo) * i / 4; g += `<line x1="${PL}" x2="${W - PR}" y1="${Y(v)}" y2="${Y(v)}" class="fm-grid"/><text x="${PL - 6}" y="${Y(v) + 3}" text-anchor="end" class="fm-tick">${unit === "원" ? won(v) : eok(Math.round(v))}</text>`; }
  let last = "";
  pts.forEach(p => { const d = new Date(p.t), m = d.getUTCFullYear() + "." + d.getUTCMonth(); if(m !== last && !p.own){ g += `<text x="${X(p.t)}" y="${H - 8}" text-anchor="middle" class="fm-tick">${String(d.getUTCFullYear()).slice(2)}.${String(d.getUTCMonth() + 1).padStart(2, "0")}</text>`; } last = m; });
  const band = pts.filter(p => p.lo != null && p.hi != null);
  const area = band.length > 1 ? `<path d="${band.map((p, i) => (i ? "L" : "M") + X(p.t).toFixed(1) + " " + Y(p.hi).toFixed(1)).join("")}${band.slice().reverse().map(p => "L" + X(p.t).toFixed(1) + " " + Y(p.lo).toFixed(1)).join("")}Z" style="fill:var(--amber);opacity:.1"/>` : "";
  const line = pts.filter(p => p.v != null), d = line.map((p, i) => (i ? "L" : "M") + X(p.t).toFixed(1) + " " + Y(p.v).toFixed(1)).join("");
  const dots = line.map(p => `<circle cx="${X(p.t).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="${p.own ? 2.6 : 3.2}" style="fill:${p.own ? "var(--yellow)" : "var(--amber)"}"><title>${new Date(p.t).toISOString().slice(0, 10)}  ${unit === "원" ? won(p.v) + "원" : eok(p.v) + "원"}${p.lo != null ? `  (최저 ${unit === "원" ? won(p.lo) : eok(p.lo)} ~ 최고 ${unit === "원" ? won(p.hi) : eok(p.hi)})` : ""}</title></circle>`).join("");
  return `<svg class="fm-svg cp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="컨센서스 추이">${g}${area}<path d="${d}" style="fill:none;stroke:var(--amber);stroke-width:1.8;stroke-linejoin:round"/>${dots}</svg>`;
}
const CMPC = ["var(--red)", "var(--blue)", "var(--green)", "var(--orange)", "#8b5cf6", "#0891b2", "#be185d", "#65a30d"];
function cmpChart(L, dates){
  // L: [{n, s(종가 배열), c(색), me}] → 첫날을 0%로 맞춘 수익률 선
  const W = 860, H = 340, PL = 50, PR = 14, PT = 14, PB = 24, n = dates.length;
  const R = L.map(o => { const b = o.s.find(x => x != null); return {...o, r: o.s.map(x => x != null && b ? (x / b - 1) * 100 : null)}; });
  const all = R.flatMap(o => o.r).filter(x => x != null); if(all.length < 2) return "";
  let lo = Math.min(0, ...all), hi = Math.max(0, ...all); const step = [5, 10, 20, 25, 50, 100, 200, 500, 1000].find(x => (hi - lo) / x <= 6) || 2000; lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  const X = i => PL + i / (n - 1) * (W - PL - PR), Y = v => PT + (hi - v) / (hi - lo) * (H - PT - PB);
  let g = "";
  for(let v = lo; v <= hi + 1e-9; v += step) g += `<line x1="${PL}" x2="${W - PR}" y1="${Y(v)}" y2="${Y(v)}" class="${v === 0 ? "fm-axis" : "fm-grid"}"/><text x="${PL - 6}" y="${Y(v) + 3}" text-anchor="end" class="fm-tick">${v > 0 ? "+" : ""}${v}%</text>`;
  let last = "";
  dates.forEach((d, i) => { const m = d.slice(0, 6); if(m !== last && i) g += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" class="fm-tick">${d.slice(2, 4)}.${d.slice(4, 6)}</text>`; last = m; });
  const path = a => { let d = "", on = false; a.forEach((v, i) => { if(v == null){ on = false; return; } d += (on ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1); on = true; }); return d; };
  R.slice().reverse().forEach(o => { const e = o.r.reduce((a, x, i) => x != null ? i : a, -1);
    g += `<path d="${path(o.r)}" style="fill:none;stroke:${o.c};stroke-width:${o.me ? 2.6 : 1.5};stroke-linejoin:round;opacity:${o.me ? 1 : .85}"><title>${esc(o.n)}</title></path>${e >= 0 ? `<circle cx="${X(e)}" cy="${Y(o.r[e])}" r="${o.me ? 3.6 : 2.6}" style="fill:${o.c}"/>` : ""}`; });
  const end = o => { const v = o.r.filter(x => x != null); return v.length ? v[v.length - 1] : null; };
  return {svg: `<svg class="fm-svg cp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="주가 비교">${g}</svg>`, end: R.map(end)};
}
const BANDC = ["var(--red)", "var(--orange)", "var(--green)", "var(--blue)"];
function bandChart(b, key){
  const L = b[key], p = b.p, n = p.length, W = 860, H = 330, PL = 62, PR = 14, PT = 14, PB = 24;
  const pv = p.filter(x => x != null), pmax = Math.max(...pv), lmax = Math.max(...L.v.flat().filter(x => x != null)), hi = Math.max(pmax * 1.12, Math.min(lmax, pmax * 2.2)), now = p.reduce((a, x, i) => x != null ? i : a, 0);
  const X = i => PL + i / (n - 1) * (W - PL - PR), Y = v => PT + (hi - v) / hi * (H - PT - PB);
  let g = `<defs><clipPath id="cpb"><rect x="${PL}" y="${PT}" width="${W - PL - PR}" height="${H - PT - PB}"/></clipPath></defs>`;
  if(now < n - 1) g += `<rect x="${X(now)}" y="${PT}" width="${X(n - 1) - X(now)}" height="${H - PT - PB}" style="fill:var(--panel2)"/><text x="${X(now) + 6}" y="${PT + 12}" class="fm-tick">컨센서스 기준 →</text>`;
  for(let i = 0; i <= 4; i++){ const v = hi * i / 4; g += `<line x1="${PL}" x2="${W - PR}" y1="${Y(v)}" y2="${Y(v)}" class="fm-grid"/><text x="${PL - 6}" y="${Y(v) + 3}" text-anchor="end" class="fm-tick">${won(v)}</text>`; }
  b.d.forEach((ym, i) => { if(ym.slice(4) === "12" || i === 0) g += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" class="fm-tick">${ym.slice(2, 4)}.${ym.slice(4)}</text>`; });
  const path = a => { let d = "", on = false; a.forEach((v, i) => { if(v == null || v <= 0){ on = false; return; } d += (on ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1); on = true; }); return d; };
  L.v.forEach((a, k) => { g += `<path clip-path="url(#cpb)" d="${path(a)}" style="fill:none;stroke:${BANDC[k]};stroke-width:1.3;opacity:.75"/>`; });
  g += `<path clip-path="url(#cpb)" d="${path(p)}" style="fill:none;stroke:var(--text);stroke-width:2.2;stroke-linejoin:round"/><circle cx="${X(now)}" cy="${Y(p[now])}" r="3.6" style="fill:var(--text)"/>`;
  return `<svg class="fm-svg cp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${key.toUpperCase()} 밴드">${g}</svg>
    <div class="cp-leg"><i><b style="background:var(--text)"></b>월말 주가</i>${L.m.map((m, k) => `<i><b style="background:${BANDC[k]}"></b>${m}배</i>`).join("")}</div>`;
}
function relList(rows, who, title, more, cap){
  cap = cap || 7;
  if(!rows.length) return `<div><h4 class="tr-h">${title}</h4><p class="fm-hint">관계표에 없습니다.</p></div>`;
  const top = rows.slice().sort((a, b) => (b.xb === "매출 비중") - (a.xb === "매출 비중") || (b.xv || 0) - (a.xv || 0)).slice(0, cap);
  return `<div><h4 class="tr-h">${title} <span class="fm-mut">${rows.length}곳</span></h4><table class="cp-r"><tbody>${top.map(r => `<tr><td><button class="lnk" data-c="${esc(r[who])}">${esc(r[who])}</button></td><td class="it">${esc(r.noitem ? "품목 미확인" : r.item)}</td><td class="num">${r.xb === "매출 비중" ? esc(r.xt || "") : ""}</td></tr>`).join("")}</tbody></table>${rows.length > cap && more ? `<p class="fm-hint">${more}</p>` : ""}</div>`;
}
const SECS = [["sum", "요약"], ["fin", "실적·추정"], ["fs", "재무제표"], ["val", "밸류에이션"], ["flow", "수급·주주"], ["chain", "공급망"], ["news", "뉴스·공시"]];
const card = (title, sub, right, body) => `<div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">${title}</h4>${sub ? `<span class="fm-mut">${sub}</span>` : ""}${right ? `<span class="tr-span">${right}</span>` : ""}</div>${body}</div>`;
const more = (sec, label) => `<button class="chip" data-cps="${sec}">${label || "자세히"} →</button>`;
function draw(){
  const el = st.el; if(!el || !el.isConnected) return;
  if(st.err){ el.innerHTML = `<p class="fm-hint">${esc(st.err)}</p>`; return; }
  if(!st.co){ el.innerHTML = `<p class="fm-hint">종목 데이터를 불러오는 중…</p>`; return; }
  const n = st.name, v = st.D.nodes[n] || {}, c = st.co.cos[n] || {}, t = v.ticker, P = st.px, s = (t && P.p[t]) || null;
  const sup = st.D.rows.filter(r => r.c === n && !r.stage && r.type !== "과거"), cus = st.D.rows.filter(r => r.s === n && !r.stage && r.type !== "과거");
  const fw = st.fw && st.fw.name === n ? st.fw : null, F = fw && fw.v, evs = st.evs && st.evs.name === n ? st.evs.ev : [];
  const head = `<div class="tr-top"><h3>${esc(n)}</h3><span class="fm-mut">${t ? esc(t) + (v.market ? " · " + esc(v.market.replace("코스피", "KOSPI").replace("코스닥", "KOSDAQ")) : "") : "비상장·해외"}</span>
      <span class="tr-span">${v.solo ? "" : `<button class="chip" data-cpgo="splc">공급망 지도</button><button class="chip" data-cpgo="ripple">파급</button>`}${c.rc ? `<a class="chip" target="_blank" rel="noopener" href="https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${esc(c.rc)}">최근 보고서 ↗</a>` : ""}</span></div>
    ${v.sector || v.prod || v.biz ? `<p class="cp-about">${esc(v.sector || v.prod || v.biz)}${v.solo && v.prod && v.biz ? ` <span class="fm-mut">· KRX 업종 분류: ${esc(v.biz)}</span>` : ""}</p>` : ""}`;
  if(!s && !c.q && !c.a){
    if(v.solo){ el.innerHTML = `<div class="tr-card cp-head">${head}<p class="fm-hint">${st.px2 ? "시세·재무를 아직 받지 못한 종목입니다. 다음 아침 갱신 때 채워집니다." : "종목 데이터를 불러오는 중…"}</p></div>`; return; }
    el.innerHTML = `<div class="tr-card cp-head">${head}<p class="fm-hint">국내 상장사가 아니거나 시세·재무를 받지 못한 회사입니다. 공급망 관계는 아래에서 볼 수 있습니다.</p></div><div class="tr-card"><div class="tr-two">${relList(cus, "c", "고객사", "")}${relList(sup, "s", "공급사", "")}</div></div>`; return;
  }
  // 주가·밸류
  const last = s ? s[s.length - 1] : null, ret = k => s && s.length > k ? chg(last, s[s.length - 1 - k]) : null, cap = t ? P.cap[t] : null;
  const q4 = (c.q || []).slice(-4), full = q4.length === 4, ttm = i => full && q4.every(r => r[i] != null) ? q4.reduce((a, r) => a + r[i], 0) : null;
  const rev = ttm(1), op = ttm(2), ni = ttm(3), capE = cap ? cap / 1e8 : null, capP = t && P.capp && P.capp[t] ? P.capp[t] / 1e8 : 0, capT = capE ? capE + capP : null, eq = c.bs ? c.bs[3] : null;
  const first = s ? s.findIndex(x => x != null) : -1, ret1y = s && first >= 0 ? chg(last, s[first]) : null;
  const E = c.est && c.est.y.length ? c.est : null, e0 = E ? E.y[0] : null, cp = (x, d) => `<span style="color:${col(x)}">${pct(x, d)}</span>`;
  const per = capT && ni > 0 ? capT / ni : null, perE = e0 && last && e0[4] > 0 ? last / e0[4] : null, pbr = capT && eq > 0 ? capT / eq : null, opm = rev > 0 && op != null ? op / rev * 100 : null;
  const NV = !!(E && E.src === "nv"), eName = NV ? "컨센서스" : "증권사 추정";
  const e1 = E && E.y[1] ? E.y[1] : null, yy = r => String(r[0]).slice(2) + "E", mul = (v, d) => v == null || !isFinite(v) || v <= 0 ? "—" : v.toFixed(d) + "배";
  const fwd = (i, d, l) => !(E && capT) ? "" : stat(l + " " + yy(e0), e0[i] > 0 ? mul(capT / e0[i], d) : "—", e1 && e1[i] > 0 ? `${yy(e1)} ${mul(capT / e1[i], d)}` : eName);
  const tpv = NV && E.tp && last ? [E.tp[0], E.tp[1], chg(E.tp[0], last)] : F && F.tpn ? [F.tp, F.tpn, F.tpu] : E && E.tp && last ? [E.tp[0], E.tp[1], chg(E.tp[0], last)] : null;
  const est = i => e0 && e0[i] != null ? `${yy(e0)} ${eok(e0[i])}` : "최근 4분기";   // 실적 요약: 값은 최근 4분기 합계, 아래는 올해 추정
  const ivv = ((t && st.dx[t]) || {}).iv, dpr = ivv && (ivv.val || []).find(r => r[0] === "DPS"), di = dpr ? dpr.reduce((a, v, i) => i > 1 && v != null && !/E/.test(ivv.y[i - 2]) ? i : a, -1) : -1;
  const dps = di > 1 ? [ymq(ivv.y[di - 2].slice(0, 6)), dpr[di]] : null, dy = dps && last ? dps[1] / last * 100 : null;   // 배당수익률 = 마지막 결산 주당배당금 ÷ 지금 주가
  const stat = (l, val, sub) => `<div><span>${l}</span><b>${val}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;
  let html = `<div class="tr-card cp-head">${head}
    <div class="cp-px"><div class="cp-big"><b>${s ? won(last) : "—"}<small>원</small></b>${s ? `<span class="cp-chg" style="color:${col(ret(1))};background:color-mix(in srgb,${col(ret(1))} 10%,transparent)">${pct(ret(1), 2)}</span><small>${day(P.date).slice(5).replace("-", ".")} 종가</small>` : ""}</div>
      <div class="cp-stats">${stat("시가총액", capE ? eok(Math.round(capE)) : "—", capP ? "우선주 포함 " + eok(Math.round(capT)) : "")}${tpv ? stat("목표주가", won(tpv[0]), `${tpv[1] ? tpv[1] + "곳 · " : ""}${cp(tpv[2])}`) : ""}</div></div>
    <div class="cp-row2"><div class="cp-stats cp-mult"><em>실적 요약</em>${stat("매출", rev != null ? eok(rev) : "—", est(1))}${stat("영업이익", op != null ? eok(op) : "—", est(2))}${stat("순이익", ni != null ? eok(ni) : "—", est(3))}${stat("영업이익률", opm != null ? opm.toFixed(1) + "%" : "—", "최근 4분기")}${stat("배당수익률", dy != null ? dy.toFixed(1) + "%" : "—", dps ? `${dps[0]} 주당 ${won(dps[1])}원` : "")}</div>
    <div class="cp-stats cp-mult"><em>밸류에이션</em>${stat("PER", per ? per.toFixed(1) + "배" : "—", "최근 4분기")}${perE ? stat("PER " + yy(e0), perE.toFixed(1) + "배", e1 && e1[4] > 0 ? `${yy(e1)} ${mul(last / e1[4], 1)}` : eName) : ""}${stat("PBR", pbr ? pbr.toFixed(2) + "배" : "—", eq != null ? ymq(c.bs[0]) + " 자본" : "")}${fwd(1, 2, "PSR")}${fwd(2, 1, "POR")}</div></div>
    <div class="cp-rets"><span>수익률</span>${[[5, "5일"], [20, "20일"], [60, "60일"], [120, "120일"]].map(([k, l]) => `<i>${l} ${cp(ret(k))}</i>`).join("")}<i>${s ? s.length - 1 - first : 0}일 ${cp(ret1y)}</i></div></div>
  <div class="cp-nav">${SECS.map(([k, l]) => `<button class="${st.sec === k ? "on" : ""}" data-cps="${k}">${l}</button>`).join("")}</div>`;
  // 칸 만들기
  const priceCard = tall => { if(!s) return ""; const k = Math.min(st.span, s.length);
    return card("주가", `${day(P.dates[P.dates.length - k])} ~ ${day(P.date)} · 수정주가`, [[60, "3개월"], [120, "6개월"], [250, "1년"]].map(([d, l]) => `<button class="chip${st.span === d ? " on" : ""}" data-cpn="${d}">${l}</button>`).join(""), priceChart(s.slice(-k), P.dates.slice(-k), tall)); };
  const modeChips = [["q", "분기"], ["a", "연간"]].map(([k, l]) => `<button class="chip${st.mode === k ? " on" : ""}" data-cpm="${k}">${l}</button>`).join("");
  // 연간 보기에는 증권사 추정 연도를 뒤에 붙인다(끝 달은 마지막 실적과 같게)
  const act = st.mode === "q" ? (c.q || []) : (c.a || []), mm = act.length ? act[act.length - 1][0].slice(4) : "12", lastY = act.length ? +act[act.length - 1][0].slice(0, 4) : 0;
  const lastYm = act.length ? act[act.length - 1][0] : "";
  const estRows = !E ? [] : st.mode === "a" ? E.y.filter(r => r[0] > lastY).map(r => [r[0] + mm, r[1], r[2], r[3], "E"]) : (E.q || []).filter(r => r[0] > lastYm).map(r => [r[0], r[1], r[2], r[3], "E"]), rows = act.concat(estRows);
  const finCard = brief => !(c.q || c.a) ? "" : card("실적", `${esc(c.fs || "")} 재무제표 · 억 원 · DART 정기보고서${estRows.length ? " · 흐린 막대는 " + eName : ""}`, modeChips + (brief ? more("fin") : ""),
    rows.length ? `<div class="cp-two">${barChart(rows, 1, "매출", st.mode === "q" ? "분기 3개월" : "연간")}${barChart(rows, 2, "영업이익", st.mode === "q" ? "분기 3개월" : "연간")}</div>${brief ? "" : finTable(rows, rows, st.mode === "q") + `<p class="fm-hint">분기 값은 보고서의 3개월 값이고, 결산 분기는 연간에서 3분기 누적을 뺀 값입니다. 순이익은 당기순이익(지배주주 몫만이 아님)이라 PER은 증권사 수치와 다를 수 있습니다.</p>`}` : `<p class="fm-hint">받은 실적이 없습니다.</p>`);
  const qPrev = ym => (c.q || []).find(r => r[0] === (+ym.slice(0, 4) - 1) + ym.slice(4));
  const estCard = () => !E ? "" : card(eName, NV ? `${E.n ? E.n + "곳 평균" : "평균"} · ${esc(E.asof)} 기준 · 억 원` : `최근 90일 ${E.n}곳의 중간값 · ${esc(E.asof)} 기준 · 억 원`, "",
    `<div class="scroll"><table class="cp-t"><thead><tr><th>연도</th><th class="num">매출</th><th class="num">영업이익</th><th class="num">영업이익률</th><th class="num">순이익</th><th class="num">EPS(원)</th><th class="num">PER</th>${NV ? "" : `<th class="num">곳수</th>`}</tr></thead><tbody>
      ${E.y.map(r => `<tr><th>${r[0]}E</th><td class="num">${eok(r[1])}</td><td class="num">${eok(r[2])}</td><td class="num">${r[1] > 0 && r[2] != null ? (r[2] / r[1] * 100).toFixed(1) + "%" : "—"}</td><td class="num">${eok(r[3])}</td><td class="num">${won(r[4])}</td><td class="num">${last && r[4] > 0 ? (last / r[4]).toFixed(1) + "배" : "—"}</td>${NV ? "" : `<td class="num">${r[5]}</td>`}</tr>`).join("")}</tbody></table></div>
      ${NV && E.q && E.q.length ? `<h4 class="tr-h">분기 컨센서스 <span class="fm-mut">3개월 값 · 전년 동기 대비</span></h4><div class="scroll"><table class="cp-t"><thead><tr><th>분기(끝 달)</th><th class="num">매출</th><th class="num">전년 동기 대비</th><th class="num">영업이익</th><th class="num">전년 동기 대비</th><th class="num">영업이익률</th><th class="num">순이익</th></tr></thead><tbody>
      ${E.q.map(r => { const p = qPrev(r[0]), g = i => p && p[i] > 0 && r[i] != null ? cp(chg(r[i], p[i])) : "—"; return `<tr><th>${ymq(r[0])}E</th><td class="num">${eok(r[1])}</td><td class="num">${g(1)}</td><td class="num">${eok(r[2])}</td><td class="num">${g(2)}</td><td class="num">${r[1] > 0 && r[2] != null ? (r[2] / r[1] * 100).toFixed(1) + "%" : "—"}</td><td class="num">${eok(r[3])}</td></tr>`; }).join("")}</tbody></table></div>` : ""}
      <p class="fm-hint">${NV ? `${E.tp ? `목표주가 평균 ${won(E.tp[0])}원${last ? `(종가 대비 ${pct(chg(E.tp[0], last))})` : ""}${E.rec ? `, 투자의견 평균 ${E.rec.toFixed(2)}(5점 만점, 4가 매수)` : ""}. ` : ""}네이버 금융 종목분석에 실린 컨센서스(에프앤가이드 집계)입니다. 순이익은 지배주주 몫입니다.${E.n ? "" : " 추정 기관 수는 표시되지 않은 종목입니다."}${E.n && E.n <= 2 ? " 추정 기관이 1~2곳이면 컨센서스로 보기 어렵습니다." : ""}`
        : `${E.tp ? `목표주가 중간값 ${won(E.tp[0])}원(${E.tp[1]}곳)${last ? `, 종가 대비 ${pct(chg(E.tp[0], last))}` : ""}. ` : ""}직접 모은 리포트와 한국투자증권 Open API의 추정 실적을 합쳐 센 값이라 유료 컨센서스와 다를 수 있고, 곳수가 1~2곳이면 컨센서스로 보기 어렵습니다.`}</p>`);
  const evCard = () => { if(!c.ev || !c.ev.length) return ""; const big = r => Math.max(Math.abs(r[2] || 0), Math.abs(r[3] || 0)), up = c.ev.filter(r => (Math.abs(r[2]) >= Math.abs(r[3] || 0) ? r[2] : r[3]) > 0).length;
    const top = c.ev.slice().sort((a, b) => big(b) - big(a))[0], f = x => x == null ? "—" : cp(x, 2);
    return card("실적 공시 날 주가 반응", `최근 ${c.ev.length}번 · 평소 하루 ${c.vol.toFixed(2)}% 움직임`, "",
      `<div class="scroll"><table class="cp-t"><thead><tr><th>공시일</th><th>종류</th><th class="num">당일</th><th class="num">다음 거래일</th><th class="num">평소의</th></tr></thead><tbody>
      ${c.ev.slice().reverse().map(r => `<tr><th>${day(r[0])}</th><td>${r[1] === "잠정" ? "잠정실적 공시" : "정기보고서"}</td><td class="num">${f(r[2])}</td><td class="num">${f(r[3])}</td><td class="num">${c.vol > 0 ? (big(r) / c.vol).toFixed(1) + "배" : "—"}</td></tr>`).join("")}</tbody></table></div>
      <p class="fm-hint">${c.ev.length}번 중 ${up}번 올랐고, 가장 크게 움직인 때는 ${day(top[0])}(평소의 ${c.vol > 0 ? (big(top) / c.vol).toFixed(1) : "—"}배)입니다. 공시 시각을 알 수 없어 당일과 다음 거래일을 함께 적었습니다. 장 마감 뒤 공시는 다음 거래일에 반영됩니다. '평소의'는 둘 중 큰 움직임을 평소 하루 움직임으로 나눈 값입니다.</p>`); };
  const dd = x => Math.round((new Date(x + "T00:00:00") - new Date(new Date().toDateString())) / 864e5);
  const evChips = k => evs.slice(0, k).map(e => `<a class="chip" href="#/cal">${+e.d.slice(5, 7)}.${e.d.slice(8)} · ${esc(e.k === "국내 실적" ? "잠정실적 공시 예상" : e.t)} · D-${dd(e.d)}</a>`).join("");
  const calCard = () => evs.length ? card("다가오는 일정", "일정 탭에서 자세히", "", `<div class="cp-ev">${evChips(8)}</div>`) : "";
  const chainCard = brief => v.solo ? (brief ? "" : card("공급망", "", "", `<p class="fm-hint">이 회사는 아직 공급망 관계표에 없습니다. 공시·기사에서 납품 관계가 확인되면 여기에 공급사와 고객사가 나옵니다.</p>`)) : card("공급망", brief ? "매출 비중이 확인된 곳부터" : "", brief ? more("chain", "전체") : `<button class="chip" data-cpgo="splc">공급망 지도에서 보기</button>`,
    `<div class="tr-two">${relList(cus, "c", "고객사", "매출 비중이 확인된 곳부터 보입니다.", brief ? 5 : 30)}${relList(sup, "s", "공급사", "", brief ? 5 : 30)}</div>
    ${c.trade && !brief ? `<h4 class="tr-h">관련 수출 품목 <span class="fm-mut">관세청 통관 통계</span></h4><div class="tr-cos">${c.trade.map(x => `<button class="chip" data-cptr="${esc(x)}">${esc(x)}</button>`).join("")}</div>` : ""}`);
  const disList = k => `<div class="cp-dis">${c.dis.slice(0, k).map(d => `<a target="_blank" rel="noopener" href="https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${esc(d[2])}"><span>${day(d[0]).slice(5)}</span>${esc(d[1])}</a>`).join("")}</div>`;
  const disCard = brief => !(c.dis && c.dis.length) ? "" : card("최근 공시", "최근 30일 · DART", brief ? (c.dis.length > 5 ? more("news", `${c.dis.length}건 모두`) : "") : `<a class="chip" target="_blank" rel="noopener" href="https://dart.fss.or.kr/html/search/SearchCompany_M2.html?textCrpNM=${esc(t)}">DART에서 전체 ↗</a>`, disList(brief ? 5 : 99));
  // 요약의 오른쪽 칸: 추정·수급을 줄로
  const li = (l, val, sub) => `<li><span>${l}</span><b>${val}</b>${sub ? `<small>${sub}</small>` : ""}</li>`, lastA = (c.a || []).slice(-1)[0];
  const grow = (r, i, prev) => prev && prev[i] > 0 && r[i] != null ? cp(chg(r[i], prev[i])) : "";
  const fdays = x => x ? `<span style="color:${col(x)}">${Math.abs(x)}일 연속 ${x > 0 ? "순매수" : "순매도"}</span>` : "";
  const keyCard = () => { let g = "";
    const q0 = NV && E.q ? E.q[0] : null, qp = q0 && qPrev(q0[0]);
    if(E) g += `<h5>${eName} <small>${NV ? (E.n ? E.n + "곳 평균" : "평균") : E.n + "곳 중간값"} · 전년비</small>${more("fin")}</h5><ul>${q0 ? li(`${ymq(q0[0])}E 분기 영업이익`, eok(q0[2]), qp && qp[2] > 0 ? cp(chg(q0[2], qp[2])) : "") : ""}${E.y.slice(0, 2).map((r, i) => li(`${String(r[0]).slice(2)}E 매출`, eok(r[1]), grow(r, 1, i ? E.y[0] : lastA && +lastA[0].slice(0, 4) === r[0] - 1 ? lastA : null)) + li(`${String(r[0]).slice(2)}E 영업이익`, eok(r[2]), grow(r, 2, i ? E.y[0] : lastA && +lastA[0].slice(0, 4) === r[0] - 1 ? lastA : null))).join("")}</ul>`;
    if(F) g += `<h5>수급 <small>순매수 ÷ 시가총액</small>${more("flow")}</h5><ul>${li("외국인 20일", cp(F.f20, 2), fdays(F.fs))}${li("기관 20일", cp(F.o20, 2), fdays(F.os))}${F.cr != null ? li("신용 잔고율", F.cr.toFixed(2) + "%", F.crd == null ? "" : `20일 ${F.crd > 0 ? "+" : ""}${F.crd.toFixed(2)}%p`) : ""}${F.sh != null ? li("공매도 비중", F.sh.toFixed(1) + "%", "20일 평균") : ""}</ul>`;
    if(evs.length) g += `<h5>다가오는 일정${more("news")}</h5><div class="cp-ev">${evChips(3)}</div>`;
    return g ? `<div class="tr-card cp-key">${g}</div>` : ""; };
  // 상세 파일로 그리는 칸
  const X = (t && st.dx[t]) || {}, wait = t && st.dx[t] === undefined, chips = (key, list, attr) => list.map(([k, l]) => `<button class="chip${st[key] === k ? " on" : ""}" data-${attr}="${k}">${l}</button>`).join("");
  const none = msg => `<div class="tr-card"><p class="fm-hint">${wait ? "불러오는 중…" : msg}</p></div>`;
  const consCard = () => { if(!X.tr && !X.chg && !(X.hist && X.hist.length > 1)) return "";
    const ym = X.tr ? X.tr.ym : X.chg && X.chg[0] ? X.chg[0].ym : "", k = st.trk === "eps" && X.tr && X.tr.eps.length ? "eps" : "op", ms = d => Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8));
    let pts = X.tr ? X.tr.d.map((d, i) => ({t: ms(d), v: k === "op" ? X.tr.op[i] : X.tr.eps[i], lo: k === "op" ? X.tr.lo[i] : null, hi: k === "op" ? X.tr.hi[i] : null})) : [];
    const own = (X.hist || []).map(h => { const r = (h[3] || []).find(r => r[0] === ym); return r ? {t: ms(h[0].replace(/-/g, "")), v: k === "op" ? r[2] : r[4], own: 1} : null; }).filter(Boolean);
    const lastT = pts.length ? pts[pts.length - 1].t : 0; pts = pts.filter(p => p.v != null).concat(own.filter(p => p.t > lastT && p.v != null));
    const row = (l, a, unit) => !a || a[0] == null ? "" : `<tr><th>${l}</th><td class="num"><b>${unit === "원" ? won(a[0]) : eok(a[0])}</b></td>${[1, 2, 3, 4].map(i => `<td class="num" title="${a[i] == null ? "" : (unit === "원" ? won(a[i]) : eok(a[i])) + "원"}">${a[i] > 0 ? cp(chg(a[0], a[i])) : "—"}</td>`).join("")}</tr>`;
    return card("컨센서스 변화", `${ym ? ymq(ym) + "E " : ""}${k === "op" ? "영업이익" : "EPS"} 추정치 평균${k === "op" ? " · 흐린 띠는 최저~최고" : ""}`, X.tr && X.tr.eps.length ? chips("trk", [["op", "영업이익"], ["eps", "EPS"]], "cpk") : "",
      `${trendChart(pts, k === "op" ? "억" : "원")}
      ${(X.chg || []).length ? `<div class="scroll"><table class="cp-t"><thead><tr><th>추정치</th><th class="num">지금</th><th class="num">1주 전보다</th><th class="num">1개월 전보다</th><th class="num">3개월 전보다</th><th class="num">1년 전보다</th></tr></thead><tbody>
      ${X.chg.map(c => `<tr class="grp"><th colspan="6">${ymq(c.ym)}E</th></tr>${row("매출", c.rev)}${row("영업이익", c.op)}${row("순이익(지배)", c.np)}${row("EPS", c.eps, "원")}`).join("")}</tbody></table></div>` : ""}
      <p class="fm-hint">지난 13개월은 네이버 금융(에프앤가이드 집계)의 월말 값입니다. 2026-12-22부터는 날마다 받아 값이 바뀐 날을 따로 쌓습니다(주황 점${X.hist ? `, 지금까지 ${X.hist.length}번` : ""}). 표의 %는 지금 값이 그때 값보다 얼마나 달라졌는지이고, 칸에 마우스를 올리면 그때 값이 보입니다.</p>`); };
  const beCard = () => { const E2 = X.be || []; if(!E2.length) return "";
    return card("증권사별 실적 추정", `직접 모은 리포트 ${E2.length}곳 · 최근 180일 · 억 원`, "",
      `<div class="scroll"><table class="cp-t"><thead><tr><th>증권사</th><th>발간일</th><th class="num">목표주가</th><th>연도</th><th class="num">매출</th><th class="num">영업이익</th><th class="num">영업이익률</th><th class="num">순이익(지배)</th><th class="num">EPS(원)</th></tr></thead><tbody>
      ${E2.map(b => b[3].map((y, i) => `<tr${i ? ` class="sub"` : ""}><th>${i ? "" : esc(b[0])}</th><td>${i ? "" : esc(b[1].slice(2))}</td><td class="num">${i ? "" : b[2] ? `<b>${won(b[2])}</b>` : "—"}</td><td>${y[0]}E</td><td class="num">${eok(y[1])}</td><td class="num">${eok(y[2])}</td><td class="num">${y[1] > 0 && y[2] != null ? (y[2] / y[1] * 100).toFixed(1) + "%" : "—"}</td><td class="num">${eok(y[3])}</td><td class="num">${won(y[4])}</td></tr>`).join("")).join("")}</tbody></table></div>
      <p class="fm-hint">리포트 원문에서 직접 옮긴 값이고 증권사마다 가장 최근 한 편입니다. 모아 둔 리포트가 있는 종목에만 이 표가 나옵니다.</p>`); };
  const brokerCard = () => { const B = X.br || []; if(!B.length) return "";
    const tps = B.map(r => r[2]), hiB = Math.max(...tps), loB = Math.min(...tps), avg = tps.reduce((a, x) => a + x, 0) / tps.length;
    return card("증권사별 목표주가", `${B.length}곳 · 평균 ${won(avg)}원 · 최고 ${won(hiB)}원 · 최저 ${won(loB)}원`, "",
      `<div class="scroll"><table class="cp-t"><thead><tr><th>증권사</th><th>날짜</th><th class="num">목표주가</th><th class="num">직전</th><th class="num">변동</th><th>투자의견</th><th class="num">종가 대비</th></tr></thead><tbody>
      ${B.map(r => `<tr><th>${esc(r[0])}</th><td>${esc(r[1].slice(2))}</td><td class="num"><b>${won(r[2])}</b></td><td class="num">${r[3] ? won(r[3]) : "—"}</td><td class="num">${r[3] && r[3] !== r[2] ? cp(chg(r[2], r[3])) : "—"}</td><td>${esc(r[4])}${r[5] && r[5].toUpperCase() !== r[4].toUpperCase() ? ` <small class="fm-mut">← ${esc(r[5])}</small>` : ""}</td><td class="num">${last ? cp(chg(r[2], last)) : "—"}</td></tr>`).join("")}</tbody></table></div>
      <p class="fm-hint">네이버 금융 기업현황의 제공처별 목표주가입니다(증권사마다 가장 최근 리포트 한 편). 증권사별 실적 추정치는 네이버에 없어 여기에는 목표주가와 투자의견만 있습니다.</p>`); };
  const supCard = () => { const S = X.sup; if(!S || !S.q) return "";
    const diff = (a, e) => a == null || e == null || e === 0 ? "—" : cp((a - e) / Math.abs(e) * 100), M = [["rev", "매출"], ["op", "영업이익"], ["np", "순이익"]].filter(([k]) => S[k]);
    return card("어닝 서프라이즈", "실적과 발표 직전 컨센서스 · 억 원", "",
      `<div class="scroll"><table class="cp-t"><thead><tr><th>분기(끝 달)</th><th>발표일</th>${M.map(([, l]) => `<th class="num">${l}</th><th class="num">컨센서스</th><th class="num">차이</th>`).join("")}</tr></thead><tbody>
      ${S.q.map((q, i) => `<tr><th>${ymq(q)}</th><td>${S.ann && S.ann[i] ? day(S.ann[i]).slice(2) : "—"}</td>${M.map(([k]) => `<td class="num"><b>${neg(S[k].a[i], amt(S[k].a[i]))}</b></td><td class="num">${amt(S[k].e[i])}</td><td class="num">${diff(S[k].a[i], S[k].e[i])}</td>`).join("")}</tr>`).join("")}
      ${S.nx && M.some(([k]) => S[k].n != null) ? `<tr class="sub"><th>${ymq(S.nx)}E</th><td>예정</td>${M.map(([k]) => `<td class="num">—</td><td class="num">${amt(S[k].n)}</td><td class="num"></td>`).join("")}</tr>` : ""}</tbody></table></div>
      <p class="fm-hint">차이 = (실적 − 발표 직전 컨센서스) ÷ 컨센서스. 실적은 잠정실적 기준이고 순이익은 당기순이익입니다. 네이버 금융(에프앤가이드 집계).</p>`); };
  const FST = [["IS", "손익계산서"], ["BS", "재무상태표"], ["CF", "현금흐름표"], ["R", "재무비율"]];
  const fsCard = () => { const F = X.fs; if(!F) return none("DART에서 전체 재무제표를 받지 못한 회사입니다.");
    const k = st.fst, view = st.fsv === "Q" && F.Q && k !== "R" ? "Q" : "A", link = rc => rc ? `<a class="chip" target="_blank" rel="noopener" href="https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${esc(rc)}">보고서 원문 ↗</a>` : "";
    let cols, rows, body;
    if(k === "R"){ cols = F.y.map(ymq); let gname = "";
      body = F.R.map(r => `${r[0] !== gname ? `<tr class="grp"><th colspan="${cols.length + 1}">${gname = r[0]}</th></tr>` : ""}<tr><th>${esc(r[1])} <small class="fm-mut">${r[2]}</small></th>${r.slice(3).map(v => `<td class="num">${v == null ? "—" : r[2] === "억" ? neg(v, amt(v)) : r[2] === "%" ? neg(v, v.toFixed(1)) : v.toFixed(2)}</td>`).join("")}</tr>`).join("");
    } else { rows = (view === "Q" ? F.Q : F.A)[k] || [];
      cols = view === "A" ? F.y.map(ymq) : k === "BS" ? [ymq(F.y[2]) + " 말", ymq(F.q) + " 말"] : k === "IS" ? ["전년 동기 3개월", ymq(F.q) + " 3개월", "전년 동기 누적", ymq(F.q) + " 누적"] : ["전년 동기 누적", ymq(F.q) + " 누적"];
      body = rows.map(r => `<tr class="b${r[1]}"><th>${esc(r[0])}</th>${r.slice(2).map(v => `<td class="num">${v == null ? "—" : neg(v, amt(v, r[1]))}</td>`).join("")}</tr>`).join(""); }
    return card("재무제표", `${esc(F.fs)} · ${k === "R" ? "DART 재무제표로 계산" : "억 원 · DART 정기보고서"}`, chips("fst", FST, "cpf"),
      `<div class="cp-fsbar">${k !== "R" && F.Q ? chips("fsv", [["A", "연간 3개 연도"], ["Q", `최근 분기(${ymq(F.q)})`]], "cpv") : ""}<span class="tr-span">${link(view === "Q" ? F.rcq : F.rc)}</span></div>
      <div class="scroll"><table class="cp-t cp-fs"><thead><tr><th>${k === "R" ? "지표" : "계정"}</th>${cols.map(c => `<th class="num">${c}</th>`).join("")}</tr></thead><tbody>${body || `<tr><td colspan="${cols.length + 1}" class="fm-mut">이 표는 보고서에 없습니다.</td></tr>`}</tbody></table></div>
      <p class="fm-hint">${k === "R" ? "잔액은 기말 기준이라(평균 잔액이 아님) 증권사·에프앤가이드 값과 조금 다를 수 있습니다. ROE = 지배주주 순이익 ÷ 지배주주 자본, 잉여현금흐름 = 영업활동현금흐름 − 유형자산 취득, 회전율 = 매출(재고는 매출원가) ÷ 기말 잔액. 표준 계정 코드를 쓰지 않은 회사는 빈칸이 생깁니다."
        : "DART 전체 재무제표(XBRL)의 계정 이름과 값 그대로입니다. 줄 순서만 읽기 쉽게 다시 놓았고(DART는 계정 코드 순으로 줍니다), 주당 값은 원입니다. 자본변동표는 싣지 않습니다."}</p>`); };
  const bandCard = () => { const B = X.band; if(!B || !(B.per || B.pbr)) return none("밴드 자료가 없는 종목입니다.");
    const k = B[st.bandk] ? st.bandk : B.per ? "per" : "pbr";
    return card(k === "per" ? "PER 밴드" : "PBR 밴드", `${ymq(B.d[0])} ~ ${ymq(B.d[B.d.length - 1])} · 월말 수정주가`, [["per", "PER"], ["pbr", "PBR"]].filter(([x]) => B[x]).map(([x, l]) => `<button class="chip${k === x ? " on" : ""}" data-cpb="${x}">${l}</button>`).join(""),
      `${bandChart(B, k)}<p class="fm-hint">색 선은 그 배수일 때의 주가입니다(${k === "per" ? "주당순이익" : "주당순자산"} × 배수). 배수 네 개는 이 기간의 최고·최저와 그 사이를 나눈 값이고, 회색 구간은 컨센서스 ${k === "per" ? "EPS" : "BPS"} 기준입니다. 네이버 금융(에프앤가이드 집계).${k === "per" ? " 적자인 기간은 선이 끊깁니다." : ""}</p>`); };
  const multCard = () => { if(!capE) return "";
    const C = [{l: "최근 4분기", rev, op, per, pbr}].concat((E ? E.y.slice(0, 3) : []).map(r => ({l: r[0] + "E", rev: r[1], op: r[2], per: last && r[4] > 0 ? last / r[4] : null, e: 1})));
    const row = (l, fn, cls) => `<tr${cls ? ` class="${cls}"` : ""}><th>${l}</th>${C.map(x => `<td class="num">${fn(x)}</td>`).join("")}</tr>`, sm = t => ` <small class="fm-mut">${t}</small>`;
    return card("PSR·POR", `시가총액 ${eok(Math.round(capT))}${capP ? `(보통주 ${eok(Math.round(capE))} + 우선주 ${eok(Math.round(capP))})` : ""} · ${day(P.date)} 종가`, "",
      `<div class="scroll"><table class="cp-t"><thead><tr><th>기준</th>${C.map(x => `<th class="num">${x.l}</th>`).join("")}</tr></thead><tbody>
      ${row("매출", x => x.rev == null ? "—" : eok(Math.round(x.rev)))}${row("영업이익", x => x.op == null ? "—" : neg(x.op, eok(Math.round(x.op))))}
      ${row("PSR" + sm("시가총액 ÷ 매출"), x => x.rev > 0 ? mul(capT / x.rev, 2) : "—", "b2")}${row("POR" + sm("시가총액 ÷ 영업이익"), x => x.op > 0 ? mul(capT / x.op, 1) : x.op != null ? "적자" : "—", "b2")}
      ${row("PER", x => mul(x.per, 1))}${row("PBR", x => x.e ? "—" : mul(x.pbr, 2))}</tbody></table></div>
      <p class="fm-hint">${E ? `E가 붙은 연도는 ${eName} 기준이고, 최근 4분기는 DART 분기 실적 합계입니다.` : "추정치가 없는 종목이라 최근 4분기(DART 분기 실적 합계) 값만 있습니다."}${capP ? " 시가총액은 보통주와 우선주를 각자 종가로 합친 값입니다. 아래 투자지표는 우선주에도 보통주 주가를 곱하는 셈이라 PSR·POR이 조금 더 높게 나옵니다." : ""}</p>`); };
  const IVG = [["val", "가치지표"], ["prof", "수익성"], ["grow", "성장성"], ["stab", "안정성"], ["act", "활동성"]];
  const ivCard = () => { const V = X.iv; if(!V) return "";
    const G = IVG.filter(([g]) => V[g] && V[g].length); if(!G.length) return "";
    const k = V[st.ivk] && V[st.ivk].length ? st.ivk : G[0][0], f = (v, u) => v == null ? "—" : neg(v, u === "원" ? won(v) : v.toLocaleString("ko-KR", {minimumFractionDigits: 2, maximumFractionDigits: 2}));
    return card("투자지표", `${ymq(V.y[0])} ~ ${ymq(V.y[V.y.length - 1].slice(0, 6))} · 연간`, G.map(([g, l]) => `<button class="chip${k === g ? " on" : ""}" data-cpi="${g}">${l}</button>`).join(""),
      `<div class="scroll"><table class="cp-t"><thead><tr><th>지표</th>${V.y.map(y => `<th class="num">${ymq(y.slice(0, 6))}${y.length > 6 ? "E" : ""}</th>`).join("")}</tr></thead><tbody>
      ${V[k].map(r => `<tr${r[0] === "PSR" || r[0] === "POR" ? ` class="b2"` : ""}><th>${esc(r[0])} <small class="fm-mut">${r[1]}</small></th>${r.slice(2).map(v => `<td class="num">${f(v, r[1])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="fm-hint">네이버 금융 투자지표(에프앤가이드 집계)입니다. ${k === "val" ? "PER·PBR·PSR 같은 배수는 그해 말 주가로 계산한 값이고, E가 붙은 연도는 컨센서스와 최근 주가 기준입니다. 주당 값은 보통주와 우선주를 합친 주식 수로 나눕니다. POR은 네이버에 없어 PSR ÷ 영업이익률로 계산했습니다(주가 ÷ 주당 영업이익과 같은 값). 영업이익이 적자인 해는 비웁니다."
        : "평균 잔액으로 계산한 값이라 재무제표 구역의 재무비율(DART 재무제표, 기말 잔액 기준)과 조금 다릅니다. E가 붙은 연도는 컨센서스 기준이라 추정치가 없는 지표는 비어 있습니다."}</p>`); };
  const SECM = [["per", "PER", "배"], ["pbr", "PBR", "배"], ["roe", "ROE", "%"], ["div", "배당수익률", "%"], ["debt", "부채비율", "%"], ["grow", "매출 증가율", "%"], ["gpm", "매출총이익률", "%"]];
  const secCard = () => { const S = X.sec; if(!S) return "";
    const f = v => v == null ? "—" : v.toFixed(Math.abs(v) >= 100 ? 0 : 2), ys = S.y.slice(1);
    return card("업종 평균과 비교", `업종 ${esc(S.nm)} · 시장 ${esc(S.mk)}`, "",
      `<div class="scroll"><table class="cp-t"><thead><tr><th rowspan="2">지표</th>${ys.map(y => `<th class="num cp-yh" colspan="3">${esc(String(y).replace("(E)", "E"))}</th>`).join("")}</tr><tr>${ys.map(() => `<th class="num">${esc(n)}</th><th class="num">${esc(S.nm)}</th><th class="num">${esc(S.mk)}</th>`).join("")}</tr></thead><tbody>
      ${SECM.filter(([k]) => S[k]).map(([k, l, u]) => `<tr><th>${l} <small class="fm-mut">${u}</small></th>${[1, 2].map(i => [0, 1, 2].map(g => `<td class="num">${g ? f((S[k][g] || [])[i]) : `<b>${f((S[k][g] || [])[i])}</b>`}</td>`).join("")).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="fm-hint">업종은 에프앤가이드 WI26 분류이고, 업종·시장 값은 그 안의 종목을 합쳐 계산한 값입니다(네이버 금융 섹터분석). E가 붙은 연도는 컨센서스 기준이라 추정치가 없는 지표는 비어 있습니다.${X.w ? ` 이 회사의 WICS 업종은 ${esc(X.w)}입니다.` : ""}</p>`); };
  const peerCard = () => { if(!capE) return "";
    if(!st.byT){ st.byT = {}; Object.entries(st.D.nodes).forEach(([k, x]) => { if(x.ticker) st.byT[x.ticker] = k; }); }
    const capOf = k => { const tk = (st.D.nodes[k] || {}).ticker; return tk && P.cap[tk] ? P.cap[tk] / 1e8 : null; };
    const capAll = k => { const tk = (st.D.nodes[k] || {}).ticker, v = capOf(k); return v ? v + ((P.capp || {})[tk] || 0) / 1e8 : null; };
    const met = k => { const x = st.co.cos[k] || {}, cp0 = capAll(k), q = x.q || [], a = q.slice(-4), b = q.slice(-8, -4), sum = (r, i) => r.length === 4 && r.every(y => y[i] != null) ? r.reduce((s, y) => s + y[i], 0) : null;
      const rv = sum(a, 1), o = sum(a, 2), nn = sum(a, 3), rv0 = sum(b, 1), e = x.bs ? x.bs[3] : null;
      const ex = e0 && x.est && x.est.y ? x.est.y.find(r => r[0] === e0[0]) : null;
      return {k, cap: capOf(k), psr: cp0 && rv > 0 ? cp0 / rv : null, por: cp0 && o > 0 ? cp0 / o : null, perE: cp0 && ex && ex[3] > 0 ? cp0 / ex[3] : null, psrE: cp0 && ex && ex[1] > 0 ? cp0 / ex[1] : null, porE: cp0 && ex && ex[2] > 0 ? cp0 / ex[2] : null, per: cp0 && nn > 0 ? cp0 / nn : null, pbr: cp0 && e > 0 ? cp0 / e : null, opm: rv > 0 && o != null ? o / rv * 100 : null, roe: e > 0 && nn != null ? nn / e * 100 : null, g: rv0 > 0 && rv != null ? (rv / rv0 - 1) * 100 : null}; };
    const w = c.w || X.w, same = w ? Object.keys(st.co.cos).filter(k => k !== n && st.co.cos[k].w === w && capOf(k)) : [];
    const fg = (X.pe || []).map(p => st.byT[p[0]]).filter(k => k && capOf(k)), out = (X.pe || []).filter(p => !st.byT[p[0]]).map(p => p[1]);
    // Peer: ① 직접 지정(nodes[n].peers) ② 에프앤가이드 경쟁사 중 시가총액이 5배 안인 곳 ③ 모자라면 같은 WICS 업종에서 시가총액이 가까운 곳으로 5곳까지
    const dist = k => Math.abs(Math.log(capOf(k) / capE)), near = k => dist(k) <= Math.log(5), mine = (v.peers || []).filter(k => k !== n && capOf(k));
    const kept = fg.filter(near), fill = same.filter(k => !kept.includes(k)).sort((a, b) => dist(a) - dist(b));
    let peers = mine.length ? mine : kept.concat(fill.filter(near)).slice(0, Math.max(5, kept.length));
    if(!peers.length) peers = fg.length ? fg : fill.slice(0, 5);   // 5배 안에 아무도 없는 초대형주는 원래 목록대로
    st.peers = {name: n, list: peers};
    if(!peers.length) return "";
    const cut = mine.length ? [] : fg.filter(k => !peers.includes(k)), added = mine.length ? [] : peers.filter(k => !fg.includes(k));
    const how = mine.length ? "직접 지정한 비교 기업" : !fg.length ? `같은 WICS 업종(${esc(w)})에서 시가총액이 가까운 회사` : cut.length || added.length ? "에프앤가이드 경쟁사 중 시가총액 5배 안 + 같은 업종에서 가까운 회사" : "에프앤가이드가 정한 경쟁사";
    const med = key => { const v = same.concat([n]).map(k => met(k)[key]).filter(x => x != null).sort((a, b) => a - b); return v.length ? (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2 : null; };
    const f = (v, d, u) => v == null ? "—" : v.toFixed(d) + u, line = (m, cls, label) => `<tr${cls ? ` class="${cls}"` : ""}><th>${label}</th><td class="num">${m.cap ? eok(Math.round(m.cap)) : "—"}</td><td class="num">${f(m.per, 1, "배")}</td><td class="num">${f(m.pbr, 2, "배")}</td><td class="num">${f(m.psr, 2, "배")}</td><td class="num">${f(m.por, 1, "배")}</td>${e0 ? `<td class="num">${f(m.perE, 1, "배")}</td><td class="num">${f(m.psrE, 2, "배")}</td><td class="num">${f(m.porE, 1, "배")}</td>` : ""}<td class="num">${m.opm == null ? "—" : neg(m.opm, m.opm.toFixed(1) + "%")}</td><td class="num">${m.roe == null ? "—" : neg(m.roe, m.roe.toFixed(1) + "%")}</td><td class="num">${m.g == null ? "—" : cp(m.g)}</td></tr>`;
    return card("Peer 비교", how, "",
      `<div class="scroll"><table class="cp-t"><thead><tr><th>회사</th><th class="num">시가총액</th><th class="num">PER</th><th class="num">PBR</th><th class="num">PSR</th><th class="num">POR</th>${e0 ? `<th class="num">PER ${yy(e0)}</th><th class="num">PSR ${yy(e0)}</th><th class="num">POR ${yy(e0)}</th>` : ""}<th class="num">영업이익률</th><th class="num">ROE</th><th class="num">매출 증가율</th></tr></thead><tbody>
      ${line(met(n), "b2", esc(n))}${peers.map(k => line(met(k), "", `<button class="lnk" data-c="${esc(k)}">${esc(k)}</button>`)).join("")}
      ${same.length >= 4 ? line({cap: med("cap"), per: med("per"), pbr: med("pbr"), psr: med("psr"), por: med("por"), perE: med("perE"), psrE: med("psrE"), porE: med("porE"), opm: med("opm"), roe: med("roe"), g: med("g")}, "sub", `${esc(w)} ${same.length + 1}곳 중간값`) : ""}</tbody></table></div>
      <p class="fm-hint">값은 이 사이트의 기준으로 다시 계산했습니다: 최근 4분기 합계(DART)와 ${day(P.date)} 종가. PER·PBR·PSR·POR을 계산할 때는 우선주 시가총액을 더하고(시가총액 칸은 보통주), PSR·POR은 시가총액 ÷ 매출·영업이익이며, ${e0 ? `${yy(e0)}가 붙은 칸은 그해 추정치로 나눈 값입니다(추정치가 없는 회사는 빈칸). ` : ""}매출 증가율은 최근 4분기 합계를 그 앞 4분기와 견준 값입니다. 중간값은 이 사이트에 있는 같은 업종 상장사만 센 것입니다.${cut.length ? ` 시가총액이 5배 넘게 차이 나서 뺀 에프앤가이드 경쟁사: ${esc(cut.join(", "))}.` : ""}${out.length ? ` 에프앤가이드 경쟁사 가운데 관계표에 없는 회사: ${esc(out.join(", "))}.` : ""}</p>`); };
  const cmpCard = () => { if(!s) return "";
    const base = st.peers && st.peers.name === n ? st.peers.list : [], add = st.cadd[n] || [], off = st.coff[n] || {};
    const names = base.concat(add.filter(k => !base.includes(k))), k = Math.min(st.cspan, s.length), dates = P.dates.slice(-k);
    const px = nm => { const tk = (st.D.nodes[nm] || {}).ticker; return tk && P.p[tk] ? P.p[tk] : null; };
    if(names.some(nm => !px(nm)) && !st.px2){ Promise.resolve(loadSolo()).then(draw); }
    const L = [{n, s: s.slice(-k), c: "var(--text)", me: 1}].concat(names.map((nm, i) => ({n: nm, s: px(nm) ? px(nm).slice(-k) : null, c: CMPC[i % CMPC.length]})).filter(o => o.s && !off[o.n]));
    const ch = cmpChart(L, dates); if(!ch) return "";
    const chips = [[60, "3개월"], [120, "6개월"], [250, "1년"]].map(([d, l]) => `<button class="chip${st.cspan === d ? " on" : ""}" data-cpc="${d}">${l}</button>`).join("");
    const endOf = nm => { const i = L.findIndex(o => o.n === nm); return i < 0 ? null : ch.end[i]; };
    const leg = `<i class="me"><b style="background:var(--text)"></b>${esc(n)} ${cp(ch.end[0])}</i>` + names.map((nm, i) => !px(nm) ? "" : `<button class="cp-cl${off[nm] ? " off" : ""}" data-cpx="${esc(nm)}" title="눌러서 켜고 끄기"><b style="background:${CMPC[i % CMPC.length]}"></b>${esc(nm)}${off[nm] ? "" : " " + cp(endOf(nm))}</button>`).join("");
    return card("주가 비교", `${day(dates[0])}를 0%로 맞춘 수익률 · 수정주가`, chips,
      `${ch.svg}<div class="cp-leg cp-cmp">${leg}<input class="cp-add" data-cpadd type="search" placeholder="종목 추가 (이름 입력 후 Enter)" autocomplete="off">${st.cmsg ? `<small class="fm-mut">${esc(st.cmsg)}</small>` : ""}</div>
      <p class="fm-hint">처음에는 위 Peer 비교의 회사가 들어갑니다. 이름을 누르면 선을 끄고 켤 수 있고, 다른 상장사를 더할 수 있습니다. 기간 첫날 종가가 없는 종목(그 뒤 상장)은 첫 거래일을 0%로 둡니다.</p>`); };
  const newsCard = brief => { const tk = t, sh = tk ? st.nw[tk.slice(0, 2)] : null;
    if(!tk || sh === undefined) return brief ? "" : card("뉴스", "", "", `<p class="fm-hint">뉴스를 불러오는 중…</p>`);
    const N = ((sh && sh.n) || {})[tk] || []; if(!N.length) return brief ? "" : card("뉴스", "최근 30일", "", `<p class="fm-hint">최근 30일 동안 제목에 이 회사 이름이 들어간 기사를 찾지 못했습니다.</p>`);
    const rows = brief ? N.slice(0, 4) : N;
    return card("뉴스", "최근 30일 · 제목에 회사 이름이 있는 기사", brief && N.length > 4 ? more("news", `${N.length}건 모두`) : "",
      `<ul class="cp-news">${rows.map(r => `<li><time>${r[0].slice(4, 6)}.${r[0].slice(6)}</time><a target="_blank" rel="noopener" href="${esc(r[2])}">${esc(r[1])}</a><span>${esc(r[3])}</span></li>`).join("")}</ul>
      ${brief ? "" : `<p class="fm-hint">네이버 뉴스 검색에서 제목만 받아 원문으로 연결합니다. 주가 등락, 증권사 보고서, 기업설명회 발언을 다룬 기사는 뺐고 같은 소식은 하나만 남겼습니다. 이름이 흔한 낱말인 회사는 기사가 적게 잡힙니다.</p>`}`); };
  const holdCard = () => { const S = X.sh || []; if(!S.length) return "";
    const mx = Math.max(...S.map(r => r[2] || 0)) || 1;
    return card("주요 주주", "보통주 기준", "",
      `<div class="scroll"><table class="cp-t"><thead><tr><th>주주</th><th class="num">보통주 수</th><th class="num">지분율</th><th style="width:30%"></th></tr></thead><tbody>
      ${S.map(r => `<tr><th>${esc(r[0])}</th><td class="num">${r[1] == null ? "—" : r[1].toLocaleString("ko-KR")}</td><td class="num"><b>${r[2] == null ? "—" : r[2].toFixed(2) + "%"}</b></td><td><span class="cp-hbar" style="width:${(r[2] || 0) / mx * 100}%"></span></td></tr>`).join("")}</tbody></table></div>
      <p class="fm-hint">네이버 금융 기업현황의 주주현황(최대주주와 특수관계인, 5% 이상 주주, 자사주)입니다. 지분 공시가 나온 뒤 반영까지 며칠 걸릴 수 있어 최근 변동은 DART 공시로 확인해야 합니다.</p>`); };
  const sgn = (v, d) => v == null ? "—" : `<span style="color:${col(v)}">${v > 0 ? "+" : ""}${d == null ? v.toLocaleString("ko-KR") : v.toFixed(d) + "%p"}</span>`;
  const OWNG = {1: "최대주주와 특수관계인", 2: "10% 이상 주주", 3: "5% 이상 주주"};
  const ownCard = () => { const O = X.own; if(!O || !(O.hold || []).length) return "";
    const S = O.sum || {}, part = (k, l) => S[k] ? `${l} ${S[k][2].toFixed(2)}%` : "", sub = [part("lg", "최대주주 측"), part("h10", "10% 이상"), part("h5", "5% 이상"), part("etc", "임원 등"), S.fl ? `유동주식 ${S.fl[1].toFixed(2)}%` : ""].filter(Boolean).join(" · ");
    let g = 0;
    return card("주주별 보유와 마지막 변동", sub, "",
      `<div class="scroll"><table class="cp-t cp-own"><thead><tr><th>보고자</th><th class="num">보유 주식</th><th class="num">지분율</th><th>마지막 변동일</th><th class="num">변동 주식</th><th class="num">변동 지분</th><th>사유</th></tr></thead><tbody>
      ${O.hold.map(r => `${r[0] !== g ? `<tr class="grp"><th colspan="7">${OWNG[g = r[0]]}${r[0] === 1 && r[1] ? ` <small class="fm-mut">대표 ${esc(r[1])}</small>` : ""}</th></tr>` : ""}<tr><th>${esc(r[2])}${r[0] > 1 && r[1] && r[1] !== r[2] ? ` <small class="fm-mut">${esc(r[1])}</small>` : ""}</th><td class="num">${r[3] == null ? "—" : r[3].toLocaleString("ko-KR")}</td><td class="num"><b>${r[4] == null ? "—" : r[4].toFixed(2) + "%"}</b></td><td>${r[5] ? day(r[5]).slice(2) : "—"}</td><td class="num">${sgn(r[6])}</td><td class="num">${sgn(r[7], 2)}</td><td>${esc((r[8] || "").replace(/\([+-]\)$/, ""))}</td></tr>`).join("")}</tbody></table></div>
      <p class="fm-hint">네이버 금융 지분현황(에프앤가이드가 지분 공시를 정리한 것)입니다. 보고자마다 가장 마지막 변동 한 건을 보여 주고, 임원 등 기타 주주의 개인별 목록은 싣지 않았습니다. 공시가 나온 뒤 반영까지 며칠 걸릴 수 있습니다.</p>`); };
  const ownChgCard = () => { const L = (X.own || {}).chg || []; if(!L.length) return "";
    return card("최근 지분 변동", `최근 ${L.length}건 · ${day(L[L.length - 1][0])} ~ ${day(L[0][0])}`, "",
      `<div class="scroll"><table class="cp-t cp-own"><thead><tr><th>거래일</th><th>주주</th><th>사유</th><th class="num">지분 변동</th><th class="num">변동 뒤 지분율</th><th class="num">변동 뒤 주식</th><th class="num">거래단가(원)</th><th class="num">거래금액</th></tr></thead><tbody>
      ${L.map(r => `<tr><th>${day(r[0]).slice(2)}</th><td>${esc(r[1])}</td><td><span style="color:${/\(\+\)$/.test(r[7]) ? "var(--red)" : /\(-\)$/.test(r[7]) ? "var(--blue)" : "inherit"}">${esc((r[7] || "").replace(/\([+-]\)$/, ""))}</span></td><td class="num">${sgn(r[2], 2)}</td><td class="num">${r[3] == null ? "—" : r[3].toFixed(2) + "%"}</td><td class="num">${r[4] == null ? "—" : r[4].toLocaleString("ko-KR")}</td><td class="num">${r[5] ? won(r[5]) : "—"}</td><td class="num">${r[6] == null ? "—" : neg(r[6], r[6].toLocaleString("ko-KR", {maximumFractionDigits: 2}) + "억")}</td></tr>`).join("")}</tbody></table></div>
      <p class="fm-hint">거래일은 공시에 적힌 변동일입니다. 거래금액이 음수면 판 것이고, 증여·상속·배당처럼 돈이 오가지 않은 변동은 금액이 비어 있습니다. 네이버 금융 지분현황.</p>`); };
  const key = keyCard();
  if(st.sec === "sum") html += `<div class="cp-sum${key ? "" : " one"}">${priceCard(!!key)}${key}</div>${finCard(true)}<div class="cp-sum half">${chainCard(true)}${disCard(true)}</div>${newsCard(true)}`;
  else if(st.sec === "fin") html += finCard(false) + estCard() + consCard() + brokerCard() + beCard() + supCard() + evCard() || `<p class="fm-hint">받은 실적이 없습니다.</p>`;
  else if(st.sec === "fs") html += fsCard();
  else if(st.sec === "val") html += multCard() + peerCard() + cmpCard() + bandCard() + ivCard() + secCard();
  else if(st.sec === "flow") html += (fw && fw.html ? fw.html : `<div class="tr-card"><p class="fm-hint">${fw ? "이 종목은 수급 자료가 없습니다." : "수급 자료를 불러오는 중…"}</p></div>`) + holdCard() + ownCard() + ownChgCard();
  else if(st.sec === "chain") html += chainCard(false);
  else html += (newsCard(false) + calCard() + disCard(false)) || `<div class="tr-card"><p class="fm-hint">최근 30일 공시와 다가오는 일정이 없습니다.</p></div>`;
  const bar = document.querySelector(".top"); if(bar) el.style.setProperty("--cp-top", bar.offsetHeight + 8 + "px");
  el.innerHTML = html + `<p class="fm-hint">자료: DART 정기보고서·공시, KRX 일별 시세, 관세청, 한국투자증권 Open API, 네이버 금융(컨센서스·목표주가·주주·지분 변동·밴드·투자지표·업종 비교), 네이버 뉴스 검색(기사 제목). ${esc(st.co.built)} 수집. 숫자는 받은 날 기준이라 그 뒤의 정정 공시는 반영되지 않았을 수 있습니다.</p>`;
}
document.addEventListener("click", e => {
  if(!st.el || !st.el.contains(e.target) || e.target.closest("[data-c]")) return;
  const q = k => e.target.closest(`[data-${k}]`);
  let x;
  if((x = q("cps"))){ st.sec = x.dataset.cps; draw(); const nav = st.el.querySelector(".cp-nav"); if(nav && nav.getBoundingClientRect().top < 0) nav.scrollIntoView(); return; }
  if((x = q("cpn"))){ st.span = +x.dataset.cpn; return draw(); }
  if((x = q("cpm"))){ st.mode = x.dataset.cpm; return draw(); }
  if((x = q("cpf"))){ st.fst = x.dataset.cpf; return draw(); }
  if((x = q("cpv"))){ st.fsv = x.dataset.cpv; return draw(); }
  if((x = q("cpb"))){ st.bandk = x.dataset.cpb; return draw(); }
  if((x = q("cpk"))){ st.trk = x.dataset.cpk; return draw(); }
  if((x = q("cpi"))){ st.ivk = x.dataset.cpi; return draw(); }
  if((x = q("cpc"))){ st.cspan = +x.dataset.cpc; return draw(); }
  if((x = q("cpx"))){ const o = st.coff[st.name] = st.coff[st.name] || {}; o[x.dataset.cpx] = !o[x.dataset.cpx]; return draw(); }
  if((x = q("cpgo"))){ location.hash = "#/" + x.dataset.cpgo + "/" + encodeURIComponent(st.name); return; }
  if((x = q("cptr"))){ location.hash = "#/trade/" + encodeURIComponent(x.dataset.cptr); }
});
// 주가 비교에 종목 더하기: 이름이 정확히 맞거나 그 글자로 시작하는 상장사가 하나일 때
document.addEventListener("change", e => {
  const x = e.target.closest && e.target.closest("[data-cpadd]"); if(!x || !st.el || !st.el.contains(x)) return;
  const v = x.value.trim(); if(!v) return;
  const all = Object.keys(st.D.nodes).filter(k => /^\d{6}$/.test(st.D.nodes[k].ticker || "") && k !== st.name), low = v.toLowerCase();
  const hit = all.find(k => k.toLowerCase() === low) || (all.filter(k => k.toLowerCase().startsWith(low)).length === 1 ? all.find(k => k.toLowerCase().startsWith(low)) : null);
  if(!hit){ const c = all.filter(k => k.toLowerCase().includes(low)).slice(0, 5); st.cmsg = c.length ? "혹시: " + c.join(", ") : `'${v}'라는 상장사를 찾지 못했습니다.`; return draw(); }
  st.cmsg = ""; const a = st.cadd[st.name] = st.cadd[st.name] || []; if(!a.includes(hit)) a.push(hit); if(st.coff[st.name]) st.coff[st.name][hit] = false;
  Promise.resolve(loadSolo()).then(draw);
});
// 관계표에 없는 상장사(solo)의 일별 종가는 data/prices2.json에 따로 있다: 그런 종목을 처음 열 때 한 번 받아 합친다
function loadSolo(){
  if(st.px2) return st.px2;
  if(!st.px) return Promise.resolve();
  st.px2 = fetch("data/prices2.json?v=" + VER).then(r => r.ok ? r.json() : null).catch(() => null).then(j => { if(j && j.p && st.px) Object.assign(st.px.p, j.p); });
  return st.px2;
}
window.Company = {mount(el, D, name){ st.el = el; st.D = D; st.name = name; draw(); load().then(() => { draw(); if((D.nodes[name] || {}).solo) return Promise.resolve(loadSolo()).then(draw); });
  if(window.Events) Events.forCompany(name).then(ev => { st.evs = {name, ev}; draw(); });
  const tk = (D.nodes[name] || {}).ticker;
  if(/^\d{6}$/.test(tk || "") && !(tk in st.dx)){ const d = new Date(), stamp = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();   // 상세 파일은 날마다 바뀌어 날짜로 캐시를 가른다
    fetch("data/co/" + tk + ".json?d=" + stamp).then(r => r.ok ? r.json() : null).catch(() => null).then(j => { st.dx[tk] = j; draw(); }); }
  if(/^\d{6}$/.test(tk || "") && st.nw[tk.slice(0, 2)] === undefined){ const k = tk.slice(0, 2), d = new Date();   // 뉴스 피드는 코드 앞 두 자리 묶음으로 나뉘어 있다
    fetch("data/news/" + k + ".json?d=" + (d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate())).then(r => r.ok ? r.json() : null).catch(() => null).then(j => { st.nw[k] = j; draw(); }); }
  if(window.Flows && tk) Promise.all([Flows.company(tk), Flows.stock(tk)]).then(([html, v]) => { st.fw = {name, html, v}; draw(); }); }};
})();
