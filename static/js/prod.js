/* 제품 체인 탭. 원본: 볼트 _system/tools/valuechain_prod.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   제품 하나를 공정 순서대로 놓고(단계 → 품목 → 공급사) 만드는 회사마다 누가 넣는지 나란히 보여 준다.
   구조는 D.prods(valuechain_site.py가 _system/valuechain-products.json에서 옮긴다), 근거는 관계표(D.rows)에서 찾는다.
   valuechain.js가 탭을 열 때 Prod.mount(칸, D, 제품 이름)을 부른다. 회사 이름을 누르면 공급망으로 간다. */
(function(){
"use strict";
const st = {el:null, D:null, key:null, sel:null, view:"all", idx:null};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const KC = {"공시":"green","사업보고서":"green","뉴스":"cyan","보고서":"amber","회사 IR":"blue","업계 통용":"blue","탐방":"purple"};
const cap = w => { if(!w) return ""; const e = Math.round(w / 1e8), jo = Math.floor(e / 10000), r = e % 10000; return jo >= 10 ? jo + "조" : jo ? (e / 10000).toFixed(1) + "조" : r.toLocaleString("ko-KR") + "억"; };
const tag = v => typeof v === "string" ? {p: v} : (v || {});
const words = it => it.kw || it.n.split(/[·\s()\/]+/).filter(w => w.length >= 2);

function pairs(){
  if(st.idx) return st.idx;
  st.idx = new Map();
  for(const r of st.D.rows){ const k = r.s + "|" + r.c; if(!st.idx.has(k)) st.idx.set(k, []); st.idx.get(k).push(r); }
  return st.idx;
}
// 관계표에서 이 칸의 근거 줄을 고른다: 품목 낱말이 걸리는 줄 → 확정 관계 → 진행 중
function rowOf(s, c, kw){
  const rs = pairs().get(s + "|" + c) || [];
  const hit = r => kw.some(w => r.item.includes(w) || r.evs.some(x => (x.item || "").includes(w)));
  return rs.find(r => hit(r) && !r.stage) || rs.find(hit) || rs.find(r => !r.stage) || rs[0] || null;
}
// 칸 하나의 상태: 납품 / 일반(이 제품 라인인지는 근거에 없음) / 진행 중 단계
function cell(sup, mk, it){
  const t = tag(sup.to[mk]), r = rowOf(sup.s, mk, words(it));
  const stage = t.st || (r && r.stage) || "";
  // 마지막 근거 날짜: 기준일보다 1년 넘게 오래됐으면 칩에 연도를 붙여 지금과 다를 수 있음을 알린다
  const last = r ? [r.date, ...r.evs.map(x => x.date)].filter(Boolean).sort().pop() || "" : "";
  return {t, r, stage, gen: !!t.g, live: !stage, last, old: !!last && !!st.cut && last < st.cut};
}
const listed = n => !!(st.D.nodes[n] || {}).ticker;
const show = (sup, mk, it) => { const c = cell(sup, mk, it); return (st.view !== "kr" || listed(sup.s)) && (st.view !== "live" || c.live); };

function chip(P, si, ii, ui, mk){
  const it = P.stages[si].items[ii], sup = it.sup[ui], c = cell(sup, mk, it), id = [si, ii, ui, mk].join("|"), nd = st.D.nodes[sup.s] || {};
  return `<button class="pc-chip${listed(sup.s) ? " kr" : ""}${c.stage ? " pend" : ""}${c.gen ? " gen" : ""}${st.sel === id ? " on" : ""}" data-pcs="${esc(id)}"><b>${esc(sup.s)}</b>${c.t.p ? `<i>${esc(c.t.p)}</i>` : ""}${c.stage ? `<em>${esc(c.stage)}</em>` : ""}${listed(sup.s) && nd.mcap ? `<small>${cap(nd.mcap)}</small>` : ""}${c.old ? `<u title="마지막 근거 ${esc(c.last)}">'${esc(c.last.slice(2, 4))}</u>` : ""}</button>`;
}
function evidence(r){
  const one = (k, d, s, u, item) => `<li><span class="badge" style="color:var(--${KC[k] || "muted"})">${esc(k)}</span> <span class="pc-d">${esc(d)}</span> ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(s)}</a>` : esc(s)}${item ? ` <small>· ${esc(item)}</small>` : ""}</li>`;
  return `<ul class="pc-ev">${one(r.kind, r.date, r.src, r.url, "")}${r.evs.map(x => one(x.kind, x.date, x.src, x.url, x.item)).join("")}</ul>`;
}
function detail(P){
  const [si, ii, ui, mk] = st.sel.split("|"), it = P.stages[si].items[ii], sup = it.sup[ui], c = cell(sup, mk, it), nd = st.D.nodes[sup.s] || {}, r = c.r;
  const state = c.stage ? `진행 중 · ${esc(c.stage)}` : c.gen ? `납품 · ${esc(P.name)} 라인인지는 근거에 없음` : "납품";
  return `<div class="pc-det"><div class="pc-dh"><b>${esc(sup.s)}</b> → <b>${esc(mk)}</b><span class="pc-state${c.stage ? " pend" : ""}">${state}</span>${c.t.p ? `<span class="pc-pos">${esc(c.t.p)}</span>` : ""}${c.old ? `<span class="pc-oldn">마지막 근거 ${esc(c.last.slice(0, 7))} · 지금과 다를 수 있음</span>` : ""}
      <span class="pc-go"><button class="lnk" data-c="${esc(sup.s)}">공급망 →</button>${listed(sup.s) ? `<a class="lnk" href="#/co/${encodeURIComponent(sup.s)}">종목 페이지 →</a>` : ""}</span></div>
    ${nd.sector || nd.prod ? `<p class="pc-about">${esc(nd.sector || nd.prod)}${listed(sup.s) && nd.mcap ? ` · 시가총액 ${cap(nd.mcap)}` : ""}</p>` : ""}
    ${sup.note ? `<p class="pc-note">${esc(sup.note)}</p>` : ""}
    ${r ? `<p class="pc-ri">관계표 품목: <b>${esc(r.item)}</b>${r.xt ? ` · 이 고객 비중 ${esc(r.xt)}` : ""}</p>${evidence(r)}` : ""}</div>`;
}
function stageCard(P, si){
  const S = P.stages[si], mks = P.makers.map(m => m.n);
  const rows = S.items.map((it, ii) => {
    const cells = mks.map(mk => { const a = it.sup.map((s, ui) => s.to[mk] != null && show(s, mk, it) ? chip(P, si, ii, ui, mk) : "").join(""); const own = it.own && it.own[mk] ? `<span class="pc-own">${esc(it.own[mk])}</span>` : ""; return `<div class="pc-c" data-mk="${esc(mk)}">${own}${a || (own ? "" : `<span class="pc-none">확인된 곳 없음</span>`)}</div>`; }).join("");
    const open = st.sel && st.sel.startsWith(si + "|" + ii + "|") ? detail(P) : "";
    return `<div class="pc-row"><div class="pc-it"><b>${esc(it.n)}</b>${it.about ? `<small>${esc(it.about)}</small>` : ""}</div>${cells}</div>${it.why ? `<div class="pc-why">${it.why.map(w => `<span>${esc(w[0])}${w[3] ? ` <a href="${esc(w[3])}" target="_blank" rel="noopener">${esc(w[1])} ${esc(w[2])}</a>` : ""}</span>`).join("")}</div>` : ""}${open}`;
  }).join("");
  return `<section class="tr-card pc-stage" id="pc-s${si}"><div class="pc-sh"><span class="pc-no">${si + 1}</span><div><h3>${esc(S.n)}</h3><p>${esc(S.about || "")}</p></div></div>
    <div class="pc-grid"><div class="pc-row pc-head"><div class="pc-it">품목</div>${P.makers.map(m => `<div class="pc-c"><b>${esc(m.n)}</b>${P.headHow && m.how ? `<small>${esc(m.how)}</small>` : ""}</div>`).join("")}</div>${rows}</div>
    ${S.diff ? `<p class="fm-hint">${esc(S.diff)}</p>` : ""}</section>`;
}
function draw(){
  const el = st.el, D = st.D, all = D.prods || {}, keys = Object.keys(all);
  if(!keys.length){ el.innerHTML = `<p class="fm-hint">제품 체인 데이터가 없습니다.</p>`; return; }
  if(!all[st.key]) st.key = keys[0];
  const P = all[st.key], mks = P.makers.map(m => m.n);
  st.cut = P.asof ? (parseInt(P.asof.slice(0, 4), 10) - 1) + P.asof.slice(4) : "";
  // 걸린 회사 세기
  const cos = new Map();
  P.stages.forEach((S, si) => S.items.forEach(it => it.sup.forEach(s => { const m = mks.filter(mk => s.to[mk] != null); if(!m.length) return; const o = cos.get(s.s) || {st: new Set(), it: [], mk: new Set(), live: false}; o.st.add(si); o.it.push(it.n); m.forEach(mk => { o.mk.add(mk); if(cell(s, mk, it).live) o.live = true; }); cos.set(s.s, o); })));
  const kr = [...cos].filter(([n]) => listed(n));
  const sh = P.share, shv = sh ? sh.v : {};
  const head = `<section class="tr-card pc-top"><div class="pc-tt"><div><h2>${esc(P.name)} <small>${esc(P.full || "")}</small></h2><p>${esc(P.about || "")}</p></div>
      <div class="pc-cnt"><div><b>${P.stages.length}</b><span>공정 단계</span></div><div><b>${P.stages.reduce((a, S) => a + S.items.length, 0)}</b><span>품목</span></div><div><b>${cos.size}</b><span>공급사</span></div><div><b>${kr.length}</b><span>국내 상장사</span></div></div></div>
    <div class="pc-flow">${P.stages.map((S, i) => `<button data-pcg="${i}"><i>${i + 1}</i>${esc(S.n)}</button>`).join(`<span>›</span>`)}<span>›</span><button class="mk" data-pcg="mk">${esc(P.makerLabel || "만드는 회사")}</button><span>›</span><button class="mk" data-pcg="dn">${esc(P.downLabel || "고객")}</button></div>
    <div class="fm-head pc-view"><span class="fm-mut">보기</span>${[["all", "전체"], ["kr", "국내 상장사만"], ["live", "납품 중인 곳만"]].map(([k, l]) => `<button class="chip${st.view === k ? " on" : ""}" data-pcv="${k}">${l}</button>`).join("")}
      <span class="pc-leg"><i class="kr"></i>국내 상장사 <i></i>비상장·해외 <i class="pend"></i>평가·개발 단계 <i class="gen"></i>납품하지만 ${esc(P.name)} 라인인지는 근거에 없음 <u class="pc-oldl">'24</u>마지막 근거가 1년 넘음(그 연도)</span></div></section>`;
  const pick = keys.length > 1 ? `<div class="fm-head pc-pick"><span class="fm-mut">제품</span>${keys.map(k => `<button class="chip${k === st.key ? " on" : ""}" data-pck="${esc(k)}">${esc(all[k].name)}</button>`).join("")}</div>` : "";
  const makers = `<section class="tr-card pc-stage" id="pc-smk"><div class="pc-sh"><span class="pc-no mk">▣</span><div><h3>${esc(P.makerLabel || "만드는 회사")}</h3><p>${esc(P.makerAbout || "")}</p></div></div>
    <div class="pc-mk">${P.makers.map(m => `<div class="pc-m"><button class="lnk" data-c="${esc(m.n)}">${esc(m.n)}</button>${shv[m.n] != null ? `<b>${shv[m.n]}%</b><div class="pc-bar"><i style="width:${Math.min(100, shv[m.n])}%"></i></div>` : ""}${m.how ? `<span>${esc(m.how)}</span>` : ""}${m.note ? `<small>${esc(m.note)}</small>` : ""}</div>`).join("")}</div>
    ${sh ? `<p class="fm-hint">점유율: ${esc(sh.t)} · ${sh.url ? `<a href="${esc(sh.url)}" target="_blank" rel="noopener">${esc(sh.src)} ${esc(sh.date)}</a>` : esc(sh.src + " " + sh.date)}</p>` : ""}</section>`;
  const dn = (P.down || []).filter(d => mks.some(mk => d.from[mk] != null));
  const down = dn.length || (P.path || []).length ? `<section class="tr-card pc-stage" id="pc-sdn"><div class="pc-sh"><span class="pc-no mk">→</span><div><h3>${esc(P.downLabel || "고객")}</h3><p>${esc(P.downAbout || "")}</p></div></div>
    <div class="pc-grid"><div class="pc-row pc-head"><div class="pc-it">고객 · 쓰이는 곳</div>${P.makers.map(m => `<div class="pc-c"><b>${esc(m.n)}</b>${P.headHow && m.how ? `<small>${esc(m.how)}</small>` : ""}</div>`).join("")}</div>
    ${dn.map(d => `<div class="pc-row"><div class="pc-it"><button class="lnk" data-c="${esc(d.n)}">${esc(d.n)}</button>${d.what ? `<small>${esc(d.what)}</small>` : ""}</div>${mks.map(mk => { if(d.from[mk] == null) return `<div class="pc-c" data-mk="${esc(mk)}"><span class="pc-none">확인된 곳 없음</span></div>`; const t = tag(d.from[mk]), r = rowOf(mk, d.n, [P.name]); return `<div class="pc-c" data-mk="${esc(mk)}"><span class="pc-dn${t.st || (r && r.stage) ? " pend" : ""}">${esc(t.p || "공급")}${t.st || (r && r.stage) ? ` · ${esc(t.st || r.stage)}` : ""}${r && r.url ? ` <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.kind)} ${esc(r.date.slice(0, 7))}</a>` : r ? ` <small>${esc(r.kind)} ${esc(r.date.slice(0, 7))}</small>` : ""}</span></div>`; }).join("")}</div>`).join("")}</div>
    ${(P.path || []).map(w => `<p class="fm-hint">${esc(w[0])}${w[3] ? ` <a href="${esc(w[3])}" target="_blank" rel="noopener">${esc(w[1])} ${esc(w[2])}</a>` : ""}</p>`).join("")}</section>` : "";
  const table = kr.length ? `<section class="tr-card pc-stage"><div class="pc-sh"><span class="pc-no mk">KR</span><div><h3>이 체인의 국내 상장사 ${kr.length}곳</h3><p>공정 순서대로 놓았습니다. 회사 이름을 누르면 공급망으로 갑니다.</p></div></div>
    <div class="scroll"><table class="cp-t pc-kr"><thead><tr><th>회사</th><th>단계</th><th>품목</th><th>넣는 곳</th><th class="num">시가총액</th></tr></thead><tbody>
    ${kr.sort((a, b) => Math.min(...a[1].st) - Math.min(...b[1].st) || ((D.nodes[b[0]] || {}).mcap || 0) - ((D.nodes[a[0]] || {}).mcap || 0)).map(([n, o]) => `<tr><th><button class="lnk" data-c="${esc(n)}">${esc(n)}</button>${o.live ? "" : ` <span class="pc-state pend">평가·개발</span>`}</th><td>${[...o.st].map(i => esc(P.stages[i].n)).join(", ")}</td><td>${esc([...new Set(o.it)].join(", "))}</td><td>${mks.map(mk => `<span class="pc-dot${o.mk.has(mk) ? " on" : ""}">${esc(mk)}</span>`).join("")}</td><td class="num">${cap((D.nodes[n] || {}).mcap) || "—"}</td></tr>`).join("")}</tbody></table></div></section>` : "";
  el.style.setProperty("--mk", P.makers.length);
  el.innerHTML = pick + head + P.stages.map((S, i) => stageCard(P, i)).join("") + makers + down + table
    + `<p class="fm-hint">${esc(P.asof)} 기준. 칸에 놓인 회사는 모두 관계표에 근거가 있는 납품 관계이고, 회사를 누르면 근거가 열립니다. 빈칸은 납품이 없다는 뜻이 아니라 공시·보도로 확인하지 못했다는 뜻입니다. 품목 아래 한 줄은 그 품목의 구도를 적은 기사이고 날짜가 오래된 것은 지금과 다를 수 있습니다. 지위(주력·독점 등)는 근거 기사·공시의 표현을 옮긴 것입니다.</p>`;
}
document.addEventListener("click", e => {
  if(!st.el || !st.el.contains(e.target) || e.target.closest("[data-c]")) return;
  const q = k => e.target.closest(`[data-${k}]`);
  let x;
  if((x = q("pcs"))){ st.sel = st.sel === x.dataset.pcs ? null : x.dataset.pcs; return draw(); }
  if((x = q("pcv"))){ st.view = x.dataset.pcv; st.sel = null; return draw(); }
  if((x = q("pck"))){ location.hash = "#/prod/" + encodeURIComponent(x.dataset.pck); return; }
  if((x = q("pcg"))){ const t = st.el.querySelector("#pc-s" + x.dataset.pcg); if(t) window.scrollTo({top: t.getBoundingClientRect().top + window.scrollY - 70, behavior: "smooth"}); }
});
window.Prod = {mount(el, D, arg){ st.el = el; st.D = D; if(arg && (D.prods || {})[arg] && arg !== st.key){ st.key = arg; st.sel = null; } draw(); }};
})();
