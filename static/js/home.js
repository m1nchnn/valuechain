/* 홈 탭. 원본: 볼트 _system/tools/valuechain_home.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   처음 온 사람이 무엇을 볼 수 있는지 알고 바로 들어가게 하는 화면이다: 기업 검색, 먼저 볼 세 가지, 지금 시장 요약, 전체 메뉴.
   새 데이터 파일은 없다. data/flowmap.json(수급 지도), data/issues.json(이슈 포착), data/events.json(일정)을 받아 몇 줄씩만 보여 준다.
   valuechain.js가 탭을 열 때 Home.mount(칸, D, {groups, stats, suggest})를 부른다. */
(function(){
"use strict";
const VER = ((document.currentScript || {}).src || "").split("?v=")[1] || "";
const st = {el:null, D:null, info:null, flow:null, iss:null, ev:null, p:null};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const num = n => Number(n).toLocaleString("ko-KR");
const sg = (v, d = 1) => v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(d);
const cls = v => v == null || v === 0 ? "" : v > 0 ? "fm-up" : "fm-dn";
const WD = "일월화수목금토";
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const mdw = s => { const d = new Date(s + "T00:00:00"); return (d.getMonth() + 1) + "." + d.getDate() + " (" + WD[d.getDay()] + ")"; };
const DIRC = {"호재":"up", "악재":"down", "중립":"flat"};
const PICK = ["삼성전자", "SK하이닉스", "한화에어로스페이스", "HD현대일렉트릭", "LG에너지솔루션", "현대차", "한미반도체", "두산에너빌리티"];

function load(){
  if(st.p) return st.p;
  const get = f => fetch("data/" + f + "?v=" + VER).then(r => r.ok ? r.json() : null).catch(() => null);
  st.p = Promise.all([window.Flowmap ? Flowmap.get().catch(() => null) : get("flowmap.json"), get("issues.json"), get("events.json")])
    .then(([f, i, e]) => { st.flow = f; st.iss = i; st.ev = e; });
  return st.p;
}
const card = (title, sub, body, href, more) => `<section class="hm-card"><header><h3>${title}</h3><span>${sub}</span></header>${body}<a class="hm-more" href="${href}">${more} →</a></section>`;
const wait = `<p class="hm-wait">불러오는 중…</p>`;

function flowCard(){
  const f = st.flow, t = f && f.themes ? f.themes.slice().sort((a, b) => b.y - a.y) : null;
  const row = x => `<a class="hm-row" href="#/flow"><b>${esc(x.id)}</b><span class="hm-sub">${x.n}종목</span><span class="hm-num ${cls(x.r20)}">${sg(x.r20)}%</span></a>`;
  return card("돈이 더 붙는 테마", f ? `${esc(f.date)} 종가 · 20일 수익률` : "", t ? `<div class="hm-list">${t.slice(0, 5).map(row).join("")}</div><p class="hm-cap">돈이 덜 붙는 테마</p><div class="hm-list">${t.slice(-3).reverse().map(row).join("")}</div>` : wait,
    "#/flow", "수급 지도에서 테마 53개 보기");
}
function issueCard(){
  const d = st.iss, s = d && d.stories ? d.stories.slice(0, 5) : null;
  return card("최근 이슈", d && d.days ? `${esc(d.days[0].slice(5).replace("-", "."))} ~ ${esc(d.days[d.days.length - 1].slice(5).replace("-", "."))} 증권 속보` : "",
    s ? `<div class="hm-list">${s.map(x => `<a class="hm-row" href="#/issue"><span class="is-dir ${DIRC[x.dir] || "flat"}">${esc(x.dir)}</span><b>${esc(x.title)}</b><span class="hm-sub hm-r">${esc(x.theme)} · ${x.ids.length}건</span></a>`).join("")}</div>` : wait,
    "#/issue", "이슈 포착에서 이야기별로 보기");
}
function eventCard(){
  const d = st.ev, today = iso(new Date());
  const ev = d && d.events ? d.events.filter(e => e.d >= today).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (b.big ? 1 : 0) - (a.big ? 1 : 0)).slice(0, 6) : null;
  return card("다가오는 일정", "매크로 · 실적 · 수출 · 학회", ev ? (ev.length ? `<div class="hm-list">${ev.map(e => `<a class="hm-row" href="#/cal"><span class="hm-date">${mdw(e.d)}</span><b${e.big ? "" : ` class="hm-thin"`}>${esc(e.t)}</b><span class="hm-sub hm-r">${esc(e.k)}</span></a>`).join("")}</div>` : `<p class="hm-wait">받아 둔 일정이 없습니다.</p>`) : wait,
    "#/cal", "일정에서 시나리오와 관련 종목 보기");
}
function draw(){
  if(!st.el) return;
  const D = st.D, S = st.info.stats, prods = Object.entries(D.prods || {});
  const picks = PICK.filter(n => D.nodes[n]);
  const first = picks[0] || Object.keys(D.nodes)[0];
  const q = st.el.querySelector("#hq"), keep = q && document.activeElement === q ? [q.value, q.selectionStart] : null;
  st.el.innerHTML = `
  <section class="hm-hero">
    <h1>Market Lens</h1>
    <p>국내 상장사 <b>${num(S.pages)}곳</b>의 주가·실적·컨센서스와, 공시·기사로 확인한 납품 관계 <b>${num(S.rel)}건</b>을 한 곳에서 봅니다.</p>
    <form class="hm-search" id="hf"><input id="hq" placeholder="기업명이나 종목코드 (예: 삼성전기, 009150)" autocomplete="off" aria-label="기업 검색"><button type="submit">검색</button></form>
    <div class="hm-pick"><span>많이 찾는 기업</span>${picks.map(n => `<button class="chip" data-c="${esc(n)}">${esc(n)}</button>`).join("")}</div>
  </section>
  <h2 class="hm-h">먼저 볼 세 가지</h2>
  <div class="hm-three">
    <a class="hm-step" href="#/splc/${encodeURIComponent(first)}"><i>1</i><b>기업의 공급사와 고객사</b><p>회사를 검색하면 누구에게서 사 오고 누구에게 파는지, 근거가 된 공시·기사와 함께 나옵니다. 주가·실적·증권사 추정은 종목 페이지에 있습니다.</p><span>${esc(first)} 공급망 보기 →</span></a>
    <a class="hm-step" href="#/prod"><i>2</i><b>제품이 만들어지는 순서</b><p>${prods.length ? esc(prods.map(([, v]) => v.name).join(" · ")) : "제품"} 같은 제품을 공정 순서대로 놓고, 단계마다 어떤 품목을 누가 납품하는지 봅니다.</p><span>제품 체인 보기 →</span></a>
    <a class="hm-step" href="#/flow"><i>3</i><b>돈이 더 붙는 테마</b><p>테마 53개를 시장 대비 강도와 거래대금으로 한 장에 놓았습니다. 오르면서 거래가 시장보다 더 붙는 테마와 덜 붙는 테마가 갈립니다.</p><span>수급 지도 보기 →</span></a>
  </div>
  <h2 class="hm-h">지금 시장</h2>
  <div class="hm-now">${flowCard()}${issueCard()}${eventCard()}</div>
  <h2 class="hm-h">전체 메뉴</h2>
  <div class="hm-menu">${st.info.groups.filter(g => g[0] !== "home").map(g => `<section class="hm-grp"><h3>${esc(g[1])}</h3>${g[2].map(([k, l, d]) => `<a href="#/${k}"><b>${esc(l)}</b><span>${esc(d)}</span></a>`).join("")}</section>`).join("")}</div>
  <p class="hm-stat">공급망에 있는 기업 ${num(S.cos)}곳 · 관계 ${num(S.rel)}건(진행 중 ${S.pend}건 따로) · 공시·정기보고서가 근거인 관계 ${S.hard}% · 갱신 ${esc(S.built)}</p>`;
  const nq = st.el.querySelector("#hq");
  st.info.suggest(nq);
  if(keep){ nq.value = keep[0]; nq.focus(); nq.setSelectionRange(keep[1], keep[1]); }
}
window.Home = {mount(el, D, info){ st.el = el; st.D = D; st.info = info; draw(); load().then(() => { if(st.el && st.el.isConnected) draw(); }); }};
})();
