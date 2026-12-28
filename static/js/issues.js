/* 이슈 포착 탭 · 사건 지도 탭. 원본: 볼트 _system/tools/valuechain_issues.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   data/issues.json(issues.py): 최근 며칠 증권 속보 제목을 AI가 이야기로 묶은 것 = stories(제목·요약·방향·분야·속한 소식·흐름을 바꾼 소식), links(번진 연결), ev(소식).
   valuechain.js가 탭을 열 때 Issues.mount(칸, D, "issue"|"chain", 인자)를 부른다. */
(function(){
"use strict";
const VER = ((document.currentScript || {}).src || "").split("?v=")[1] || "";
const st = {el:null, D:null, mode:"issue", data:null, err:"", theme:"", dir:"", open:new Set(), focus:null, day:"", pick:null};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const WD = "일월화수목금토";
const md = d => +d.slice(5, 7) + "." + d.slice(8, 10);
const mdw = d => md(d) + " " + WD[new Date(d + "T00:00:00").getDay()];
const hm = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const DIRC = {"호재":"up", "악재":"down", "중립":"flat"};

function load(){
  if(st.data || st.err) return Promise.resolve();
  return fetch("data/issues.json?v=" + VER).then(r => { if(!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    d.stories.forEach((s, i) => { s.i = i; s.first = d.ev[s.ids[0]]; s.last = d.ev[s.ids[s.ids.length - 1]]; });
    d.owner = {}; d.stories.forEach(s => s.ids.forEach(id => d.owner[id] = s.i));
    st.data = d;
  }).catch(e => { st.err = "이슈 데이터를 불러오지 못했습니다: " + e.message; });
}
const news = (id, key) => { const e = st.data.ev[id]; return `<li class="${key ? "key" : ""}"><span>${md(e.d)} ${hm(e.m)}</span><a href="${esc(e.u)}" target="_blank" rel="noopener">${esc(e.t)}</a><small>${esc(e.p)}</small></li>`; };
const foot = () => `<p class="fm-hint">네이버 증권 속보 제목 ${Object.keys(st.data.ev).length}건(${md(st.data.days[0])} ~ ${md(st.data.days[st.data.days.length - 1])})을 AI가 이야기로 묶었습니다. 이야기 제목·요약·방향·연결은 제목만 보고 쓴 글이라 틀릴 수 있습니다. 기사 본문은 싣지 않고 원문으로 연결합니다. ${esc(st.data.built)} 정리.</p>`;

function drawIssue(){
  const d = st.data, S = d.stories, themes = [...new Set(S.map(s => s.theme))], n = k => S.filter(s => s.dir === k).length;
  const list = S.filter(s => (!st.theme || s.theme === st.theme) && (!st.dir || s.dir === st.dir));
  const spread = s => d.links.filter(l => d.owner[l.a] === s.i || d.owner[l.b] === s.i).map(l => { const out = d.owner[l.a] === s.i, o = S[d.owner[out ? l.b : l.a]];
    return `<li><button class="is-go" data-isf="${o.i}">${out ? "→" : "←"} ${esc(o.title)}</button><span>${esc(l.why)}</span></li>`; }).join("");
  return `<div class="is-bar"><button class="chip${!st.theme ? " on" : ""}" data-ist="">전체 ${S.length}</button>${themes.map(t => `<button class="chip${st.theme === t ? " on" : ""}" data-ist="${esc(t)}">${esc(t)} ${S.filter(s => s.theme === t).length}</button>`).join("")}
      <span class="is-sep"></span>${["호재", "악재", "중립"].map(k => `<button class="chip is-${DIRC[k]}${st.dir === k ? " on" : ""}" data-isd="${k}">${k} ${n(k)}</button>`).join("")}</div>
    <div class="is-grid">${list.map(s => { const open = st.open.has(s.i), keys = s.key.length ? s.key : s.ids.slice(0, 1), sp = spread(s);
      return `<article class="tr-card is-card d-${DIRC[s.dir]}${st.focus === s.i ? " focus" : ""}" id="is-${s.i}"><div class="is-top"><span class="is-dir ${DIRC[s.dir]}">${s.dir}</span><span class="is-theme">${esc(s.theme)}</span><span class="fm-mut">소식 ${s.ids.length}건 · ${md(s.first.d)}${s.last.d !== s.first.d ? " ~ " + md(s.last.d) : ""}</span></div>
        <h3 class="is-title">${esc(s.title)}</h3><p class="is-sum">${esc(s.summary)}</p>
        <h5>${open ? "소식 전체" : "흐름을 바꾼 소식"}</h5><ul class="is-news">${(open ? s.ids : keys).map(id => news(id, s.key.includes(id))).join("")}</ul>
        ${s.ids.length > keys.length ? `<button class="is-more" data-iso="${s.i}">${open ? "접기" : `소식 ${s.ids.length}건 모두 보기`}</button>` : ""}
        ${sp ? `<h5>번진 곳</h5><ul class="is-spread">${sp}</ul>` : ""}
        ${s.cos.length ? `<div class="is-cos">${s.cos.map(c => `<span class="chip" data-c="${esc(c)}">${esc(c)}</span>`).join("")}</div>` : ""}</article>`; }).join("") || `<p class="fm-hint">조건에 맞는 이야기가 없습니다.</p>`}</div>${foot()}`;
}
function drawChain(){
  const d = st.data, days = st.day ? [st.day] : d.days, S = d.stories.filter(s => s.ids.some(id => days.includes(d.ev[id].d)));
  const LW = 190, RH = 30, PT = 34, W = 1180, DW = (W - LW - 14) / days.length, H = PT + S.length * RH + 10, row = new Map(S.map((s, i) => [s.i, i]));
  const X = e => LW + days.indexOf(e.d) * DW + 8 + Math.min(1, Math.max(0, (e.m - 300) / (1260 - 300))) * (DW - 16), Y = i => PT + i * RH + RH / 2;   // 하루 = 05:00 ~ 21:00
  let g = `<defs><marker id="is-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z" class="is-arrh"/></marker></defs>`;
  days.forEach((day, i) => { g += `<rect x="${LW + i * DW}" y="${PT - 6}" width="${DW}" height="${H - PT + 6}" class="is-band${i % 2 ? " alt" : ""}"/><text x="${LW + i * DW + DW / 2}" y="16" text-anchor="middle" class="is-dayl">${mdw(day)}</text>`;
    const o = LW + i * DW + 8 + (540 - 300) / 960 * (DW - 16), c = LW + i * DW + 8 + (930 - 300) / 960 * (DW - 16);
    g += `<rect x="${o}" y="${PT - 6}" width="${c - o}" height="${H - PT + 6}" class="is-open"><title>정규장 09:00 ~ 15:30</title></rect>`; });
  S.forEach((s, i) => { const ids = s.ids.filter(id => days.includes(d.ev[id].d)), xs = ids.map(id => X(d.ev[id]));
    g += `<line x1="${Math.min(...xs)}" x2="${Math.max(...xs)}" y1="${Y(i)}" y2="${Y(i)}" class="is-lane ${DIRC[s.dir]}"/>
      <a href="#/issue/${encodeURIComponent(s.title)}"><text x="${LW - 10}" y="${Y(i) + 4}" text-anchor="end" class="is-lab">${esc(s.title.length > 15 ? s.title.slice(0, 15) + "…" : s.title)}<title>${esc(s.title)} · 이슈 포착에서 보기</title></text></a>`; });
  d.links.forEach((l, k) => { const a = d.ev[l.a], b = d.ev[l.b]; if(!days.includes(a.d) || !days.includes(b.d) || !row.has(d.owner[l.a]) || !row.has(d.owner[l.b])) return;
    const x1 = X(a), y1 = Y(row.get(d.owner[l.a])), x2 = X(b), y2 = Y(row.get(d.owner[l.b])), mx = (x1 + x2) / 2 + (Math.abs(x2 - x1) < 30 ? 40 : 0);
    g += `<path d="M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" class="is-link${st.pick && (st.pick === l.a || st.pick === l.b) ? " on" : ""}" marker-end="url(#is-arr)" data-isl="${k}"><title>${esc(l.why)}</title></path>`; });
  S.forEach((s, i) => s.ids.forEach(id => { const e = d.ev[id]; if(!days.includes(e.d)) return; const key = s.key.includes(id);
    g += `<circle cx="${X(e).toFixed(1)}" cy="${Y(i)}" r="${key ? 6.5 : 3.8}" class="is-dot ${DIRC[s.dir]}${key ? " key" : ""}${st.pick === id ? " on" : ""}" data-isp="${id}"><title>${md(e.d)} ${hm(e.m)} ${esc(e.t)}</title></circle>`; }));
  const p = st.pick && d.ev[st.pick], ps = p && d.stories[d.owner[st.pick]], pl = p ? d.links.filter(l => l.a === st.pick || l.b === st.pick) : [];
  const max = Math.max(...S.map(s => s.ids.length)), cnt = (day, k) => d.stories.filter(s => s.dir === k).reduce((a, s) => a + s.ids.filter(id => d.ev[id].d === day).length, 0);
  return `<div class="is-bar"><button class="chip${!st.day ? " on" : ""}" data-isday="">전체 ${d.days.length}일</button>${d.days.map(x => `<button class="chip${st.day === x ? " on" : ""}" data-isday="${x}">${mdw(x)}</button>`).join("")}</div>
    <div class="tr-card"><div class="tr-top"><h4 class="tr-h" style="margin:0">사건 지도</h4><span class="fm-mut">가로 = 시간(하루는 05시 ~ 21시, 옅은 띠가 정규장) · 세로 = 이야기 · 큰 점 = 흐름을 바꾼 소식 · 화살표 = 다른 이야기로 번짐</span></div>
      <div class="scroll"><svg class="is-svg" viewBox="0 0 ${W} ${H}" style="min-width:${days.length > 2 ? 900 : 640}px" role="img" aria-label="사건 지도">${g}</svg></div>
      <div class="is-leg"><span><i class="up"></i>호재</span><span><i class="down"></i>악재</span><span><i class="flat"></i>중립</span></div>
      ${p ? `<div class="is-pick"><div class="is-top"><span class="is-dir ${DIRC[ps.dir]}">${ps.dir}</span><span class="is-theme">${esc(ps.theme)}</span><a class="is-go" href="#/issue/${encodeURIComponent(ps.title)}">${esc(ps.title)} →</a></div>
        <p class="is-pt"><span>${mdw(p.d)} ${hm(p.m)} · ${esc(p.p)}</span><a href="${esc(p.u)}" target="_blank" rel="noopener">${esc(p.t)}</a></p>
        ${pl.map(l => { const out = l.a === st.pick, o = d.ev[out ? l.b : l.a]; return `<p class="is-pl">${out ? "→ 번진 곳" : "← 원인"} · <button class="is-go" data-isp="${out ? l.b : l.a}">${esc(o.t)}</button><br><span>${esc(l.why)}</span></p>`; }).join("")}</div>`
        : `<p class="fm-hint">점을 누르면 그 소식과 이어진 소식이 아래에 나옵니다. 이야기 이름을 누르면 이슈 포착으로 갑니다.</p>`}</div>
    <div class="mc-two"><div class="tr-card"><h4 class="tr-h" style="margin:0 0 10px">이야기 순위 <span class="fm-mut">소식 건수</span></h4>
        ${S.slice().sort((a, b) => b.ids.length - a.ids.length).slice(0, 10).map(s => `<a class="is-rank" href="#/issue/${encodeURIComponent(s.title)}"><span>${esc(s.title)}</span><i class="${DIRC[s.dir]}" style="width:${Math.round(s.ids.length / max * 100)}%"></i><b>${s.ids.length}</b></a>`).join("")}</div>
      <div class="tr-card"><h4 class="tr-h" style="margin:0 0 10px">호재 대 악재 <span class="fm-mut">날짜별 소식 건수</span></h4>
        ${d.days.map(day => { const u = cnt(day, "호재"), dn = cnt(day, "악재"), t = u + dn || 1;
          return `<div class="is-vs"><span>${mdw(day)}</span><div><i class="up" style="width:${u / t * 100}%"></i><i class="down" style="width:${dn / t * 100}%"></i></div><b class="is-up">${u}</b><b class="is-down">${dn}</b></div>`; }).join("")}
        <p class="fm-hint">호재·악재로 분류된 이야기에 속한 소식만 셌습니다.</p></div></div>
    <div class="tr-card"><h4 class="tr-h" style="margin:0 0 8px">번진 연결 ${d.links.length}개</h4><ul class="is-links">${d.links.map(l => `<li><button class="is-go" data-isp="${l.a}">${esc(d.stories[d.owner[l.a]].title)}</button> → <button class="is-go" data-isp="${l.b}">${esc(d.stories[d.owner[l.b]].title)}</button><span>${esc(l.why)}</span></li>`).join("")}</ul></div>${foot()}`;
}
function draw(){
  const el = st.el; if(!el || !el.isConnected) return;
  if(st.err){ el.innerHTML = `<p class="fm-hint">${esc(st.err)}</p>`; return; }
  if(!st.data){ el.innerHTML = `<p class="fm-hint">이슈를 불러오는 중…</p>`; return; }
  const y = window.scrollY; el.innerHTML = st.mode === "chain" ? drawChain() : drawIssue(); window.scrollTo(0, y);
  if(st.mode === "issue" && st.jump != null){ const c = el.querySelector("#is-" + st.jump); st.jump = null; if(c) c.scrollIntoView({block:"start"}); }
}
document.addEventListener("click", e => {
  if(!st.el || !st.el.contains(e.target)) return;
  let x = e.target.closest("[data-ist]"); if(x){ st.theme = x.dataset.ist; draw(); return; }
  x = e.target.closest("[data-isd]"); if(x){ st.dir = st.dir === x.dataset.isd ? "" : x.dataset.isd; draw(); return; }
  x = e.target.closest("[data-iso]"); if(x){ const i = +x.dataset.iso; st.open.has(i) ? st.open.delete(i) : st.open.add(i); draw(); return; }
  x = e.target.closest("[data-isf]"); if(x){ st.theme = ""; st.dir = ""; st.focus = st.jump = +x.dataset.isf; draw(); return; }
  x = e.target.closest("[data-isday]"); if(x){ st.day = x.dataset.isday; draw(); return; }
  x = e.target.closest("[data-isp]"); if(x){ const id = +x.dataset.isp; st.pick = st.pick === id ? null : id; if(st.day && st.data.ev[id].d !== st.day) st.day = ""; draw(); }
});
window.Issues = {mount(el, D, mode, arg){ st.el = el; st.D = D; st.mode = mode; draw();
  load().then(() => { if(mode === "issue" && arg && st.data){ const s = st.data.stories.find(s => s.title === arg); if(s){ st.theme = ""; st.dir = ""; st.focus = st.jump = s.i; } } draw(); }); }};
})();
