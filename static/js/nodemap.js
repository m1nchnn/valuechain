/* 노드맵 탭(수주·뉴스 → 주가 반응). 원본: 볼트 _system/tools/valuechain_nodemap.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   관계표의 근거(공시·뉴스 등)를 날짜가 있는 사건으로 보고, 공급사(왼쪽 줄) → 고객사(오른쪽 노드)로 잇는다.
   선 색·굵기 = 사건 뒤 공급사 주가의 코스피 대비 반응(data/flowmap.json의 react, flowmap.py가 만든다).
   valuechain.js가 탭을 열 때 Nodemap.mount(칸, D, 산업·공정 필터)를 부른다. */
(function(){
"use strict";
const W = 860, LW = 520, CX = 640, CW = 200, RH = 20, GAP = 10, PT = 8;
const KIND = {"공시":"공시", "뉴스":"뉴스"};   // 나머지(보고서·탐방·텔레그램·회사 IR·증권사)는 '기타'
const MET = [["0","당일·익일"],["1","5거래일"],["2","지금까지"]];
const st = {el:null, D:null, F:null, ok:null, win:"20", kinds:new Set(["공시","뉴스"]), met:"0", sel:null, day:null, timer:null, err:""};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const sg = v => v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(1);
const col = v => v == null || v === 0 ? "var(--muted)" : v > 0 ? "var(--red)" : "var(--blue)";
const tw = (s, fs) => { let w = 0; for(const ch of String(s)){ const c = ch.codePointAt(0); w += c > 0x2e7f ? 1 : c === 32 ? .3 : (c >= 48 && c <= 57) || (c >= 65 && c <= 90) ? .66 : .56; } return w * fs; };
const cut = (s, px, fs) => { s = String(s); if(tw(s, fs) <= px) return s; let o = ""; for(const ch of s){ if(tw(o + ch + "…", fs) > px) break; o += ch; } return o ? o + "…" : ""; };

function events(){
  const F = st.F, from = F.cut[st.win], seen = new Set(), out = [];
  for(const r of st.D.rows){
    if(st.ok && !st.ok(r)) continue;
    for(const e of [r].concat(r.evs)){
      const a = F.react[r.s + "|" + e.date], k = KIND[e.kind] || "기타", id = r.s + "|" + r.c + "|" + e.date;
      if(!a || e.date < from || !st.kinds.has(k) || seen.has(id)) continue;
      seen.add(id);
      out.push({id, r, e, k, a, v:a[+st.met]});
    }
  }
  return out;
}

function layout(ev){
  const g = {};
  for(const x of ev) (g[x.r.c] || (g[x.r.c] = [])).push(x);
  const groups = Object.entries(g).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "ko"));
  let y = PT;
  for(const [, list] of groups){
    list.sort((a, b) => b.e.date.localeCompare(a.e.date) || a.r.s.localeCompare(b.r.s, "ko"));
    for(const x of list){ x.y = y + RH / 2; y += RH; }
    y += GAP;
  }
  return {groups, h:y};
}

function chart(ev){
  if(!ev.length) return `<p class="fm-hint">이 조건에 맞는 사건이 없습니다. 기간을 늘리거나 종류·산업 필터를 풀어 보세요.</p>`;
  const {groups, h} = layout(ev), dim = x => st.day ? x.e.date !== st.day : st.sel && st.sel !== x.id;
  let eh = "", nh = "";
  for(const [c, list] of groups){
    const cy = (list[0].y + list[list.length - 1].y) / 2, fd = window.Flowmap ? Flowmap.dot(c) : null;
    for(const x of list){
      const wd = x.v == null ? 1 : 1 + Math.min(Math.abs(x.v) / 5, 3.5), mx = (LW + CX) / 2;
      eh += `<path class="nd-e${dim(x) ? " dim" : ""}" d="M${LW} ${x.y}C${mx} ${x.y} ${mx} ${cy} ${CX} ${cy}" style="stroke:${col(x.v)};stroke-width:${wd.toFixed(1)}"/>`;
      const nm = cut(x.r.s, 150, 12), it = cut(x.r.noitem ? "품목 미확인" : (x.e.item || x.r.item), LW - 62 - tw(nm, 12) - 70, 11);
      nh += `<g class="nd-r${dim(x) ? " dim" : ""}${st.sel === x.id ? " on" : ""}" data-nd="${esc(x.id)}"><title>${esc(x.r.s + " → " + c + ": " + (x.e.item || x.r.item) + " · " + x.e.kind + " " + x.e.date)}</title>`
        + `<rect class="nd-bx" x="0" y="${x.y - RH / 2 + 1}" width="${LW}" height="${RH - 2}"/><rect x="${LW - 3}" y="${x.y - RH / 2 + 1}" width="3" height="${RH - 2}" style="fill:${col(x.v)}"/>`
        + `<text class="nd-d" x="6" y="${x.y}">${x.e.date.slice(5)}</text><text class="nd-n" x="50" y="${x.y}">${esc(nm)}</text>`
        + `<text class="nd-i" x="${58 + tw(nm, 12)}" y="${x.y}">${esc(it)}</text><text class="nd-v" x="${LW - 9}" y="${x.y}" text-anchor="end" style="fill:${col(x.v)}">${sg(x.v)}</text></g>`;
    }
    nh += `<g class="nd-c" data-c="${esc(c)}"><title>${esc(c)}: 이 기간 사건 ${list.length}건 (누르면 공급망)</title><rect class="nd-bx" x="${CX}" y="${cy - 11}" width="${CW}" height="22"/>`
      + (fd ? `<circle cx="${CX + 10}" cy="${cy}" r="3.5" fill="${fd.col}"/>` : "")
      + `<text class="nd-n" x="${CX + (fd ? 19 : 9)}" y="${cy}">${esc(cut(c, CW - 52, 12))}</text><text class="nd-d" x="${CX + CW - 8}" y="${cy}" text-anchor="end">${list.length}</text></g>`;
  }
  return `<svg viewBox="0 0 ${W} ${h}" class="nd-svg" role="img" aria-label="노드맵: 사건별 공급사와 고객사, 주가 반응">${eh}${nh}</svg>`;
}

function info(ev){
  const x = ev.find(x => x.id === st.sel);
  if(!x) return `<span class="fm-mut">왼쪽 줄 = 사건 하나(날짜 · 공급사 · 품목 · 반응), 오른쪽 = 고객사(숫자는 사건 수). 선이 빨갈수록 사건 뒤 공급사 주가가 코스피보다 올랐고, 파랄수록 내렸습니다. 줄을 누르면 근거가 나옵니다.</span>`;
  const co = n => `<span class="fm-co" data-c="${esc(n)}">${esc(n)}</span>`;
  return `<span><b>${co(x.r.s)}</b> → <b>${co(x.r.c)}</b></span><span>${esc(x.e.item || x.r.item)}</span>${x.r.xt ? `<span class="fm-mut">${esc(x.r.xb + " " + x.r.xt)}</span>` : ""}`
    + `<span>${esc(x.e.kind)} ${x.e.date} · ${x.e.url ? `<a href="${esc(x.e.url)}" target="_blank" rel="noopener">${esc(x.e.src)}</a>` : esc(x.e.src)}</span>`
    + `<span>${MET.map(([k, l]) => `${l} <b style="color:${col(x.a[k])}">${sg(x.a[k])}</b>`).join(" · ")} <span class="fm-mut">(코스피 대비 %p)</span></span>`;
}

function draw(){
  const el = st.el; if(!el || !el.isConnected) return;
  if(st.err){ el.innerHTML = `<p class="fm-hint">${esc(st.err)}</p>`; return; }
  if(!st.F){ el.innerHTML = `<p class="fm-hint">노드맵을 불러오는 중…</p>`; return; }
  if(!st.F.react){ el.innerHTML = `<p class="fm-hint">수급 지도 데이터에 사건 반응 값이 아직 없습니다.</p>`; return; }
  const ev = events(), val = ev.filter(x => x.v != null), up = val.filter(x => x.v > 0).length;
  const avg = val.length ? val.reduce((a, x) => a + x.v, 0) / val.length : null;
  const chip = (attr, k, l, on) => `<button class="chip${on ? " on" : ""}" data-${attr}="${k}">${l}</button>`;
  el.innerHTML = `<div class="fm-head"><span class="fm-ttl">수주 흐름</span>`
    + [["5","5일"],["20","20일"],["60","60일"]].map(([k, l]) => chip("ndw", k, l, st.win === k)).join("")
    + `<span class="fm-mut">종류</span>` + ["공시","뉴스","기타"].map(k => chip("ndk", k, k, st.kinds.has(k))).join("")
    + `<span class="fm-mut">반응</span>` + MET.map(([k, l]) => chip("ndm", k, l, st.met === k)).join("")
    + `<button class="chip" data-ndplay="1">${st.timer ? "■ 멈춤" : "▶ 날짜순 재생"}</button>${st.day ? `<span class="fm-day">${st.day}</span>` : ""}</div>`
    + `<div class="fm-cnt"><span>${st.F.date} 종가 기준 · 최근 ${st.win}거래일 사건 <b>${ev.length}</b>건 · 고객사 <b>${new Set(ev.map(x => x.r.c)).size}</b>곳</span>`
    + `<span>${MET[+st.met][1]} 반응 평균 <b style="color:${col(avg)}">${sg(avg)}%p</b> · 오른 비율 <b>${val.length ? Math.round(up / val.length * 100) : 0}%</b> (${up}/${val.length})</span></div>`
    + `<div class="nd-info">${info(ev)}</div>` + chart(ev)
    + `<p class="fm-hint">사건 = 관계표 근거의 날짜(공급계약 공시는 관계마다 가장 최근 것 하나). 반응 = 사건 전 거래일 종가에서 잰 공급사 수익률 − 코스피 수익률. 공급사가 상장사인 사건만 나옵니다. 사건 말고 다른 이유로 움직였을 수 있습니다.</p>`;
}

function play(){
  if(st.timer){ clearInterval(st.timer); st.timer = null; st.day = null; draw(); return; }
  const days = [...new Set(events().map(x => x.e.date))].sort(); if(!days.length) return;
  let i = 0; st.sel = null; st.day = days[0]; draw();
  st.timer = setInterval(() => {
    if(!st.el.isConnected || ++i >= days.length){ clearInterval(st.timer); st.timer = null; st.day = null; draw(); return; }
    st.day = days[i]; draw();
    const on = st.el.querySelector(".nd-r:not(.dim)"); if(on && on.scrollIntoView) on.scrollIntoView({block:"nearest"});
  }, 700);
}

document.addEventListener("click", e => {
  if(!st.el || !st.el.contains(e.target)) return;
  const stop = () => { if(st.timer){ clearInterval(st.timer); st.timer = null; st.day = null; } };
  const w = e.target.closest("[data-ndw]"); if(w){ stop(); st.win = w.dataset.ndw; st.sel = null; draw(); return; }
  const k = e.target.closest("[data-ndk]"); if(k){ stop(); const v = k.dataset.ndk; st.kinds.has(v) ? st.kinds.delete(v) : st.kinds.add(v); draw(); return; }
  const m = e.target.closest("[data-ndm]"); if(m){ st.met = m.dataset.ndm; draw(); return; }
  if(e.target.closest("[data-ndplay]")){ play(); return; }
  const r = e.target.closest("[data-nd]"); if(r){ stop(); st.sel = st.sel === r.dataset.nd ? null : r.dataset.nd; draw(); }
});

window.Nodemap = {mount(el, D, ok){
  st.el = el; st.D = D; st.ok = ok || null; draw();
  if(st.F || !window.Flowmap) { if(!window.Flowmap){ st.err = "노드맵은 공개판(사이트)에서만 볼 수 있습니다."; draw(); } return; }
  Flowmap.get().then(F => { if(F) st.F = F; else st.err = "수급 지도 데이터를 불러오지 못했습니다."; draw(); });
}};
})();
