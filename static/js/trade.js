/* 수출 모니터 탭. 원본: 볼트 _system/tools/valuechain_trade.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   data/trade.json(trade.py가 관세청 품목별·국가별 수출입실적으로 만든다)의 품목별 월간 수출을 보여 주고 관련 종목으로 잇는다.
   valuechain.js가 탭을 열 때 Trade.mount(칸, D)를 부른다. 관계표에 있는 종목은 눌러서 공급망으로 간다. */
(function(){
"use strict";
const VER = ((document.currentScript || {}).src || "").split("?v=")[1] || "";
const st = {el:null, D:null, data:null, err:"", grp:"전체", sort:"y3", sel:null, span:36, known:null};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const col = v => v == null || v === 0 ? "var(--muted)" : v > 0 ? "var(--red)" : "var(--blue)";
const pct = v => v == null ? "—" : (v > 0 ? "+" : "") + (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1)) + "%";
const usd = v => v >= 1e8 ? (v / 1e8).toLocaleString("ko-KR", {maximumFractionDigits: v >= 1e10 ? 0 : 1}) + "억 달러" : Math.round(v / 1e4).toLocaleString("ko-KR") + "만 달러";
const ym = m => m.slice(2, 4) + "." + m.slice(4);
const chg = (a, b) => b > 0 ? (a / b - 1) * 100 : null;
const sum = a => a.reduce((x, y) => x + y, 0);

function load(){
  if(st.data || st.err) return Promise.resolve();
  return fetch("data/trade.json?v=" + VER).then(r => { if(!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { d.items.forEach(calc); st.data = d; }).catch(e => { st.err = "수출 데이터를 불러오지 못했습니다: " + e.message; });
}
// 품목마다: 최근 달 전년비(y1), 최근 3개월 전년비(y3), 단가($/kg)와 그 전년비(py)
function calc(it){
  const n = it.usd.length, u = it.usd, k = it.kg;
  it.last = u[n - 1];
  it.y1 = n > 12 ? chg(u[n - 1], u[n - 13]) : null;
  it.y3 = n >= 15 ? chg(sum(u.slice(n - 3)), sum(u.slice(n - 15, n - 12))) : null;
  it.m1 = n > 1 ? chg(u[n - 1], u[n - 2]) : null;
  it.price = u.map((v, i) => k[i] > 0 ? v / k[i] : null);
  const p3 = (a, b) => { const w = sum(k.slice(a, b)); return w > 0 ? sum(u.slice(a, b)) / w : null; };
  it.p3 = p3(n - 3, n); const q = n >= 15 ? p3(n - 15, n - 12) : null;
  it.py = it.p3 != null && q ? chg(it.p3, q) : null;
}
function spark(it){
  const a = it.usd.slice(-24), mx = Math.max(...a) || 1, w = 96, h = 26;
  const pts = a.map((v, i) => (i / (a.length - 1) * w).toFixed(1) + "," + (h - 2 - v / mx * (h - 4)).toFixed(1)).join(" ");
  return `<svg class="tr-sp" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts}" style="stroke:${col(it.y3)}"/></svg>`;
}
function bars(it){
  const W = 860, H = 300, PL = 58, PR = 12, PT = 16, PB = 30;
  const n = Math.min(st.span, it.m.length), m = it.m.slice(-n), u = it.usd.slice(-n);
  const mx = Math.max(...u) * 1.08 || 1, bw = (W - PL - PR) / n, Y = v => PT + (1 - v / mx) * (H - PT - PB);
  const big = mx >= 1e8, unit = big ? 1e8 : 1e4;
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000].map(x => x * unit / (big ? 10 : 1)).find(x => mx / x <= 5) || mx;
  let g = "";
  for(let v = 0; v <= mx; v += step) g += `<line x1="${PL}" x2="${W - PR}" y1="${Y(v)}" y2="${Y(v)}" class="${v ? "fm-grid" : "fm-axis"}"/><text x="${PL - 6}" y="${Y(v) + 3}" text-anchor="end" class="fm-tick">${(v / unit).toLocaleString("ko-KR", {maximumFractionDigits:1})}</text>`;
  m.forEach((x, i) => {
    const cx = PL + i * bw, yy = Y(u[i]), yr = x.slice(0, 4), lastYr = yr === m[n - 1].slice(0, 4);
    const prev = it.usd[it.m.length - n + i - 12], y = prev > 0 ? chg(u[i], prev) : null;
    g += `<rect x="${(cx + bw * .14).toFixed(1)}" y="${yy.toFixed(1)}" width="${(bw * .72).toFixed(1)}" height="${(H - PB - yy).toFixed(1)}" rx="2" class="tr-bar${lastYr ? " cur" : ""}${i === n - 1 ? " last" : ""}"><title>${ym(x)}  ${usd(u[i])}${y == null ? "" : "  전년 같은 달 대비 " + pct(y)}</title></rect>`;
    if(x.slice(4) === "01" || (i === 0 && +x.slice(4) <= 10)) g += `<text x="${cx + 2}" y="${H - PB + 22}" class="fm-tick tr-yr">${yr}</text>` + (i ? `<line x1="${cx}" x2="${cx}" y1="${PT}" y2="${H - PB + 24}" class="fm-grid"/>` : "");
    if(n <= 24 || +x.slice(4) % 3 === 0) g += `<text x="${cx + bw / 2}" y="${H - PB + 11}" text-anchor="middle" class="fm-tick">${+x.slice(4)}</text>`;
  });
  return `<svg class="fm-svg tr-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(it.name)} 월별 수출액"><text x="${PL}" y="11" class="fm-tick">${big ? "억 달러" : "만 달러"}</text>${g}</svg>`;
}
function priceLine(it){
  const W = 860, H = 150, PL = 58, PR = 12, PT = 16, PB = 22;
  const n = Math.min(st.span, it.m.length), m = it.m.slice(-n), p = it.price.slice(-n), v = p.filter(x => x != null);
  if(v.length < 6) return "";
  let lo = Math.min(...v), hi = Math.max(...v); const pad = (hi - lo) * .12 || hi * .1; lo = Math.max(0, lo - pad); hi += pad;
  const bw = (W - PL - PR) / n, X = i => PL + (i + .5) * bw, Y = x => PT + (hi - x) / (hi - lo) * (H - PT - PB);
  const f = x => x >= 100 ? Math.round(x).toLocaleString("ko-KR") : x.toFixed(x >= 10 ? 1 : 2);
  let g = "", d = "", pen = false;
  for(let i = 0; i <= 3; i++){ const x = lo + (hi - lo) * i / 3; g += `<line x1="${PL}" x2="${W - PR}" y1="${Y(x)}" y2="${Y(x)}" class="fm-grid"/><text x="${PL - 6}" y="${Y(x) + 3}" text-anchor="end" class="fm-tick">${f(x)}</text>`; }
  p.forEach((x, i) => { if(x == null){ pen = false; return; } d += (pen ? "L" : "M") + X(i).toFixed(1) + " " + Y(x).toFixed(1); pen = true;
    g += `<circle cx="${X(i).toFixed(1)}" cy="${Y(x).toFixed(1)}" r="2.6" class="tr-pt"><title>${ym(m[i])}  kg당 ${f(x)}달러</title></circle>`; });
  return `<h4 class="tr-h">수출 단가 <span class="fm-mut">수출액 ÷ 수출 중량, kg당 달러</span></h4><svg class="fm-svg tr-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(it.name)} 수출 단가"><path d="${d}" class="tr-pl"/>${g}</svg>`;
}
function detail(it){
  const n = it.m.length, tot = sum(it.usd.slice(n - 3)), kpi = (l, v, s, c) => `<div class="tr-k"><span>${l}</span><b${c ? ` style="color:${c}"` : ""}>${v}</b>${s ? `<small>${s}</small>` : ""}</div>`;
  const co = c => st.known.has(c) ? `<button class="chip" data-c="${esc(c)}">${esc(c)}</button>` : `<span class="tr-co">${esc(c)}</span>`;
  const top = it.ctry.slice(0, 8), cmx = Math.max(...top.map(c => c[1])) || 1;
  return `<div class="tr-card"><div class="tr-top"><h3>${esc(it.name)}</h3><span class="fm-mut">${esc(it.group)} · HS ${it.hs.map(esc).join(", ")}</span>
      <span class="tr-span">${[12, 24, 36, 48].map(v => `<button class="chip${st.span === v ? " on" : ""}" data-trn="${v}">${v / 12}년</button>`).join("")}</span></div>
    <div class="tr-kpis">${kpi(ym(it.m[n - 1]) + " 수출", usd(it.last), "전월 대비 " + pct(it.m1))}${kpi("전년 같은 달 대비", pct(it.y1), "", col(it.y1))}${kpi("최근 3개월 전년비", pct(it.y3), "3개월 합계 " + usd(tot), col(it.y3))}${kpi("단가 전년비", pct(it.py), it.p3 == null ? "" : "최근 3개월 kg당 " + (it.p3 >= 100 ? Math.round(it.p3).toLocaleString("ko-KR") : it.p3.toFixed(2)) + "달러", col(it.py))}</div>
    <h4 class="tr-h">월별 수출액 <span class="fm-mut">진한 막대 = 올해</span></h4>${bars(it)}${priceLine(it)}
    <div class="tr-two"><div><h4 class="tr-h">어디로 나가나 <span class="fm-mut">최근 3개월</span></h4>
      <table class="tr-t"><tbody>${top.map(c => `<tr><td>${esc(c[0])}</td><td class="tr-bc"><i style="width:${(c[1] / cmx * 100).toFixed(1)}%"></i></td><td class="num">${usd(c[1])}</td><td class="num">${tot ? (c[1] / tot * 100).toFixed(0) : 0}%</td><td class="num" style="color:${col(chg(c[1], c[2]))}">${c[2] > 0 ? pct(chg(c[1], c[2])) : "신규"}</td></tr>`).join("")}</tbody>
      <thead><tr><th>나라</th><th></th><th class="num">수출액</th><th class="num">비중</th><th class="num">전년비</th></tr></thead></table></div>
    <div><h4 class="tr-h">관련 종목 <span class="fm-mut">누르면 공급망으로</span></h4><div class="tr-cos">${it.cos.map(co).join("")}</div>
      <p class="fm-hint">${it.memo ? esc(it.memo) + " " : ""}품목 전체의 통관 수출액이고 회사 한 곳의 매출이 아닙니다. 한 코드에 여러 제품이 섞여 있고 해외 공장 생산분은 빠지므로, 방향을 보는 보조 지표로 씁니다.</p></div></div></div>`;
}
function draw(){
  const el = st.el; if(!el || !el.isConnected) return;
  if(st.err){ el.innerHTML = `<p class="fm-hint">${esc(st.err)}</p>`; return; }
  if(!st.data){ el.innerHTML = `<p class="fm-hint">수출 데이터를 불러오는 중…</p>`; return; }
  const all = st.data.items, groups = ["전체", ...new Set(all.map(i => i.group))];
  const key = {y3: i => i.y3, y1: i => i.y1, py: i => i.py, amt: i => i.last}[st.sort];
  const list = all.filter(i => st.grp === "전체" || i.group === st.grp).sort((a, b) => (key(b) ?? -1e9) - (key(a) ?? -1e9));
  if(st.want){ const w = all.find(i => i.name === st.want); st.want = null; if(w){ st.sel = w; if(!list.includes(w)){ st.grp = "전체"; return draw(); } } }
  if(!list.includes(st.sel)) st.sel = list[0];
  const chip = (attr, k, l, on) => `<button class="chip${on ? " on" : ""}" data-${attr}="${esc(k)}">${esc(l)}</button>`;
  el.innerHTML = `<div class="fm-head">` + groups.map(g => chip("trg", g, g, st.grp === g)).join("")
    + `<span class="fm-mut">정렬</span>` + [["y3","최근 3개월 전년비"],["y1","최근 달 전년비"],["py","단가 전년비"],["amt","수출액"]].map(([k, l]) => chip("trs", k, l, st.sort === k)).join("") + `</div>`
    + `<div class="tr-wrap"><div class="tr-list">` + list.map(i => `<div class="tr-row${i === st.sel ? " on" : ""}" data-tri="${all.indexOf(i)}"><div class="tr-n"><b>${esc(i.name)}</b><small>${esc(i.cos.slice(0, 3).join(" · "))}${i.cos.length > 3 ? " 외" : ""}</small></div>${spark(i)}<div class="tr-v"><b style="color:${col(i.y3)}">${pct(i.y3)}</b><small>${usd(i.last)}</small></div></div>`).join("")
    + `</div><div class="tr-det">${detail(st.sel)}</div></div>`
    + `<p class="fm-hint">자료: 관세청 품목별·국가별 수출입실적(통관 기준, 수출 FOB 달러). ${st.data.last.slice(0, 4)}년 ${+st.data.last.slice(4)}월까지이고 매월 15일쯤 전월 치가 올라옵니다. 최근 달 숫자는 다음 달에 고쳐질 수 있습니다. 목록의 %는 최근 3개월 합계의 전년 같은 기간 대비입니다. ${esc(st.data.built)} 수집.</p>`;
}
document.addEventListener("click", e => {
  if(!st.el || !st.el.contains(e.target) || e.target.closest("[data-c]")) return;
  const q = k => e.target.closest(`[data-${k}]`);
  let x;
  if((x = q("trg"))){ st.grp = x.dataset.trg; return draw(); }
  if((x = q("trs"))){ st.sort = x.dataset.trs; return draw(); }
  if((x = q("trn"))){ st.span = +x.dataset.trn; return draw(); }
  if((x = q("tri"))){ st.sel = st.data.items[+x.dataset.tri]; draw(); if(window.innerWidth < 900) st.el.querySelector(".tr-det").scrollIntoView({behavior:"smooth", block:"start"}); }
});
window.Trade = {mount(el, D, arg){ st.el = el; st.D = D; st.want = arg || null; if(!st.known){ st.known = new Set(); for(const r of D.rows){ st.known.add(r.s); st.known.add(r.c); } } draw(); load().then(draw); }};
})();
