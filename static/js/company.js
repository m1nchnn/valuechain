/* 종목 페이지 탭. 원본: 볼트 _system/tools/valuechain_company.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   data/company.json(재무·공시·추정치·수출 품목)과 data/prices.json(일별 종가·시총)을 company.py가 만든다.
   valuechain.js가 탭을 열 때 Company.mount(칸, D, 회사)를 부른다. 관계는 D.rows(관계표)에서 바로 읽는다. */
(function(){
"use strict";
const VER = ((document.currentScript || {}).src || "").split("?v=")[1] || "";
const st = {el:null, D:null, name:null, co:null, px:null, err:"", span:250, mode:"q"};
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
function priceChart(s, dates){
  const W = 860, H = 260, PL = 56, PR = 12, PT = 14, PB = 24;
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
  const W = 420, H = 190, PL = 50, PR = 8, PT = 14, PB = 22, v = rows.map(r => r[idx]);
  if(!v.some(x => x != null)) return "";
  const hi = Math.max(0, ...v.filter(x => x != null)), lo = Math.min(0, ...v.filter(x => x != null)), span = (hi - lo) || 1;
  const Y = x => PT + (hi - x) / span * (H - PT - PB), bw = (W - PL - PR) / rows.length;
  let g = `<line x1="${PL}" x2="${W - PR}" y1="${Y(0)}" y2="${Y(0)}" class="fm-axis"/><text x="${PL - 5}" y="${Y(hi) + 4}" text-anchor="end" class="fm-tick">${eok(hi)}</text>` + (lo < 0 ? `<text x="${PL - 5}" y="${Y(lo)}" text-anchor="end" class="fm-tick">${eok(lo)}</text>` : "");
  rows.forEach((r, i) => { const x = r[idx], cx = PL + i * bw;
    if(x != null){ const y0 = Y(Math.max(x, 0)), h = Math.abs(Y(x) - Y(0)); g += `<rect x="${(cx + bw * .16).toFixed(1)}" y="${y0.toFixed(1)}" width="${(bw * .68).toFixed(1)}" height="${Math.max(h, 1).toFixed(1)}" rx="2" class="cp-bar${x < 0 ? " neg" : ""}${i === rows.length - 1 ? " last" : ""}"><title>${ymq(r[0])}  ${eok(x)}원</title></rect>`; }
    g += `<text x="${cx + bw / 2}" y="${H - 7}" text-anchor="middle" class="fm-tick">${ymq(r[0])}</text>`; });
  return `<div><h4 class="tr-h">${title} <span class="fm-mut">${sub}</span></h4><svg class="fm-svg cp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">${g}</svg></div>`;
}
function finTable(rows, all, quarterly){
  const find = ym => all.find(r => r[0] === ym), prev = ym => (+ym.slice(0, 4) - 1) + ym.slice(4);
  const line = (label, f, cls) => `<tr${cls ? ` class="${cls}"` : ""}><th>${label}</th>${rows.map(r => `<td class="num">${f(r)}</td>`).join("")}</tr>`;
  const yoy = i => r => { const p = find(prev(r[0])), v = p ? (p[i] > 0 ? chg(r[i], p[i]) : null) : null; return `<span style="color:${col(v)}">${pct(v)}</span>`; };
  return `<div class="scroll"><table class="cp-t"><thead><tr><th>${quarterly ? "분기(끝 달)" : "연도(끝 달)"}</th>${rows.map(r => `<th class="num">${ymq(r[0])}</th>`).join("")}</tr></thead><tbody>
    ${line("매출", r => eok(r[1]))}${line("전년비", yoy(1), "sub")}${line("영업이익", r => `<span style="color:${r[2] < 0 ? "var(--blue)" : "inherit"}">${eok(r[2])}</span>`)}${line("전년비", yoy(2), "sub")}
    ${line("영업이익률", r => r[1] > 0 && r[2] != null ? (r[2] / r[1] * 100).toFixed(1) + "%" : "—", "sub")}${line("순이익", r => `<span style="color:${r[3] < 0 ? "var(--blue)" : "inherit"}">${eok(r[3])}</span>`)}</tbody></table></div>`;
}
function relList(rows, who, title, more){
  if(!rows.length) return `<div><h4 class="tr-h">${title}</h4><p class="fm-hint">관계표에 없습니다.</p></div>`;
  const top = rows.slice().sort((a, b) => (b.xb === "매출 비중") - (a.xb === "매출 비중") || (b.xv || 0) - (a.xv || 0)).slice(0, 7);
  return `<div><h4 class="tr-h">${title} <span class="fm-mut">${rows.length}곳</span></h4><table class="cp-r"><tbody>${top.map(r => `<tr><td><button class="lnk" data-c="${esc(r[who])}">${esc(r[who])}</button></td><td class="it">${esc(r.noitem ? "품목 미확인" : r.item)}</td><td class="num">${r.xb === "매출 비중" ? esc(r.xt || "") : ""}</td></tr>`).join("")}</tbody></table>${rows.length > 7 ? `<p class="fm-hint">${more}</p>` : ""}</div>`;
}
function draw(){
  const el = st.el; if(!el || !el.isConnected) return;
  if(st.err){ el.innerHTML = `<p class="fm-hint">${esc(st.err)}</p>`; return; }
  if(!st.co){ el.innerHTML = `<p class="fm-hint">종목 데이터를 불러오는 중…</p>`; return; }
  const n = st.name, v = st.D.nodes[n] || {}, c = st.co.cos[n] || {}, t = v.ticker, P = st.px, s = (t && P.p[t]) || null;
  const sup = st.D.rows.filter(r => r.c === n && !r.stage && r.type !== "과거"), cus = st.D.rows.filter(r => r.s === n && !r.stage && r.type !== "과거");
  const kpi = (l, val, sub, cl) => `<div class="tr-k"><span>${l}</span><b${cl ? ` style="color:${cl}"` : ""}>${val}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;
  let html = `<div class="tr-card cp-head"><div class="tr-top"><h3>${esc(n)}</h3><span class="fm-mut">${t ? esc(t) + (v.market ? " · " + esc(v.market.replace("코스피", "KOSPI").replace("코스닥", "KOSDAQ")) : "") : "비상장·해외"}</span>
      <span class="tr-span"><button class="chip" data-cpgo="splc">공급망</button><button class="chip" data-cpgo="ripple">파급</button>${c.rc ? `<a class="chip" target="_blank" rel="noopener" href="https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${esc(c.rc)}">최근 보고서 ↗</a>` : ""}</span></div>
    ${v.sector || v.prod ? `<p class="cp-about">${esc(v.sector || v.prod)}</p>` : ""}`;
  if(!s && !c.q && !c.a){
    el.innerHTML = html + `<p class="fm-hint">국내 상장사가 아니거나 시세·재무를 받지 못한 회사입니다. 공급망 관계는 아래에서 볼 수 있습니다.</p></div><div class="tr-card"><div class="tr-two">${relList(cus, "c", "고객사", "")}${relList(sup, "s", "공급사", "")}</div></div>`; return;
  }
  // 주가·밸류
  const last = s ? s[s.length - 1] : null, ret = k => s && s.length > k ? chg(last, s[s.length - 1 - k]) : null, cap = t ? P.cap[t] : null;
  const q4 = (c.q || []).slice(-4), full = q4.length === 4, ttm = i => full && q4.every(r => r[i] != null) ? q4.reduce((a, r) => a + r[i], 0) : null;
  const rev = ttm(1), op = ttm(2), ni = ttm(3), capE = cap ? cap / 1e8 : null, eq = c.bs ? c.bs[3] : null;
  const first = s ? s.findIndex(x => x != null) : -1, ret1y = s && first >= 0 ? chg(last, s[first]) : null;
  html += `<div class="tr-kpis cp-k6">${kpi("종가 " + (s ? day(P.date).slice(5) : ""), s ? won(last) + "원" : "—", s ? `전일 대비 <span style="color:${col(ret(1))}">${pct(ret(1), 2)}</span>` : "")}
    ${kpi("시가총액", capE ? eok(Math.round(capE)) + "원" : "—", "")}${kpi("수익률", `<span style="color:${col(ret(20))}">${pct(ret(20))}</span>`, `20일 · 60일 <span style="color:${col(ret(60))}">${pct(ret(60))}</span> · ${s ? s.length - 1 - first : 0}일 <span style="color:${col(ret1y)}">${pct(ret1y)}</span>`)}
    ${kpi("PER", capE && ni > 0 ? (capE / ni).toFixed(1) + "배" : "—", ni != null ? "최근 4분기 순이익 " + eok(ni) + "원" : "")}${kpi("PBR", capE && eq > 0 ? (capE / eq).toFixed(2) + "배" : "—", eq != null ? ymq(c.bs[0]) + " 자본 " + eok(eq) + "원" : "")}
    ${kpi("영업이익률", rev > 0 && op != null ? (op / rev * 100).toFixed(1) + "%" : "—", rev != null ? "최근 4분기 매출 " + eok(rev) + "원" : "")}</div></div>`;
  if(s){ const k = Math.min(st.span, s.length);
    html += `<div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">주가</h4><span class="fm-mut">${day(P.dates[P.dates.length - k])} ~ ${day(P.date)} · 수정주가(일별 등락률로 되짚은 값)</span><span class="tr-span">${[[60, "3개월"], [120, "6개월"], [250, "1년"]].map(([d, l]) => `<button class="chip${st.span === d ? " on" : ""}" data-cpn="${d}">${l}</button>`).join("")}</span></div>${priceChart(s.slice(-k), P.dates.slice(-k))}</div>`; }
  // 실적
  const rows = st.mode === "q" ? (c.q || []) : (c.a || []);
  if(c.q || c.a) html += `<div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">실적</h4><span class="fm-mut">${esc(c.fs || "")} 재무제표 · 억 원 · DART 정기보고서</span><span class="tr-span">${[["q", "분기"], ["a", "연간"]].map(([k, l]) => `<button class="chip${st.mode === k ? " on" : ""}" data-cpm="${k}">${l}</button>`).join("")}</span></div>
    ${rows.length ? `<div class="cp-two">${barChart(rows, 1, "매출", st.mode === "q" ? "분기 3개월" : "연간")}${barChart(rows, 2, "영업이익", st.mode === "q" ? "분기 3개월" : "연간")}</div>${finTable(rows, rows, st.mode === "q")}` : `<p class="fm-hint">받은 실적이 없습니다.</p>`}
    <p class="fm-hint">분기 값은 보고서의 3개월 값이고, 결산 분기는 연간에서 3분기 누적을 뺀 값입니다. 순이익은 당기순이익(지배주주 몫만이 아님)이라 PER은 증권사 수치와 다를 수 있습니다.</p></div>`;
  if(st.fw && st.fw.name === n) html += st.fw.html;   // 외국인·기관 수급(flows.js)
  // 다가오는 일정(일정 탭 데이터)
  if(st.evs && st.evs.name === n && st.evs.ev.length){ const dd = s => Math.round((new Date(s + "T00:00:00") - new Date(new Date().toDateString())) / 864e5);
    html += `<div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">다가오는 일정</h4><span class="fm-mut">일정 탭에서 자세히</span></div>
      <div class="cp-ev">${st.evs.ev.slice(0, 6).map(e => `<a class="chip" href="#/cal">${+e.d.slice(5, 7)}.${e.d.slice(8)} · ${esc(e.k === "국내 실적" ? "잠정실적 공시 예상" : e.t)} · D-${dd(e.d)}</a>`).join("")}</div></div>`; }
  // 실적 공시 날 반응
  if(c.ev && c.ev.length){ const big = r => Math.max(Math.abs(r[2] || 0), Math.abs(r[3] || 0)), up = c.ev.filter(r => (Math.abs(r[2]) >= Math.abs(r[3] || 0) ? r[2] : r[3]) > 0).length;
    const top = c.ev.slice().sort((a, b) => big(b) - big(a))[0], f = v => v == null ? "—" : `<span style="color:${col(v)}">${pct(v, 2)}</span>`;
    html += `<div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">실적 공시 날 주가 반응</h4><span class="fm-mut">최근 ${c.ev.length}번 · 평소 하루 ${c.vol.toFixed(2)}% 움직임</span></div>
      <div class="scroll"><table class="cp-t"><thead><tr><th>공시일</th><th>종류</th><th class="num">당일</th><th class="num">다음 거래일</th><th class="num">평소의</th></tr></thead><tbody>
      ${c.ev.slice().reverse().map(r => `<tr><th>${day(r[0])}</th><td>${r[1] === "잠정" ? "잠정실적 공시" : "정기보고서"}</td><td class="num">${f(r[2])}</td><td class="num">${f(r[3])}</td><td class="num">${c.vol > 0 ? (big(r) / c.vol).toFixed(1) + "배" : "—"}</td></tr>`).join("")}</tbody></table></div>
      <p class="fm-hint">${c.ev.length}번 중 ${up}번 올랐고, 가장 크게 움직인 때는 ${day(top[0])}(평소의 ${c.vol > 0 ? (big(top) / c.vol).toFixed(1) : "—"}배)입니다. 공시 시각을 알 수 없어 당일과 다음 거래일을 함께 적었습니다. 장 마감 뒤 공시는 다음 거래일에 반영됩니다. '평소의'는 둘 중 큰 움직임을 평소 하루 움직임으로 나눈 값입니다.</p></div>`; }
  // 추정치
  if(c.est && c.est.y.length){ const e = c.est;
    html += `<div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">증권사 추정</h4><span class="fm-mut">최근 90일 리포트 ${e.n}곳의 중간값 · ${esc(e.asof)} 기준 · 억 원</span></div>
      <div class="scroll"><table class="cp-t"><thead><tr><th>연도</th><th class="num">매출</th><th class="num">영업이익</th><th class="num">순이익</th><th class="num">EPS(원)</th><th class="num">PER</th><th class="num">곳수</th></tr></thead><tbody>
      ${e.y.map(r => `<tr><th>${r[0]}</th><td class="num">${eok(r[1])}</td><td class="num">${eok(r[2])}</td><td class="num">${eok(r[3])}</td><td class="num">${won(r[4])}</td><td class="num">${last && r[4] > 0 ? (last / r[4]).toFixed(1) + "배" : "—"}</td><td class="num">${r[5]}</td></tr>`).join("")}</tbody></table></div>
      <p class="fm-hint">${e.tp ? `목표주가 중간값 ${won(e.tp[0])}원(${e.tp[1]}곳)${last ? `, 종가 대비 ${pct(chg(e.tp[0], last))}` : ""}. ` : ""}직접 모은 리포트만 센 값이라 유료 컨센서스와 다를 수 있고, 곳수가 1~2곳이면 컨센서스로 보기 어렵습니다.</p></div>`; }
  // 공급망·수출
  html += `<div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">공급망</h4><span class="tr-span"><button class="chip" data-cpgo="splc">전체 보기</button></span></div>
    <div class="tr-two">${relList(cus, "c", "고객사", "매출 비중이 확인된 곳부터 7곳만 보입니다.")}${relList(sup, "s", "공급사", "7곳만 보입니다.")}</div>
    ${c.trade ? `<h4 class="tr-h">관련 수출 품목 <span class="fm-mut">관세청 통관 통계</span></h4><div class="tr-cos">${c.trade.map(x => `<button class="chip" data-cptr="${esc(x)}">${esc(x)}</button>`).join("")}</div>` : ""}</div>`;
  // 공시
  if(c.dis && c.dis.length) html += `<div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">최근 공시</h4><span class="fm-mut">최근 30일 · DART</span><span class="tr-span"><a class="chip" target="_blank" rel="noopener" href="https://dart.fss.or.kr/html/search/SearchCompany_M2.html?textCrpNM=${esc(t)}">DART에서 전체 ↗</a></span></div>
    <div class="cp-dis">${c.dis.map(d => `<a target="_blank" rel="noopener" href="https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${esc(d[2])}"><span>${day(d[0]).slice(5)}</span>${esc(d[1])}</a>`).join("")}</div></div>`;
  el.innerHTML = html + `<p class="fm-hint">자료: DART 정기보고서·공시, KRX 일별 시세, 관세청. ${esc(st.co.built)} 수집. 숫자는 받은 날 기준이라 그 뒤의 정정 공시는 반영되지 않았을 수 있습니다.</p>`;
}
document.addEventListener("click", e => {
  if(!st.el || !st.el.contains(e.target) || e.target.closest("[data-c]")) return;
  const q = k => e.target.closest(`[data-${k}]`);
  let x;
  if((x = q("cpn"))){ st.span = +x.dataset.cpn; return draw(); }
  if((x = q("cpm"))){ st.mode = x.dataset.cpm; return draw(); }
  if((x = q("cpgo"))){ location.hash = "#/" + x.dataset.cpgo + "/" + encodeURIComponent(st.name); return; }
  if((x = q("cptr"))){ location.hash = "#/trade/" + encodeURIComponent(x.dataset.cptr); }
});
window.Company = {mount(el, D, name){ st.el = el; st.D = D; st.name = name; draw(); load().then(draw);
  if(window.Events) Events.forCompany(name).then(ev => { st.evs = {name, ev}; draw(); });
  const tk = (D.nodes[name] || {}).ticker; if(window.Flows && tk) Flows.company(tk).then(html => { st.fw = {name, html}; draw(); }); }};
})();
