/* 종목 페이지 탭. 원본: 볼트 _system/tools/valuechain_company.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   data/company.json(재무·공시·추정치·수출 품목)과 data/prices.json(일별 종가·시총)을 company.py가 만든다.
   valuechain.js가 탭을 열 때 Company.mount(칸, D, 회사)를 부른다. 관계는 D.rows(관계표)에서 바로 읽는다. */
(function(){
"use strict";
const VER = ((document.currentScript || {}).src || "").split("?v=")[1] || "";
const st = {el:null, D:null, name:null, co:null, px:null, err:"", span:250, mode:"q", sec:"sum"};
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
  const W = 420, H = 190, PL = 50, PR = 8, PT = 14, PB = 22, v = rows.map(r => r[idx]);
  if(!v.some(x => x != null)) return "";
  const hi = Math.max(0, ...v.filter(x => x != null)), lo = Math.min(0, ...v.filter(x => x != null)), span = (hi - lo) || 1;
  const Y = x => PT + (hi - x) / span * (H - PT - PB), bw = (W - PL - PR) / rows.length;
  let g = `<line x1="${PL}" x2="${W - PR}" y1="${Y(0)}" y2="${Y(0)}" class="fm-axis"/><text x="${PL - 5}" y="${Y(hi) + 4}" text-anchor="end" class="fm-tick">${eok(hi)}</text>` + (lo < 0 ? `<text x="${PL - 5}" y="${Y(lo)}" text-anchor="end" class="fm-tick">${eok(lo)}</text>` : "");
  rows.forEach((r, i) => { const x = r[idx], cx = PL + i * bw;
    if(x != null){ const y0 = Y(Math.max(x, 0)), h = Math.abs(Y(x) - Y(0)); g += `<rect x="${(cx + bw * .16).toFixed(1)}" y="${y0.toFixed(1)}" width="${(bw * .68).toFixed(1)}" height="${Math.max(h, 1).toFixed(1)}" rx="2" class="cp-bar${x < 0 ? " neg" : ""}${r[4] === "E" ? " est" : i === rows.length - 1 ? " last" : ""}"><title>${ymq(r[0])}${r[4] === "E" ? "E" : ""}  ${eok(x)}원</title></rect>`; }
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
function relList(rows, who, title, more, cap){
  cap = cap || 7;
  if(!rows.length) return `<div><h4 class="tr-h">${title}</h4><p class="fm-hint">관계표에 없습니다.</p></div>`;
  const top = rows.slice().sort((a, b) => (b.xb === "매출 비중") - (a.xb === "매출 비중") || (b.xv || 0) - (a.xv || 0)).slice(0, cap);
  return `<div><h4 class="tr-h">${title} <span class="fm-mut">${rows.length}곳</span></h4><table class="cp-r"><tbody>${top.map(r => `<tr><td><button class="lnk" data-c="${esc(r[who])}">${esc(r[who])}</button></td><td class="it">${esc(r.noitem ? "품목 미확인" : r.item)}</td><td class="num">${r.xb === "매출 비중" ? esc(r.xt || "") : ""}</td></tr>`).join("")}</tbody></table>${rows.length > cap && more ? `<p class="fm-hint">${more}</p>` : ""}</div>`;
}
const SECS = [["sum", "요약"], ["fin", "실적·추정"], ["flow", "수급"], ["chain", "공급망"], ["news", "공시·일정"]];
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
      <span class="tr-span"><button class="chip" data-cpgo="splc">공급망 지도</button><button class="chip" data-cpgo="ripple">파급</button>${c.rc ? `<a class="chip" target="_blank" rel="noopener" href="https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${esc(c.rc)}">최근 보고서 ↗</a>` : ""}</span></div>
    ${v.sector || v.prod ? `<p class="cp-about">${esc(v.sector || v.prod)}</p>` : ""}`;
  if(!s && !c.q && !c.a){
    el.innerHTML = `<div class="tr-card cp-head">${head}<p class="fm-hint">국내 상장사가 아니거나 시세·재무를 받지 못한 회사입니다. 공급망 관계는 아래에서 볼 수 있습니다.</p></div><div class="tr-card"><div class="tr-two">${relList(cus, "c", "고객사", "")}${relList(sup, "s", "공급사", "")}</div></div>`; return;
  }
  // 주가·밸류
  const last = s ? s[s.length - 1] : null, ret = k => s && s.length > k ? chg(last, s[s.length - 1 - k]) : null, cap = t ? P.cap[t] : null;
  const q4 = (c.q || []).slice(-4), full = q4.length === 4, ttm = i => full && q4.every(r => r[i] != null) ? q4.reduce((a, r) => a + r[i], 0) : null;
  const rev = ttm(1), op = ttm(2), ni = ttm(3), capE = cap ? cap / 1e8 : null, eq = c.bs ? c.bs[3] : null;
  const first = s ? s.findIndex(x => x != null) : -1, ret1y = s && first >= 0 ? chg(last, s[first]) : null;
  const E = c.est && c.est.y.length ? c.est : null, e0 = E ? E.y[0] : null, cp = (x, d) => `<span style="color:${col(x)}">${pct(x, d)}</span>`;
  const per = capE && ni > 0 ? capE / ni : null, perE = e0 && last && e0[4] > 0 ? last / e0[4] : null, pbr = capE && eq > 0 ? capE / eq : null, opm = rev > 0 && op != null ? op / rev * 100 : null;
  const NV = !!(E && E.src === "nv"), eName = NV ? "컨센서스" : "증권사 추정";
  const tpv = NV && E.tp && last ? [E.tp[0], E.tp[1], chg(E.tp[0], last)] : F && F.tpn ? [F.tp, F.tpn, F.tpu] : E && E.tp && last ? [E.tp[0], E.tp[1], chg(E.tp[0], last)] : null;
  const stat = (l, val, sub) => `<div><span>${l}</span><b>${val}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;
  let html = `<div class="tr-card cp-head">${head}
    <div class="cp-px"><div class="cp-big"><b>${s ? won(last) : "—"}<small>원</small></b>${s ? `<span class="cp-chg" style="color:${col(ret(1))};background:color-mix(in srgb,${col(ret(1))} 10%,transparent)">${pct(ret(1), 2)}</span><small>${day(P.date).slice(5).replace("-", ".")} 종가</small>` : ""}</div>
      <div class="cp-stats">${stat("시가총액", capE ? eok(Math.round(capE)) : "—")}${stat("PER", per ? per.toFixed(1) + "배" : "—", "최근 4분기")}${perE ? stat("PER " + String(e0[0]).slice(2) + "E", perE.toFixed(1) + "배", eName) : ""}${stat("PBR", pbr ? pbr.toFixed(2) + "배" : "—", eq != null ? ymq(c.bs[0]) + " 자본" : "")}${stat("영업이익률", opm != null ? opm.toFixed(1) + "%" : "—", "최근 4분기")}${tpv ? stat("목표주가", won(tpv[0]), `${tpv[1] ? tpv[1] + "곳 · " : ""}${cp(tpv[2])}`) : ""}</div></div>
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
  const chainCard = brief => card("공급망", brief ? "매출 비중이 확인된 곳부터" : "", brief ? more("chain", "전체") : `<button class="chip" data-cpgo="splc">공급망 지도에서 보기</button>`,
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
  const key = keyCard();
  if(st.sec === "sum") html += `<div class="cp-sum${key ? "" : " one"}">${priceCard(!!key)}${key}</div>${finCard(true)}<div class="cp-sum half">${chainCard(true)}${disCard(true)}</div>`;
  else if(st.sec === "fin") html += finCard(false) + estCard() + evCard() || `<p class="fm-hint">받은 실적이 없습니다.</p>`;
  else if(st.sec === "flow") html += fw && fw.html ? fw.html : `<div class="tr-card"><p class="fm-hint">${fw ? "이 종목은 수급 자료가 없습니다." : "수급 자료를 불러오는 중…"}</p></div>`;
  else if(st.sec === "chain") html += chainCard(false);
  else html += (calCard() + disCard(false)) || `<div class="tr-card"><p class="fm-hint">최근 30일 공시와 다가오는 일정이 없습니다.</p></div>`;
  const bar = document.querySelector(".top"); if(bar) el.style.setProperty("--cp-top", bar.offsetHeight + 8 + "px");
  el.innerHTML = html + `<p class="fm-hint">자료: DART 정기보고서·공시, KRX 일별 시세, 관세청, 한국투자증권 Open API, 네이버 금융(컨센서스). ${esc(st.co.built)} 수집. 숫자는 받은 날 기준이라 그 뒤의 정정 공시는 반영되지 않았을 수 있습니다.</p>`;
}
document.addEventListener("click", e => {
  if(!st.el || !st.el.contains(e.target) || e.target.closest("[data-c]")) return;
  const q = k => e.target.closest(`[data-${k}]`);
  let x;
  if((x = q("cps"))){ st.sec = x.dataset.cps; draw(); const nav = st.el.querySelector(".cp-nav"); if(nav && nav.getBoundingClientRect().top < 0) nav.scrollIntoView(); return; }
  if((x = q("cpn"))){ st.span = +x.dataset.cpn; return draw(); }
  if((x = q("cpm"))){ st.mode = x.dataset.cpm; return draw(); }
  if((x = q("cpgo"))){ location.hash = "#/" + x.dataset.cpgo + "/" + encodeURIComponent(st.name); return; }
  if((x = q("cptr"))){ location.hash = "#/trade/" + encodeURIComponent(x.dataset.cptr); }
});
window.Company = {mount(el, D, name){ st.el = el; st.D = D; st.name = name; draw(); load().then(draw);
  if(window.Events) Events.forCompany(name).then(ev => { st.evs = {name, ev}; draw(); });
  const tk = (D.nodes[name] || {}).ticker; if(window.Flows && tk) Promise.all([Flows.company(tk), Flows.stock(tk)]).then(([html, v]) => { st.fw = {name, html, v}; draw(); }); }};
})();
