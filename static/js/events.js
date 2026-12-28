/* 일정 탭. 원본: 볼트 _system/tools/valuechain_events.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   data/events.json(events.py: 매크로·미국 실적·국내 실적 예상·수출·만기) + data/issues.json의 sched(issues.py: 뉴스에서 뽑은 일정, 글은 AI가 씀).
   valuechain.js가 탭을 열 때 Events.mount(칸, D, 인자)를 부른다. */
(function(){
"use strict";
const VER = ((document.currentScript || {}).src || "").split("?v=")[1] || "";
const KINDS = ["매크로", "미국 실적", "국내 실적", "수출", "수급", "뉴스", "기업 일정", "반도체 행사", "바이오 행사"];
const st = {el:null, D:null, ev:null, err:"", kind:"", sel:null, big:false, built:""};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const WD = "일월화수목금토";
const date = s => new Date(s + "T00:00:00");
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const md = s => +s.slice(5, 7) + "." + s.slice(8, 10);
const today = () => iso(new Date());
const dday = s => { const n = Math.round((date(s) - date(today())) / 864e5); return n === 0 ? "오늘" : n > 0 ? "D-" + n : "지남"; };
const until = e => e.e && e.e > e.d ? e.e : e.d;   // 여러 날 열리는 행사는 끝나는 날
const when = e => e.d < today() && until(e) >= today() ? "진행 중" : dday(e.d);

function load(){
  if(st.ev || st.err) return Promise.resolve();
  const get = f => fetch("data/" + f + "?v=" + VER).then(r => r.ok ? r.json() : null).catch(() => null);
  return Promise.all([get("events.json"), get("issues.json")]).then(([a, b]) => {
    if(!a && !b){ st.err = "일정 데이터를 불러오지 못했습니다."; return; }
    const t = today(), ev = (a ? a.events : []).slice();
    ((b && b.sched) || []).forEach(s => ev.push({d:s.date, t:s.title, k:"뉴스", cos:s.cos || [], big:false, why:s.why, bull:s.bull, bear:s.bear, note:s.theme, src:s.src, url:s.url, ai:true}));
    st.ev = ev.filter(e => until(e) >= t).sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : (y.big - x.big));
    st.ev.forEach((e, i) => e.i = i);
    st.built = a ? a.built : "";
  });
}
function shown(){ return st.ev.filter(e => (!st.kind || e.k === st.kind) && (!st.big || e.big)); }
function weekOf(s){ const d = date(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); }
const GORD = ["main", "apac", "oral", "poster", "talk", "booth", "invite", "meet", "side", "join"];
const GRADE = {main:"메인 트랙 발표", apac:"APAC 트랙 발표", oral:"구두 발표", poster:"포스터 발표", talk:"발표(형식 미확인)", booth:"부스 전시", invite:"공식 초청", meet:"미팅·파트너링", side:"연계 행사 참가", join:"참가(급 미확인)"};
function joined(e){   // 학회·전시회의 국내 참가 기업. 근거 기사와 함께 보여 준다
  const year = +e.d.slice(0, 4), own = e.cos.filter(c => !e.kr.some(x => x[0] === c));
  const rows = l => `<div class="ev-kr">${l.map(([c, , t, s, d, u, page]) => `<div>${page ? `<a class="chip" href="#/co/${encodeURIComponent(c)}">${esc(c)}</a>` : `<span class="ev-nolink">${esc(c)}</span>`}<small>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t)} · ${esc(s)} ${esc(d.slice(2).replace(/-/g, "."))}</small></div>`).join("")}</div>`;
  const now = e.kr.filter(x => x[1]), was = e.kr.filter(x => !x[1]);
  // 참가 급별로 나눈다. 급은 기사 제목·본문에서 읽은 것이고 못 읽은 곳은 '참가(급 미확인)'
  const byG = l => GORD.filter(g => l.some(x => (x[7] || "join") === g)).map(g => { const m = l.filter(x => (x[7] || "join") === g); return `<h6 class="ev-g g-${g}"><b>${GRADE[g]}</b> ${m.length}곳</h6>${rows(m)}`; }).join("");
  const split = l => new Set(l.map(x => x[7] || "join")).size > 1 || l.some(x => x[7] && x[7] !== "join") ? byG(l) : rows(l);
  return (own.length ? `<h5>주최 기업</h5><div class="ev-cos">${own.map(n => `<span class="chip" data-c="${esc(n)}">${esc(n)}</span>`).join("")}</div>` : "")
    + `<h5>${year}년 참가·발표 확인 ${now.length}곳</h5>${now.length ? split(now) : `<p class="fm-hint ev-none">아직 참가를 알린 기사를 찾지 못했습니다.</p>`}`
    + (was.length ? `<details class="ev-was"${now.length ? "" : " open"}><summary>${year - 1}년에 참가·발표한 기업 ${was.length}곳 <span class="fm-mut">${year}년 참가는 확인 전</span></summary>${split(was)}</details>` : "")
    + (e.kr.some(x => x[7] && x[7] !== "join") ? `<p class="fm-hint">참가 급은 근거 기사의 제목과 본문에서 읽은 것입니다. 발표·미팅 여부가 적히지 않은 곳은 '참가(급 미확인)'으로 둡니다.</p>` : "");
}
function related(e){
  if(e.kr) return joined(e);
  const D = st.D, N = D.nodes;
  if(e.k === "미국 실적" && e.cos[0]){   // 그 회사에 납품하는 국내 상장사(시총 순)
    const seen = new Map();
    D.rows.forEach(r => { if(r.c === e.cos[0] && N[r.s] && N[r.s].ticker && N[r.s].mcap && !seen.has(r.s)) seen.set(r.s, r.item || ""); });
    const sup = [...seen].sort((a, b) => N[b[0]].mcap - N[a[0]].mcap).slice(0, 10);
    return `<h5>관련 종목과 영향 경로</h5><p class="ev-path"><span class="chip" data-c="${esc(e.cos[0])}">${esc(e.cos[0])}</span> 의 주문 전망이 바뀌면 → 납품하는 국내 회사 ${seen.size}곳</p>
      <div class="ev-cos">${sup.map(([n, item]) => `<span class="chip" data-c="${esc(n)}">${esc(n)}${item ? `<small> · ${esc(item.length > 14 ? item.slice(0, 14) + "…" : item)}</small>` : ""}</span>`).join("") || `<span class="fm-mut">관계표에 납품 관계가 없습니다.</span>`}</div>`;
  }
  if(e.k === "국내 실적") return `<h5>예상 종목 ${e.cos.length}곳 <span class="fm-mut">시가총액 순 · 누르면 종목 페이지에서 지난 실적 날 반응을 봅니다</span></h5>
    <div class="ev-cos">${e.cos.map(n => `<a class="chip" href="#/co/${encodeURIComponent(n)}">${esc(n)}</a>`).join("")}</div>`;
  if(e.k === "수출") return `<h5>이어 보기</h5><div class="ev-cos"><a class="chip" href="#/trade">수출 모니터에서 품목별 수출 보기 →</a></div>`;
  if(e.k === "매크로") return `<h5>이어 보기</h5><div class="ev-cos"><a class="chip" href="#/macro">거시·심리에서 금리·환율 위치 보기 →</a></div>`;
  if(e.k === "기업 일정" && e.cos.length) return `<h5>${e.cos.length > 1 ? `해당 종목 ${e.cos.length}곳` : "해당 종목"}</h5><div class="ev-cos">${e.cos.map(n => `<a class="chip" href="#/co/${encodeURIComponent(n)}">${esc(n)}</a>`).join("")}</div>`;
  return e.cos.length ? `<h5>관련 종목</h5><div class="ev-cos">${e.cos.map(n => `<span class="chip" data-c="${esc(n)}">${esc(n)}</span>`).join("")}</div>` : "";
}
function detail(e){
  if(!e) return `<div class="tr-card ev-detail"><p class="fm-hint">왼쪽에서 일정을 고르면 왜 중요한지와 상승·하락 시나리오, 관련 종목이 나옵니다.</p></div>`;
  const d = date(e.d);
  return `<div class="tr-card ev-detail"><div class="ev-dh"><span class="ev-k k${KINDS.indexOf(e.k)}">${esc(e.k)}</span>${e.big ? `<span class="ev-star">중요</span>` : ""}${e.note ? `<span class="ev-note">${esc(e.note)}</span>` : ""}</div>
    <h3 class="ev-title">${esc(e.t)}</h3>
    <p class="ev-when"><b>${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${WD[d.getDay()]})${until(e) > e.d ? ` ~ ${date(e.e).getMonth() + 1}월 ${date(e.e).getDate()}일 (${WD[date(e.e).getDay()]})` : ""}</b> · ${when(e)}</p>
    ${e.why ? `<h5>왜 중요한가</h5><p class="ev-p">${esc(e.why)}</p>` : ""}
    ${e.bull || e.bear ? `<div class="ev-sc">${e.bull ? `<div class="ev-bull"><b>상승 시나리오</b><p>${esc(e.bull)}</p></div>` : ""}${e.bear ? `<div class="ev-bear"><b>하락 시나리오</b><p>${esc(e.bear)}</p></div>` : ""}</div>` : ""}
    ${related(e)}
    <p class="fm-hint">${e.ai ? "뉴스 제목에서 뽑은 일정이고 설명과 시나리오는 AI가 제목만 보고 쓴 글입니다. " : e.bull ? "시나리오는 이 종류의 일정을 읽는 일반적인 틀입니다. " : ""}${e.src ? `출처: ${e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.src)}</a>` : esc(e.src)}` : ""}</p></div>`;
}
function draw(){
  const el = st.el; if(!el || !el.isConnected) return;
  if(st.err){ el.innerHTML = `<p class="fm-hint">${esc(st.err)}</p>`; return; }
  if(!st.ev){ el.innerHTML = `<p class="fm-hint">일정을 불러오는 중…</p>`; return; }
  const list = shown(), t = today(), w0 = weekOf(t);
  if(st.sel == null || !list.some(e => e.i === st.sel)) st.sel = (list.find(e => e.big) || list[0] || {}).i;
  const cnt = k => st.ev.filter(e => e.k === k).length;
  let html = `<div class="ev-bar"><button class="chip${!st.kind ? " on" : ""}" data-evk="">전체 ${st.ev.length}</button>${KINDS.filter(cnt).map(k => `<button class="chip${st.kind === k ? " on" : ""}" data-evk="${k}">${k} ${cnt(k)}</button>`).join("")}
    <button class="chip${st.big ? " on" : ""}" data-evbig="1">중요만</button></div><div class="ev-wrap"><div class="ev-list">`;
  let week = "", day = "";
  list.forEach(e => {
    const w = weekOf(e.d);
    if(w !== week){ if(day) html += "</div></div>"; if(week) html += "</div>"; week = w; day = "";
      const end = date(w); end.setDate(end.getDate() + 6); const n = Math.round((date(w) - date(w0)) / 6048e5);
      html += `<div class="tr-card ev-week"><div class="ev-wh"><b>${n < 0 ? "진행 중" : n === 0 ? "이번 주" : n === 1 ? "다음 주" : n + "주 뒤"}</b><span>${md(w)} ~ ${md(iso(end))}</span></div>`; }
    if(e.d !== day){ if(day) html += "</div></div>"; day = e.d; const d = date(e.d);
      html += `<div class="ev-day"><div class="ev-date${e.d === t ? " now" : ""}"><b>${md(e.d)}</b><span>${WD[d.getDay()]} · ${when(e)}</span></div><div class="ev-items">`; }
    html += `<button class="ev-item${e.i === st.sel ? " on" : ""}${e.big ? " big" : ""}" data-evi="${e.i}"><span class="ev-k k${KINDS.indexOf(e.k)}">${esc(e.k)}</span><b>${esc(e.t)}</b>${e.k === "국내 실적" ? `<small>${esc(e.cos.slice(0, 3).join(", "))}${e.cos.length > 3 ? " 외" : ""}</small>` : ""}${until(e) > e.d ? `<small>~ ${md(e.e)}</small>` : ""}${e.kr && e.kr.some(x => x[1]) ? `<small>국내 ${e.kr.filter(x => x[1]).length}곳 확인</small>` : ""}</button>`;
  });
  if(day) html += "</div></div>"; if(week) html += "</div>";
  if(!list.length) html += `<p class="fm-hint">조건에 맞는 일정이 없습니다.</p>`;
  html += `</div><div class="ev-side">${detail(st.ev[st.sel])}</div></div>
    <p class="fm-hint">FOMC는 연준 일정표, 미국 지표는 FRED 발표 일정(아직 올라오지 않은 달은 빠져 있습니다), 미국 실적은 FMP 일정입니다. 기업 일정(유상증자 청약, 무상증자 권리락)은 예탁결제원 정보입니다. 국내 실적은 작년 같은 분기 잠정실적 공시일에서 52주 뒤로 잡은 예상이라 실제와 며칠 다를 수 있습니다. 반도체·바이오 학회와 전시회는 주최 측 공지나 언론에 나온 날짜이고 1년 앞까지 싣습니다. 국내 참가 기업은 기사로 확인된 곳만 넣어 빠진 회사가 있을 수 있습니다. 해외 일정은 현지 날짜입니다. ${esc(st.built)} 수집.</p>`;
  const y = window.scrollY; el.innerHTML = html; window.scrollTo(0, y);
}
document.addEventListener("click", e => {
  if(!st.el || !st.el.contains(e.target)) return;
  let x = e.target.closest("[data-evi]"); if(x){ st.sel = +x.dataset.evi; draw(); if(window.innerWidth < 900){ const d = st.el.querySelector(".ev-detail"); if(d) d.scrollIntoView({behavior:"smooth", block:"start"}); } return; }
  x = e.target.closest("[data-evk]"); if(x){ st.kind = x.dataset.evk; st.sel = null; draw(); return; }
  x = e.target.closest("[data-evbig]"); if(x){ st.big = !st.big; st.sel = null; draw(); }
});
window.Events = {mount(el, D){ st.el = el; st.D = D; draw(); load().then(draw); },
  // 종목 페이지가 쓴다: 그 회사가 걸린 앞으로의 일정
  forCompany(name){ return load().then(() => (st.ev || []).filter(e => e.cos.includes(name))); }};
})();
