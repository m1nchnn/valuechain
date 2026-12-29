/* 해외 종목 페이지. 원본: 볼트 _system/tools/valuechain_global.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   data/global.json(미국·일본·대만 상장사의 주가·실적·추정치·사업부 매출)은 global_co.py가 만든다.
   일본·대만 회사는 mk("jp"·"tw")와 pc(주가 통화)가 붙고, 주가 배열은 dx[mk] 날짜 축을 쓴다(미국은 dates).
   valuechain.js가 종목 페이지 탭에서 해외 상장사(nodes[n].fsym)를 열 때 Global.mount(칸, D, 회사)를 부른다. 국내 공급망은 D.rows(관계표)에서 바로 읽는다. */
(function(){
"use strict";
const VER = ((document.currentScript || {}).src || "").split("?v=")[1] || "";
const st = {el:null, D:null, name:null, G:null, err:"", span:250, mode:"q", raw:{}, cq:{}, ck:""};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const col = v => v == null || v === 0 ? "var(--muted)" : v > 0 ? "var(--red)" : "var(--blue)";
const pct = (v, d = 1) => v == null || !isFinite(v) ? "—" : (v > 0 ? "+" : "") + v.toFixed(Math.abs(v) >= 100 ? 0 : d) + "%";
const chg = (a, b) => a != null && b > 0 ? (a / b - 1) * 100 : null;
const CUR = {USD:"달러", TWD:"대만달러", JPY:"엔", EUR:"유로", CHF:"스위스프랑", KRW:"원", CNY:"위안", GBP:"파운드"};
const CTRY = {US:"미국", TW:"대만", JP:"일본", NL:"네덜란드", CH:"스위스", FR:"프랑스", KR:"한국", GB:"영국", DE:"독일", IE:"아일랜드", CN:"중국"};
// 금액은 보고 통화의 백만 단위로 온다. 억·조로 바꿔 적는다(1억 = 100백만)
const amt = v => { if(v == null) return "—"; const e = v / 100, a = Math.abs(e), s = e < 0 ? "-" : "";
  return a >= 10000 ? s + (a / 10000).toLocaleString("ko-KR", {maximumFractionDigits: a >= 1e6 ? 0 : a >= 1e5 ? 1 : 2}) + "조" : s + a.toLocaleString("ko-KR", {maximumFractionDigits: a >= 100 ? 0 : 1}) + "억"; };
const SYM = {USD:"$", JPY:"¥", TWD:"NT$"};
const money = (v, pc) => { const d = pc === "JPY" || v >= 1000 ? 0 : 2; return v == null ? "—" : (SYM[pc] || "") + v.toLocaleString("en-US", {minimumFractionDigits: d, maximumFractionDigits: d}); };
const won = v => { if(v == null) return ""; const e = v / 1e8; return e >= 10000 ? (e / 10000).toLocaleString("ko-KR", {maximumFractionDigits: 0}) + "조 원" : Math.round(e).toLocaleString("ko-KR") + "억 원"; };
const card = (title, sub, right, body) => `<div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">${title}</h4>${sub ? `<span class="fm-mut">${sub}</span>` : ""}${right ? `<span class="tr-span">${right}</span>` : ""}</div>${body}</div>`;
const stat = (l, val, sub) => `<div><span>${l}</span><b>${val}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;

function load(){
  if(st.G || st.err) return Promise.resolve();
  return fetch("data/global.json?v=" + VER).then(r => { if(!r.ok) throw new Error("global.json " + r.status); return r.json(); }).then(g => { st.G = g; }).catch(e => { st.err = "해외 종목 데이터를 불러오지 못했습니다: " + e.message; });
}
function priceChart(s, dates){
  const W = 860, H = 300, PL = 56, PR = 12, PT = 14, PB = 24;
  const pts = s.map((v, i) => [i, v]).filter(p => p[1] != null); if(pts.length < 2) return "";
  let lo = Math.min(...pts.map(p => p[1])), hi = Math.max(...pts.map(p => p[1])); const pad = (hi - lo) * .08 || hi * .05; lo -= pad; hi += pad;
  const X = i => PL + i / (s.length - 1) * (W - PL - PR), Y = v => PT + (hi - v) / (hi - lo) * (H - PT - PB);
  const c = pts[pts.length - 1][1] >= pts[0][1] ? "var(--red)" : "var(--blue)";
  let g = "", last = "";
  for(let i = 0; i <= 4; i++){ const v = lo + (hi - lo) * i / 4; g += `<line x1="${PL}" x2="${W - PR}" y1="${Y(v)}" y2="${Y(v)}" class="fm-grid"/><text x="${PL - 6}" y="${Y(v) + 3}" text-anchor="end" class="fm-tick">${v >= 100 ? Math.round(v) : v.toFixed(1)}</text>`; }
  dates.forEach((d, i) => { const m = d.slice(0, 7); if(m !== last && i) g += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" class="fm-tick">${d.slice(2, 4)}.${d.slice(5, 7)}</text>`; last = m; });
  const d = pts.map((p, i) => (i ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join(""), e = pts[pts.length - 1];
  return `<svg class="fm-svg cp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="주가"><path d="${d}L${X(e[0]).toFixed(1)} ${H - PB}L${X(pts[0][0]).toFixed(1)} ${H - PB}Z" style="fill:${c};opacity:.07"/><path d="${d}" style="fill:none;stroke:${c};stroke-width:1.8;stroke-linejoin:round"/><circle cx="${X(e[0])}" cy="${Y(e[1])}" r="3.5" style="fill:${c}"/>${g}</svg>`;
}
function draw(){
  const el = st.el; if(!el || !el.isConnected) return;
  if(st.err){ el.innerHTML = `<p class="fm-hint">${esc(st.err)}</p>`; return; }
  if(!st.G){ el.innerHTML = `<p class="fm-hint">해외 종목 데이터를 불러오는 중…</p>`; return; }
  const n = st.name, v = st.D.nodes[n] || {}, o = st.G.cos[n], G = st.G;
  const sup = st.D.rows.filter(r => r.c === n && !r.stage && r.type !== "과거"), cus = st.D.rows.filter(r => r.s === n && !r.stage && r.type !== "과거");
  const chain = () => { const col2 = (rows, key, title) => { const m = new Map(); rows.forEach(r => { const a = m.get(r[key]) || []; if(r.item && !a.includes(r.item)) a.push(r.item); m.set(r[key], a); });   // 같은 회사는 한 줄로 묶는다
      const L = [...m].sort((a, b) => ((st.D.nodes[b[0]] || {}).mcap || 0) - ((st.D.nodes[a[0]] || {}).mcap || 0));
      return `<div><h5 class="gl-h">${title} <b>${L.length}곳</b></h5>${L.length ? `<ul class="gl-list">${L.slice(0, 14).map(([c, it]) => `<li><button class="lnk" data-c="${esc(c)}">${esc(c)}</button><span title="${esc(it.join(" · "))}">${esc(it.join(" · "))}</span></li>`).join("")}</ul>${L.length > 14 ? `<p class="fm-hint">시가총액 큰 순으로 14곳. 전부는 공급망 지도에서 봅니다.</p>` : ""}` : `<p class="fm-hint">관계표에 없습니다.</p>`}</div>`; };
    return card("국내 공급망", "이 사이트의 관계표에 있는 납품 관계", `<a class="chip" href="#/splc/${encodeURIComponent(n)}">공급망 지도 →</a>`, `<div class="gl-two">${col2(sup, "s", "이 회사에 납품하는 곳")}${col2(cus, "c", "이 회사가 납품하는 곳")}</div>`); };
  if(!o){ el.innerHTML = `<div class="tr-card cp-head"><div class="tr-top"><h3>${esc(n)}</h3><span class="fm-mut">${esc(v.fsym || "해외")}</span></div><p class="fm-hint">주가·실적을 아직 받지 못한 회사입니다. 아침 갱신 때 차례로 채워집니다.</p></div>${chain()}`; return; }
  const pc = o.pc || "USD", sy = SYM[pc] || "", DT = (o.mk && G.dx && G.dx[o.mk]) || G.dates, usd = x => money(x, pc);
  let s = o.p, dts = DT; while(s.length && s[s.length - 1] == null){ s = s.slice(0, -1); dts = dts.slice(0, -1); }   // 그 시장이 쉰 날로 끝나면 잘라 낸다
  const pdate = dts[dts.length - 1] || G.date, last = s[s.length - 1], prev = [...s.slice(0, -1)].reverse().find(x => x != null), first = s.findIndex(x => x != null);
  const ret = k => s.length > k && s[s.length - 1 - k] != null ? chg(last, s[s.length - 1 - k]) : null, cp = x => `<span style="color:${col(x)}">${pct(x)}</span>`;
  const us = o.cur === pc, cu = CUR[o.cur] || o.cur || "", Q = o.q || [], A = o.a || [], E = o.e || [];
  const q4 = Q.slice(-4), ttm = i => q4.length === 4 && q4.every(r => r[i] != null) ? q4.reduce((a, r) => a + r[i], 0) : null, capM = o.cap ? o.cap / 1e6 : null;
  const rev = ttm(2), op = ttm(3), ni = ttm(4), per = us && capM && ni > 0 ? capM / ni : null, psr = us && capM && rev > 0 ? capM / rev : null, opm = rev > 0 && op != null ? op / rev * 100 : null;
  const e0 = E[0], perE = us && e0 && e0[4] > 0 && last ? last / e0[4] : null, fy = d => "FY" + d.slice(2, 4), tp = o.tp;
  let html = `<div class="tr-card cp-head"><div class="tr-top"><h3>${esc(n)}</h3><span class="fm-mut">${esc(o.sym)} · ${esc(o.ex || "")}${o.adr ? " · ADR" : ""}</span>
      <span class="tr-span"><button class="chip" data-glgo="splc">공급망 지도</button><button class="chip" data-glgo="ripple">파급</button></span></div>
    <p class="cp-about">${esc(o.nm || "")}${o.ind ? ` <span class="fm-mut">· ${esc(o.ind)}${o.ctry ? " · " + esc(CTRY[o.ctry] || o.ctry) : ""}</span>` : ""}</p>
    <div class="cp-px"><div class="cp-big"><b><small>${sy}</small>${last == null ? "—" : money(last, pc).slice(sy.length)}</b><span class="cp-chg" style="color:${col(chg(last, prev))};background:color-mix(in srgb,${col(chg(last, prev))} 10%,transparent)">${pct(chg(last, prev), 2)}</span><small>${pdate.slice(5).replace("-", ".")} 종가</small></div>
      <div class="cp-stats">${stat("시가총액", o.cap ? sy + amt(o.cap / 1e6) : "—", won(o.capw))}${us ? stat("PER", per ? per.toFixed(1) + "배" : "—", "최근 4분기") : ""}${perE ? stat("PER " + fy(e0[0]) + "E", perE.toFixed(1) + "배", o.ef ? "회사 예상" : "애널리스트 추정") : ""}${us ? stat("PSR", psr ? psr.toFixed(1) + "배" : "—", "최근 4분기") : ""}${stat("영업이익률", opm != null ? opm.toFixed(1) + "%" : "—", "최근 4분기")}${tp && tp[0] ? stat("목표주가", usd(tp[0]), `<span style="color:${col(chg(tp[0], last))}">${pct(chg(tp[0], last))}</span> · ${usd(tp[3])}~${usd(tp[2])}`) : ""}${o.rng ? stat(o.mk ? "1년 범위" : "52주 범위", sy + esc(o.rng.replace("-", " ~ " + sy)), "") : ""}</div></div>
    <div class="cp-rets"><span>수익률</span>${[[5, "5일"], [20, "20일"], [60, "60일"], [120, "120일"]].map(([k, l]) => `<i>${l} ${cp(ret(k))}</i>`).join("")}<i>${s.length - 1 - first}일 ${cp(first >= 0 ? chg(last, s[first]) : null)}</i></div></div>`;
  const k = Math.min(st.span, s.length);
  html += card("주가", `${dts[dts.length - k]} ~ ${pdate} · ${CUR[pc] || pc}${o.adr ? " · 미국 시장의 ADR 가격" : ""}`, [[60, "3개월"], [120, "6개월"], [250, "1년"]].map(([d, l]) => `<button class="chip${st.span === d ? " on" : ""}" data-gln="${d}">${l}</button>`).join(""), priceChart(s.slice(-k), dts.slice(-k)));
  // 실적: 분기는 최근 5개, 연간은 5년과 추정
  if(Q.length || A.length){
    const chips = [["q", "분기"], ["a", "연간"]].map(([m, l]) => `<button class="chip${st.mode === m ? " on" : ""}" data-glm="${m}">${l}</button>`).join("");
    const yoy = (a, b) => a != null && b != null && b > 0 ? `<small style="color:${col(a - b)}"> ${pct(chg(a, b), 0)}</small>` : "", mg = (a, b) => a != null && b > 0 ? (a / b * 100).toFixed(1) + "%" : "—";
    let cols, rows;
    if(st.mode === "q" && Q.length){
      cols = Q.map(r => `<th class="num">${esc(r[1])}<small class="fm-mut"> ${r[0].slice(2, 7).replace("-", ".")}</small></th>`).join("");
      const line = (l, f) => `<tr><th>${l}</th>${Q.map((r, i) => `<td class="num">${f(r, i)}</td>`).join("")}</tr>`;
      rows = line("매출", (r, i) => `<b>${amt(r[2])}</b>${i === Q.length - 1 && Q.length === 5 ? yoy(r[2], Q[0][2]) : ""}`) + line("영업이익", r => amt(r[3])) + line("영업이익률", r => mg(r[3], r[2])) + line("순이익", r => amt(r[4]))
        + (Q.some(r => r[6] != null) ? line("영업현금흐름", r => amt(r[6])) : "") + (Q.some(r => r[5] != null) ? line("설비투자", r => r[5] == null ? "—" : `<b>${amt(Math.abs(r[5]))}</b>`) : "");
    } else {
      const R = A.map(r => [r[0], r[2], r[3], r[4], r[5], ""]).concat(E.map(r => [r[0], r[1], r[2], r[3], r[4], "E", r[5]]));
      cols = R.map(r => `<th class="num">${fy(r[0])}${r[5]}${r[6] ? `<small class="fm-mut"> ${r[6]}곳</small>` : ""}</th>`).join("");
      const line = (l, f) => `<tr><th>${l}</th>${R.map((r, i) => `<td class="num"${r[5] ? ' style="color:var(--text2)"' : ""}>${f(r, i)}</td>`).join("")}</tr>`;
      rows = line("매출", (r, i) => `<b>${amt(r[1])}</b>${i ? yoy(r[1], R[i - 1][1]) : ""}`) + line("영업이익", r => amt(r[2])) + line("영업이익률", r => mg(r[2], r[1])) + line("순이익", r => amt(r[3])) + line("주당순이익(EPS)", r => r[4] == null ? "—" : r[4].toFixed(2));
    }
    html += card("실적", `단위 ${esc(cu)}${us ? "" : " · 보고 통화 기준"}`, chips, `<div class="scroll"><table class="cp-t gl-t"><thead><tr><th></th>${cols}</tr></thead><tbody>${rows}</tbody></table></div>
      <p class="fm-hint">${st.mode === "q" && Q.length ? "회사 회계연도 기준 분기입니다. 마지막 분기의 증감률은 1년 전 같은 분기와 견준 값이고, 설비투자는 현금흐름표의 유형자산 취득액입니다." : o.ef ? "E가 붙은 해는 회사가 결산 발표 때 내놓은 예상치입니다." : E.length ? "E가 붙은 해는 애널리스트 추정 평균이고 옆의 숫자는 매출을 추정한 곳 수입니다. 추정의 영업이익은 EBIT입니다." : "회계연도 기준 연간 실적입니다."}${o.mk === "jp" ? " 일본 실적은 12주 늦게 들어와 가장 최근 분기가 빠져 있을 수 있습니다." : ""}</p>`);
  }
  // 사업부별 매출
  const SG = o.seg || [];
  if(SG.length){
    const cur = SG[SG.length - 1], pre = SG.length > 1 ? SG[0][1] : {}, tot = Object.values(cur[1]).reduce((a, b) => a + b, 0) || 1, nm = x => x.replace(/\s*\[member\]/i, "");
    const rows = Object.entries(cur[1]).sort((a, b) => b[1] - a[1]);
    html += card("사업부별 매출", `${fy(cur[0])} · 단위 ${esc(cu)}`, "", `<div class="scroll"><table class="cp-t gl-t"><thead><tr><th>사업부</th><th class="num">매출</th><th class="num">비중</th><th style="width:34%"></th><th class="num">1년 전보다</th></tr></thead><tbody>
      ${rows.map(([k2, x]) => `<tr><th>${esc(nm(k2))}</th><td class="num"><b>${amt(x)}</b></td><td class="num">${(x / tot * 100).toFixed(1)}%</td><td><span class="cp-hbar" style="width:${x / rows[0][1] * 100}%"></span></td><td class="num"><span style="color:${col(chg(x, pre[k2]))}">${pct(chg(x, pre[k2]), 0)}</span></td></tr>`).join("")}</tbody></table></div>
      <p class="fm-hint">회사가 연간 보고서에 적은 사업부 구분 그대로입니다(영문 표기).</p>`);
  }
  const src = o.mk === "jp" ? "J-Quants(결산단신 요약), 야후 파이낸스(주가)" : o.mk === "tw" ? "FinMind(대만 증권거래소 주가·분기 실적)" : "Financial Modeling Prep(주가·실적·추정치·사업부 매출)";
  const note = o.mk === "jp" ? "주가는 도쿄 시장 종가(엔)이고, 시가총액은 결산단신의 기말 주식수(자기주식 제외)에 종가를 곱한 값입니다." : o.mk === "tw" ? "주가는 대만 시장 종가(대만달러, 액면분할 조정 없음)이고, 시가총액은 분기 순이익 ÷ EPS로 구한 주식수에 종가를 곱한 근삿값입니다." : "주가는 미국 시장 종가입니다.";
  const RW = LOCAL && o.sym ? st.raw[o.sym] : null;
  if(RW && RW.calls && RW.calls.length){   // 컨콜 원문: 이 PC(localhost)에서만. 공개 사이트에는 파일이 없다
    const cur = RW.calls.find(c => c.q === st.cq[o.sym]) || RW.calls[0], kw = st.ck.trim().toLowerCase();
    const hl = t => { const e = esc(t); if(!kw) return e; const k = esc(st.ck.trim()).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); return e.replace(new RegExp(k, "gi"), x => `<mark>${x}</mark>`); };
    const blocks = cur.t.filter(b => !kw || b[2].toLowerCase().includes(kw)), chars = cur.t.reduce((a, b) => a + b[2].length, 0);
    html += card("컨퍼런스콜 원문", `${esc(cur.q.replace("Q", " Q"))} (회계연도 기준) · 영어 · ${Math.round(chars / 1000)}천 자 · 이 PC에서만 보임`, RW.calls.map(c => `<button class="chip${c === cur ? " on" : ""}" data-glq="${esc(c.q)}">${esc(c.q.slice(2).replace("Q", " Q"))}</button>`).join(""),
      `<input class="cp-add gl-find" data-glk type="search" placeholder="원문에서 낱말 찾기 (Enter)" value="${esc(st.ck)}" autocomplete="off">${kw ? `<small class="fm-mut"> ${blocks.length}개 발언에서 찾음</small>` : ""}
      <div class="gl-raw">${blocks.map(b => `<div class="${/operator/i.test(b[1] + b[0]) ? "op" : /analyst/i.test(b[1]) ? "an" : ""}"><h6>${esc(b[0])}${b[1] && b[1] !== b[0] ? ` <span>${esc(b[1])}</span>` : ""}</h6><p>${hl(b[2])}</p></div>`).join("") || `<p class="fm-hint">찾는 낱말이 없습니다.</p>`}</div>
      <p class="fm-hint">Alpha Vantage에서 받은 실적 컨콜 전문입니다. 이 PC의 사이트 폴더에만 두고 공개 저장소에는 올리지 않습니다. 무료 한도(하루 25건) 안에서 최근 분기부터 차례로 받습니다.</p>`);
  }
  if(o.calls && o.calls.length){
    const body = t => esc(t).split("\n").map(l => !l.trim() ? "" : /^[-•→]/.test(l.trim()) ? `<li>${l.trim().replace(/^[-•→]\s*/, "")}</li>` : `</ul><h6>${l.trim()}</h6><ul>`).join("");
    html += card("컨퍼런스콜 요약", "실적 발표 컨콜을 우리말로 간추린 것 · 원문 아님", "", o.calls.map((c, i) => `<details class="gl-call"${i ? "" : " open"}><summary><time>${esc(c[0].slice(2).replace(/-/g, "."))}</time><b>${esc(c[2])}</b><span>${esc(c[1])}</span></summary><div><ul>${body(c[3])}</ul></div></details>`).join("")
      + `<p class="fm-hint">컨콜이 끝난 뒤 원문을 읽고 숫자와 경영진 발언을 간추린 요약입니다. 시가총액이 큰 미국 상장사의 실적 컨콜만 다루고, 옮겨 적는 과정에서 틀린 곳이 있을 수 있으니 숫자는 회사 발표 자료로 확인하세요.</p>`);
  }
  el.innerHTML = html + chain() + `<p class="fm-hint">자료: ${src}, 이 사이트의 관계표${o.calls && o.calls.length ? ", 스탁나우(컨콜 원문을 읽고 쓴 요약)" : ""}. ${esc(G.built)} 수집. ${note} 원화 시가총액은 받은 날의 환율로 바꾼 값입니다.</p>`;
}
document.addEventListener("click", e => {
  if(!st.el || !st.el.contains(e.target) || e.target.closest("[data-c]")) return;
  const q = k => e.target.closest(`[data-${k}]`);
  let x;
  if((x = q("gln"))){ st.span = +x.dataset.gln; draw(); return; }
  if((x = q("glm"))){ st.mode = x.dataset.glm; draw(); return; }
  if((x = q("glq"))){ st.cq[x.dataset.glsym || (st.G.cos[st.name] || {}).sym] = x.dataset.glq; draw(); return; }
  if((x = q("glgo"))){ location.hash = "#/" + x.dataset.glgo + "/" + encodeURIComponent(st.name); }
});
document.addEventListener("change", e => { const x = e.target.closest && e.target.closest("[data-glk]"); if(!x || !st.el || !st.el.contains(x)) return; st.ck = x.value; draw(); });
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
function loadRaw(){ const o = st.G && st.G.cos[st.name], sym = o && !o.mk && o.sym; if(!LOCAL || !sym || sym in st.raw) return;
  st.raw[sym] = null; fetch("data/calls-raw/" + sym + ".json?d=" + Date.now()).then(r => r.ok ? r.json() : null).catch(() => null).then(j => { st.raw[sym] = j; draw(); }); }
window.Global = {mount(el, D, name){ st.el = el; st.D = D; st.name = name; st.ck = ""; draw(); load().then(() => { draw(); loadRaw(); }); }};
})();
