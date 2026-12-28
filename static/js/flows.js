/* 외국인·기관 탭 + 종목 페이지 수급 칸 + 거시·심리의 증시 자금 칸. 원본: 볼트 _system/tools/valuechain_flows.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   data/flows.json·flowline.json(kis_data.py가 한국투자증권 Open API로 만든다). 값은 모두 가공한 비율이다:
   순매수 ÷ 시가총액(%), 연속 순매수 일수, 신용 잔고율, 공매도 비중, 목표주가 평균. 원값(금액·수량)은 싣지 않는다.
   valuechain.js가 탭을 열 때 Flows.mount(칸, D)를 부른다. */
(function(){
"use strict";
const VER = ((document.currentScript || {}).src || "").split("?v=")[1] || "";
const st = {el:null, D:null, data:null, line:null, err:"", win:"20", big:true, grp:""};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const col = v => v > 0 ? "var(--red)" : v < 0 ? "var(--blue)" : "var(--muted)";
const pct = (v, nd) => v == null ? "—" : `<i class="fw-c" style="color:${col(v)}">${v > 0 ? "+" : ""}${v.toFixed(nd == null ? 2 : nd)}%</i>`;
const days = n => n ? `<i class="fw-c" style="color:${col(n)}">${Math.abs(n)}일 ${n > 0 ? "순매수" : "순매도"}</i>` : "—";
const jo = v => (v / 1e4).toFixed(1) + "조";

function load(){
  if(st.data || st.err) return Promise.resolve();
  return fetch("data/flows.json?v=" + VER).then(r => { if(!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    const ix = Object.fromEntries(d.cols.map((k, i) => [k, i]));
    d.get = (code, k) => { const r = d.s[code]; return r ? r[ix[k]] : null; };
    st.data = d;
  }).catch(e => { st.err = "수급 데이터를 불러오지 못했습니다: " + e.message; });
}
function loadLine(){
  if(st.line) return Promise.resolve(st.line);
  return fetch("data/flowline.json?v=" + VER).then(r => r.ok ? r.json() : null).then(d => (st.line = d)).catch(() => null);
}
function rank(title, hint, rows, fmt){
  return `<div class="tr-card fw-card"><h4 class="tr-h" style="margin:0">${title}</h4><p class="fw-hint">${hint}</p><table class="fw-t"><tbody>${rows.map(([code, v, sub], i) => {
    const n = st.data.n[code]; return `<tr><td class="fw-i">${i + 1}</td><td>${st.D.nodes[n] ? `<a href="#/co/${encodeURIComponent(n)}">${esc(n)}</a>` : esc(n)}</td><td class="num">${fmt(v)}</td><td class="num fw-sub">${sub || ""}</td></tr>`; }).join("")
    || `<tr><td class="fm-mut">해당 종목이 없습니다.</td></tr>`}</tbody></table></div>`;
}
function draw(){
  const el = st.el; if(!el || !el.isConnected) return;
  if(st.err){ el.innerHTML = `<p class="fm-hint">${esc(st.err)}</p>`; return; }
  if(!st.data){ el.innerHTML = `<p class="fm-hint">수급 데이터를 불러오는 중…</p>`; return; }
  const d = st.data, w = st.win, g = d.get, codes = Object.keys(d.s).filter(c => !st.big || (d.m[c] || 0) >= 3000);
  const top = (f, n, desc) => codes.map(c => [c, f(c)]).filter(x => x[1] != null && isFinite(x[1])).sort((a, b) => desc === false ? a[1] - b[1] : b[1] - a[1]).slice(0, n || 12);
  const F = c => g(c, "f" + w), O = c => g(c, "o" + w), both = top(c => F(c) > 0 && O(c) > 0 ? F(c) + O(c) : null);
  const grps = [...new Set(d.themes.map(t => t.grp).filter(Boolean))], th = d.themes.filter(t => !st.grp || t.grp === st.grp).map(t => ({...t, f:t["f" + w], o:t["o" + w]})).sort((a, b) => (b.f + b.o) - (a.f + a.o));
  const mx = Math.max(.01, ...th.map(t => Math.max(Math.abs(t.f), Math.abs(t.o))));
  const bar = v => `<div class="fw-bar"><i style="${v >= 0 ? "left:50%" : "right:50%"};width:${Math.abs(v) / mx * 50}%;background:${col(v)}"></i></div>`;
  const y = window.scrollY;
  el.innerHTML = `<div class="fw-bar0"><span class="fm-mut">${d.date} 확정 기준</span><span class="tr-span">${[["5", "5일"], ["20", "20일"]].map(([k, l]) => `<button class="chip${w === k ? " on" : ""}" data-fww="${k}">${l}</button>`).join("")}</span>
      <button class="chip${st.big ? " on" : ""}" data-fwb="1">시총 3,000억 이상만</button></div>
    <div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">테마별 외국인·기관 순매수</h4><span class="fm-mut">${w}일 순매수 합 ÷ 테마 시가총액 · 합계가 큰 순서</span></div>
      <div class="fw-bar0" style="margin-top:8px"><button class="chip${!st.grp ? " on" : ""}" data-fwg="">전체</button>${grps.map(x => `<button class="chip${st.grp === x ? " on" : ""}" data-fwg="${esc(x)}">${esc(x)}</button>`).join("")}</div>
      <div class="scroll"><table class="fw-th"><thead><tr><th>테마</th><th class="num">종목</th><th class="num">외국인</th><th></th><th class="num">기관</th><th></th><th class="num">20일 수익률</th></tr></thead><tbody>
      ${th.map(t => `<tr><th>${esc(t.id)}</th><td class="num fw-sub">${t.n}</td><td class="num">${pct(t.f)}</td><td>${bar(t.f)}</td><td class="num">${pct(t.o)}</td><td>${bar(t.o)}</td><td class="num">${pct(t.r20, 1)}</td></tr>`).join("")}</tbody></table></div></div>
    <div class="fw-grid">
      ${rank("외국인·기관 동반 순매수", `${w}일 동안 둘 다 순매수 · 합계 순`, both.map(([c, v]) => [c, v, `외 ${F(c).toFixed(2)} · 기 ${O(c).toFixed(2)}`]), v => pct(v))}
      ${rank("외국인 순매수 상위", `${w}일 순매수 ÷ 시가총액`, top(F).map(([c, v]) => [c, v, days(g(c, "fs"))]), v => pct(v))}
      ${rank("기관 순매수 상위", `${w}일 순매수 ÷ 시가총액`, top(O).map(([c, v]) => [c, v, days(g(c, "os"))]), v => pct(v))}
      ${rank("외국인 순매도 상위", `${w}일 순매수 ÷ 시가총액`, top(F, 12, false).map(([c, v]) => [c, v, days(g(c, "fs"))]), v => pct(v))}
      ${rank("기관 순매도 상위", `${w}일 순매수 ÷ 시가총액`, top(O, 12, false).map(([c, v]) => [c, v, days(g(c, "os"))]), v => pct(v))}
      ${rank("외국인 연속 순매수", "오늘까지 이어진 날 수", top(c => g(c, "fs")).map(([c, v]) => [c, v, `20일 ${F(c) == null ? "—" : g(c, "f20").toFixed(2) + "%"}`]), v => v + "일")}
      ${rank("신용 잔고율 급증", "20거래일 동안 늘어난 폭(%p)", top(c => g(c, "crd")).map(([c, v]) => [c, v, `잔고율 ${g(c, "cr").toFixed(2)}%`]), v => "+" + v.toFixed(2) + "%p")}
      ${rank("공매도 비중 상위", "최근 20거래일 평균 · 거래대금 중 공매도", top(c => g(c, "sh")).map(([c, v]) => [c, v, ""]), v => v.toFixed(1) + "%")}
      ${rank("목표주가 괴리율 상위", "최근 90일 증권사 3곳 이상 · 평균 목표주가 ÷ 종가", top(c => g(c, "tpn") >= 3 ? g(c, "tpu") : null).map(([c, v]) => [c, v, `${g(c, "tpn")}곳`]), v => pct(v, 1))}
    </div>
    <p class="fm-hint">자료: 한국투자증권 Open API(투자자별 매매·신용잔고·공매도·투자의견)를 가공한 값입니다. 순매수는 금액이 아니라 시가총액 대비 비율이고, 당일 수급은 저녁에 확정돼 다음 날 아침에 반영됩니다. 목표주가는 증권사 의견의 평균일 뿐 추천이 아닙니다. ${esc(d.built)} 수집.</p>`;
  window.scrollTo(0, y);
}
// 종목 페이지 칸
function companyCard(code){
  const d = st.data; if(!d || !d.s[code]) return "";
  const g = k => d.get(code, k), L = st.line && st.line.c[code], k = (l, v, sub) => `<div class="tr-k"><span>${l}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;
  let chart = "";
  if(L){ const W = 860, H = 300, PL = 58, PR = 16, PT = 14, PB = 28, all = L[0].concat(L[1], [0]), n = L[0].length;
    const raw = (Math.max(...all) - Math.min(...all)) / 4 || .01, p10 = Math.pow(10, Math.floor(Math.log10(raw))), step = [1, 2, 2.5, 5, 10].map(m => m * p10).find(x => x >= raw);   // 눈금을 딱 떨어지는 값으로
    const lo = Math.floor(Math.min(...all) / step - 1e-9) * step, hi = Math.ceil(Math.max(...all) / step + 1e-9) * step, sp = hi - lo, dec = step < .1 ? 2 : step < 1 ? 1 : 0;
    const X = i => PL + i / (n - 1) * (W - PL - PR), Y = v => PT + (hi - v) / sp * (H - PT - PB), path = a => a.map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1)).join("");
    let ax = `<line x1="${PL}" x2="${W - PR}" y1="${Y(0)}" y2="${Y(0)}" class="fm-axis"/>`;
    for(let v = lo; v <= hi + step / 2; v += step){ const z = Math.abs(v) < step / 2; ax += `${z ? "" : `<line x1="${PL}" x2="${W - PR}" y1="${Y(v)}" y2="${Y(v)}" class="fm-grid"/>`}<text x="${PL - 8}" y="${Y(v) + 4}" text-anchor="end" class="fm-tick">${z ? "0" : (v > 0 ? "+" : "") + v.toFixed(dec)}%</text>`; }
    const gap = Math.max(1, Math.round(n / 6));
    for(let i = n - 1; i >= 0; i -= gap) ax += `<line x1="${X(i)}" x2="${X(i)}" y1="${H - PB}" y2="${H - PB + 4}" class="fm-grid"/><text x="${X(i)}" y="${H - 8}" text-anchor="${i === n - 1 ? "end" : "middle"}" class="fm-tick">${st.line.dates[i].slice(5).replace("-", ".")}</text>`;
    const dot = (a, cls) => `<circle cx="${X(n - 1)}" cy="${Y(a[n - 1])}" r="3.5" class="fw-dot ${cls}"/>`;
    chart = `<svg class="fm-svg cp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="누적 순매수">${ax}<path d="${path(L[0])}" class="fw-l fw-f"/><path d="${path(L[1])}" class="fw-l fw-o"/>${dot(L[0], "fw-f")}${dot(L[1], "fw-o")}</svg>
      <div class="mc-leg"><span><i class="fw-fi"></i>외국인</span><span><i class="fw-oi"></i>기관</span><span class="fm-mut">최근 ${n}거래일 누적 순매수 ÷ 시가총액</span></div>`; }
  return `<div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">외국인·기관 수급</h4><span class="fm-mut">${d.date} 확정 기준 · 순매수 ÷ 시가총액</span></div>
    <div class="tr-kpis">${k("외국인 5일", pct(g("f5")), days(g("fs")))}${k("외국인 20일", pct(g("f20")), "60일 " + pct(g("f60")))}${k("기관 5일", pct(g("o5")), days(g("os")))}${k("기관 20일", pct(g("o20")), "60일 " + pct(g("o60")))}
      ${k("신용 잔고율", g("cr") == null ? "—" : g("cr").toFixed(2) + "%", g("crd") == null ? "" : "20일 " + (g("crd") > 0 ? "+" : "") + g("crd").toFixed(2) + "%p")}${k("공매도 비중", g("sh") == null ? "—" : g("sh").toFixed(1) + "%", "20일 평균")}
      ${g("tpn") ? k("목표주가 평균", g("tp").toLocaleString("ko-KR") + "원", `${g("tpn")}곳 · 종가 대비 ${pct(g("tpu"), 1)}`) : ""}</div>${chart}
    <p class="fm-hint">개인 20일 ${pct(g("p20"))}. 한국투자증권 Open API 자료를 시가총액 대비 비율로 가공했습니다. 목표주가는 최근 90일 증권사 의견의 평균입니다.</p></div>`;
}
// 거시·심리 탭 칸: 증시 자금
function fundsCard(){
  const d = st.data; if(!d || !d.funds || d.funds.length < 30) return "";
  const F = d.funds, last = F[F.length - 1], m1 = F[Math.max(0, F.length - 21)], pos = i => Math.round(F.filter(r => r[i] <= last[i]).length / F.length * 100);
  // 왼쪽 축 = 고객예탁금, 오른쪽 축 = 신용융자 잔고(둘 다 조 원). 눈금 칸 수를 맞춰 가로선을 함께 쓴다
  const W = 860, H = 320, PL = 50, PR = 50, PT = 16, PB = 28, n = F.length, X = i => PL + i / (n - 1) * (W - PL - PR);
  const axis = i => { const v = F.map(r => r[i] / 1e4), lo = Math.min(...v), hi = Math.max(...v), raw = (hi - lo) / 4 || 1, p10 = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * p10).find(x => x >= raw), base = Math.floor(lo / step) * step; return {v, step, base, n: Math.ceil((hi - base) / step - 1e-9)}; };
  const A = axis(1), B = axis(2), N = Math.max(A.n, B.n), Y = (a, x) => PT + (1 - (x - a.base) / (a.step * N)) * (H - PT - PB), fmt = (a, x) => (a.step < 1 ? x.toFixed(1) : Math.round(x)) + "조";
  let ax = "", lastM = "";
  for(let j = 0; j <= N; j++){ const y = Y(A, A.base + A.step * j);
    ax += `<line x1="${PL}" x2="${W - PR}" y1="${y}" y2="${y}" class="fm-grid"/><text x="${PL - 8}" y="${y + 4}" text-anchor="end" class="fm-tick fw-ot">${fmt(A, A.base + A.step * j)}</text><text x="${W - PR + 8}" y="${y + 4}" class="fm-tick fw-ft">${fmt(B, B.base + B.step * j)}</text>`; }
  F.forEach((r, i) => { const m = r[0].slice(0, 7); if(m !== lastM && i && (+m.slice(5) - 1) % 3 === 0 && X(i) > PL + 24 && X(i) < W - PR - 24) ax += `<line x1="${X(i)}" x2="${X(i)}" y1="${H - PB}" y2="${H - PB + 4}" class="fm-grid"/><text x="${X(i)}" y="${H - 8}" text-anchor="middle" class="fm-tick">${m.slice(2).replace("-", ".")}</text>`; lastM = m; });
  const line = (a, cls) => `<path d="${a.v.map((x, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(a, x).toFixed(1)).join("")}" class="fw-l ${cls}"/><circle cx="${X(n - 1)}" cy="${Y(a, a.v[n - 1])}" r="3.5" class="fw-dot ${cls}"/>`;
  const k = (l, v, sub) => `<div class="tr-k"><span>${l}</span><b>${v}</b><small>${sub}</small></div>`, ch = (a, b) => { const x = (a / b - 1) * 100; return `한 달 전보다 ${pct(x, 1)}`; };
  return `<div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">증시 자금 (빚투)</h4><span class="fm-mut">${last[0]} · 최근 ${F.length}거래일</span></div>
    <div class="tr-kpis">${k("고객예탁금", jo(last[1]), `${ch(last[1], m1[1])} · 기간 중 ${pos(1)}%`)}${k("신용융자 잔고", jo(last[2]), `${ch(last[2], m1[2])} · 기간 중 ${pos(2)}%`)}
      ${k("신용 ÷ 예탁금", (last[2] / last[1] * 100).toFixed(1) + "%", `한 달 전 ${(m1[2] / m1[1] * 100).toFixed(1)}%`)}${k("미수금", (last[3] / 1e4).toFixed(2) + "조", ch(last[3], m1[3]))}</div>
    <svg class="fm-svg cp-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="증시 자금 흐름">${ax}${line(A, "fw-o")}${line(B, "fw-f")}</svg>
    <div class="mc-leg"><span><i class="fw-oi"></i>고객예탁금 (왼쪽 축)</span><span><i class="fw-fi"></i>신용융자 잔고 (오른쪽 축)</span><span class="fm-mut">${F[0][0]} ~ ${last[0]} · 단위 조 원</span></div>
    <p class="fm-hint">신용융자가 예탁금보다 빨리 늘면 빚으로 산 주식이 많아졌다는 뜻이고, 급락 때 반대매매 물량이 됩니다. 금융투자협회 집계(한국투자증권 Open API).</p></div>`;
}
document.addEventListener("click", e => {
  if(!st.el || !st.el.contains(e.target)) return;
  let x = e.target.closest("[data-fww]"); if(x){ st.win = x.dataset.fww; draw(); return; }
  x = e.target.closest("[data-fwb]"); if(x){ st.big = !st.big; draw(); return; }
  x = e.target.closest("[data-fwg]"); if(x){ st.grp = x.dataset.fwg; draw(); }
});
window.Flows = {mount(el, D){ st.el = el; st.D = D; draw(); load().then(draw); },
  company(code){ return Promise.all([load(), loadLine()]).then(() => companyCard(code)); },
  stock(code){ return load().then(() => { const d = st.data; return d && d.s[code] ? Object.fromEntries(d.cols.map((k, i) => [k, d.s[code][i]])) : null; }); },
  funds(){ return load().then(fundsCard); }};
})();
