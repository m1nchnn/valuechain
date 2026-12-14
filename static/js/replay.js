/* 리플레이 탭(장중 뉴스·지수 리플레이). 원본: 볼트 _system/tools/valuechain_replay.js (사이트 폴더의 파일은 복사본이라 고치지 않는다)
   data/replay.json(replay.py가 만든다)의 5분 단위 지수 위에 그날 속보를 시각대로 찍고 재생한다.
   valuechain.js가 탭을 열 때 Replay.mount(칸, D)를 부른다. 제목에 나온 관계표 기업은 눌러서 공급망으로 간다. */
(function(){
"use strict";
const W = 860, H = 344, PL = 46, PR = 14, PT = 14, PB = 92, OPEN = 540, CLOSE = 930;
const VER = ((document.currentScript || {}).src || "").split("?v=")[1] || "";
const st = {el:null, D:null, data:null, err:"", di:null, ix:"kospi", pm:CLOSE, timer:null, speed:1, sel:null, inf:null, filt:"all"};
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const sg = (v, d = 2) => v == null ? "—" : (v > 0 ? "+" : "") + v.toFixed(d);
const col = v => v == null || v === 0 ? "var(--muted)" : v > 0 ? "var(--red)" : "var(--blue)";
const dcol = d => d === "up" ? "var(--red)" : d === "down" ? "var(--blue)" : "var(--muted)";
const hm = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const day = () => st.data.days[st.di];
const X = m => PL + (Math.max(OPEN, Math.min(CLOSE, m)) - OPEN) / (CLOSE - OPEN) * (W - PL - PR);
const shown = e => st.filt === "all" || (st.filt === "co" ? e.co.length > 0 : e.co.length === 0);

function load(){
  if(st.data || st.err) return Promise.resolve();
  return fetch("data/replay.json?v=" + VER).then(r => { if(!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { st.data = d; st.di = d.days.length - 1; }).catch(e => { st.err = "리플레이 데이터를 불러오지 못했습니다: " + e.message; });
}

function chart(){
  const d = day(), I = d.idx[st.ix], s = I.s, last = s[s.length - 1][0];
  let lo = 0, hi = 0; for(const p of s){ lo = Math.min(lo, p[2]); hi = Math.max(hi, p[2]); }
  const pad = (hi - lo) * 0.12 || 0.2; lo -= pad; hi += pad;
  const Y = v => PT + (hi - v) / (hi - lo) * (H - PT - PB), y0 = Y(0), base = H - PB;
  let g = "";
  const step = [0.25, 0.5, 1, 2, 5].find(x => (hi - lo) / x <= 6) || 5;
  for(let v = Math.ceil(lo / step) * step; v <= hi; v += step)
    g += `<line x1="${PL}" x2="${W - PR}" y1="${Y(v)}" y2="${Y(v)}" class="${Math.abs(v) < 1e-9 ? "fm-axis" : "fm-grid"}"/><text x="${PL - 6}" y="${Y(v) + 3}" text-anchor="end" class="fm-tick">${sg(v, step < 1 ? 2 : 0)}%</text>`;
  for(let m = OPEN; m <= CLOSE; m += 60) g += `<line x1="${X(m)}" x2="${X(m)}" y1="${PT}" y2="${base}" class="fm-grid"/><text x="${X(m)}" y="${base + 12}" text-anchor="middle" class="fm-tick">${hm(m)}</text>`;
  const path = pts => pts.map((p, i) => (i ? "L" : "M") + X(p[0]).toFixed(1) + " " + Y(p[2]).toFixed(1)).join("");
  const done = s.filter(p => p[0] <= st.pm), cur = done[done.length - 1];
  g += `<path d="${path(s)}" class="rp-line dim"/>` + (done.length > 1 ? `<path d="${path(done)}" class="rp-line" style="stroke:${col(cur[2])}"/>` : "");
  if(cur) g += `<line x1="${X(st.pm)}" x2="${X(st.pm)}" y1="${PT}" y2="${base + 66}" class="rp-cur"/><circle cx="${X(cur[0])}" cy="${Y(cur[2])}" r="3.5" style="fill:${col(cur[2])}"/>`;
  // 변곡: 지수 선 위의 표시. 누르면 그 직전 뉴스가 밝아진다
  I.inf.forEach((f, i) => {
    const on = st.inf === i, x = X(f.m), y = Y(f.pct), up = f.k === "up", dim = f.m > st.pm;
    g += `<g class="rp-inf${on ? " on" : ""}${dim ? " dim" : ""}" data-rpi="${i}"><title>${hm(f.m)} ${esc(f.label)} · 직전 뉴스 ${f.ev.length}건</title>`
      + `<path d="M${x} ${y + (up ? 6 : -6)}l-5 ${up ? 8 : -8}h10z" style="fill:${up ? "var(--red)" : "var(--blue)"}"/>`
      + `<text x="${x}" y="${y + (up ? 26 : -18)}" text-anchor="${x > W - 120 ? "end" : x < PL + 60 ? "start" : "middle"}" class="rp-il">${hm(f.m)} ${esc(f.label)}</text><circle cx="${x}" cy="${y}" r="12" fill="transparent"/></g>`;
  });
  // 뉴스 핀: 10분 칸마다 점수 높은 4개까지. 장 전 기사는 09:00 칸에 모은다
  const slots = {}, hl = st.inf != null ? new Set(I.inf[st.inf].ev) : null;
  d.events.forEach((e, i) => { if(shown(e)) (slots[Math.floor((Math.max(e.m, OPEN) - OPEN) / 10)] ||= []).push([e, i]); });
  for(const [k, list] of Object.entries(slots)){
    const x = X(OPEN + k * 10 + 5); list.sort((a, b) => b[0].sc - a[0].sc);
    list.slice(0, 4).forEach(([e, i], j) => {
      const fut = e.m > st.pm, on = st.sel === i || (hl && hl.has(i));
      g += `<g class="rp-pin${fut ? " fut" : ""}${on ? " on" : ""}" data-rpe="${i}"><title>${hm(e.m)} ${esc(e.t)}</title><circle cx="${x}" cy="${base + 22 + j * 11}" r="${on ? 5 : 4}" style="fill:${dcol(e.d)}"/></g>`;
    });
    if(list.length > 4) g += `<text x="${x}" y="${base + 22 + 4 * 11 + 2}" text-anchor="middle" class="fm-tick">+${list.length - 4}</text>`;
  }
  g += `<text x="${PL}" y="${base + 86}" class="fm-tick">뉴스 핀: 빨강 호재 어조 · 파랑 악재 어조 · 회색 중립 (10분 칸마다 4개까지)</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="fm-svg rp-svg" role="img" aria-label="장중 지수와 뉴스">${g}</svg>`;
}

function spot(){
  const d = day();
  let i = st.sel;
  if(i == null){  // 고른 것이 없으면 지금 시점 직전 15분에서 점수가 가장 높은 뉴스
    let best = -1;
    d.events.forEach((e, k) => { if(shown(e) && e.m <= st.pm && e.m > st.pm - 15 && e.sc > best){ best = e.sc; i = k; } });
  }
  if(i == null) return `<span class="fm-mut">▶ 재생을 누르면 09:00부터 5분씩 지나가며 그 시각에 나온 뉴스가 위로 쌓입니다. 핀·목록의 뉴스를 누르면 그 뒤 지수와 종목 반응이 나옵니다. 지수 선의 ▲▼(변곡)을 누르면 그 직전 뉴스만 밝아집니다.</span>`;
  const e = d.events[i], r = e.r[st.ix] || [];
  const tone = e.d ? `<span class="fm-sig" style="color:${dcol(e.d)};border-color:${dcol(e.d)}">${e.d === "up" ? "호재 어조" : "악재 어조"}</span>` : "";
  const cos = e.co.map(c => `<span class="rp-co"><span class="fm-co" data-c="${esc(c[0])}" title="공급망 보기">${esc(c[0])}</span>`
    + (c.length > 1 ? ` <span class="fm-mut">15분</span> <b style="color:${col(c[1])}">${sg(c[1])}%</b> <span class="fm-mut">30분</span> <b style="color:${col(c[2])}">${sg(c[2])}%</b> <span class="fm-mut">종가까지</span> <b style="color:${col(c[3])}">${sg(c[3])}%</b> <span class="fm-mut">당일</span> <b style="color:${col(c[4])}">${sg(c[4])}%</b>` : "")
    + ` <a href="#/ripple/${encodeURIComponent(c[0])}" class="fm-mut">파급 ▸</a></span>`).join("");
  return `<span class="rp-time">${hm(e.m)}</span><span class="fm-mut">${esc(e.p)}${e.n > 1 ? ` · 같은 이야기 ${e.n}건` : ""}</span>${tone}`
    + `<a class="rp-title" href="${esc(e.u)}" target="_blank" rel="noopener">${esc(e.t)}</a>`
    + `<span>${st.ix === "kospi" ? "코스피" : "코스닥"} <span class="fm-mut">15분 뒤</span> <b style="color:${col(r[0])}">${sg(r[0])}%</b> <span class="fm-mut">30분 뒤</span> <b style="color:${col(r[1])}">${sg(r[1])}%</b></span>${cos}`;
}

function list(){
  const d = day(), I = d.idx[st.ix], hl = st.inf != null ? new Set(I.inf[st.inf].ev) : null;
  const row = ([e, i], fut) => { const r = (e.r[st.ix] || [])[0];
    return `<div class="rp-row${fut ? " fut" : ""}${st.sel === i ? " on" : ""}${hl && hl.has(i) ? " hl" : ""}" data-rpe="${i}"><span class="rp-time">${hm(e.m)}</span><span class="fm-qd" style="background:${dcol(e.d)}"></span>`
      + `<span class="rp-t">${esc(e.t)}</span>${e.co.map(c => `<span class="rp-chip">${esc(c[0])}${c.length > 1 ? ` <b style="color:${col(c[2])}">${sg(c[2], 1)}</b>` : ""}</span>`).join("")}`
      + `<span class="rp-r" style="color:${col(r)}" title="15분 뒤 지수 변화">${sg(r)}</span></div>`; };
  const all = d.events.map((e, i) => [e, i]).filter(([e]) => shown(e));
  const past = all.filter(([e]) => e.m <= st.pm).reverse(), fut = all.filter(([e]) => e.m > st.pm);
  return `<div class="rp-list">${past.map(x => row(x, false)).join("")}${fut.length ? `<div class="rp-div">아직 안 나온 뉴스 ${fut.length}건</div>` + fut.map(x => row(x, true)).join("") : ""}</div>`;
}

function body(){
  const d = day(), I = d.idx[st.ix], cur = I.s.filter(p => p[0] <= st.pm).pop() || [OPEN, I.base, 0];
  const past = d.events.filter(e => shown(e) && e.m <= st.pm), n = k => past.filter(e => e.d === k).length;
  return `<div class="rp-kpi"><span class="rp-time">${hm(st.pm)}</span><span><b>${st.ix === "kospi" ? "코스피" : "코스닥"}</b> <span class="rp-big">${cur[1].toLocaleString("ko-KR", {maximumFractionDigits:2})}</span> <span class="rp-pct" style="color:${col(cur[2])}">${sg(cur[2])}%</span></span>`
    + `<span>지금까지 뉴스 <b>${past.length}</b>건 · 호재 어조 <b style="color:var(--red)">${n("up")}</b> · 악재 어조 <b style="color:var(--blue)">${n("down")}</b></span>`
    + `<span>종가 ${sg(I.pct)}% · 속보 ${d.raw}건에서 ${d.events.length}건 추림</span></div>`
    + chart() + `<div class="nd-info rp-spot">${spot()}</div>` + list();
}

function draw(){
  const el = st.el; if(!el || !el.isConnected) return;
  if(st.err){ el.innerHTML = `<p class="fm-hint">${esc(st.err)}</p>`; return; }
  if(!st.data){ el.innerHTML = `<p class="fm-hint">리플레이를 불러오는 중…</p>`; return; }
  if(!st.data.days.length){ el.innerHTML = `<p class="fm-hint">아직 모아 둔 날이 없습니다.</p>`; return; }
  const chip = (attr, k, l, on) => `<button class="chip${on ? " on" : ""}" data-${attr}="${k}">${l}</button>`;
  el.innerHTML = `<div class="fm-head"><span class="fm-ttl">장중 리플레이</span>`
    + st.data.days.map((d, i) => chip("rpd", i, d.date.slice(5), st.di === i)).join("")
    + chip("rpx", "kospi", "코스피", st.ix === "kospi") + chip("rpx", "kosdaq", "코스닥", st.ix === "kosdaq")
    + `<button class="chip" data-rpplay="1">${st.timer ? "■ 멈춤" : "▶ 재생"}</button>` + [1, 2, 4].map(v => chip("rps", v, v + "배", st.speed === v)).join("")
    + `<input type="range" class="rp-scrub" min="${OPEN}" max="${CLOSE}" step="5" value="${st.pm}" aria-label="재생 시각">`
    + `<span class="fm-mut">뉴스</span>` + [["all","전체"],["co","관계표 기업"],["mk","시장·기타"]].map(([k, l]) => chip("rpf", k, l, st.filt === k)).join("") + `</div>`
    + `<div id="rp-body">${body()}</div>`
    + `<p class="fm-hint">지수는 5분 단위, 뉴스는 네이버 증권 속보 제목을 추린 것입니다(시장 핵심어, 관계표 기업 이름, 같은 이야기 건수로 점수). 호재·악재 어조는 제목 낱말로만 매겨 틀릴 수 있습니다. 반응은 기사 시각 뒤의 변화일 뿐 그 기사가 원인이라는 뜻은 아닙니다. 장 전 기사는 전일 종가에서 잽니다. ${day().built} 수집.</p>`;
}
function tick(){ const b = st.el && st.el.querySelector("#rp-body"); if(!b) return draw(); b.innerHTML = body(); const s = st.el.querySelector(".rp-scrub"); if(s && document.activeElement !== s) s.value = st.pm; }
function stop(){ if(st.timer){ clearInterval(st.timer); st.timer = null; } }
function play(){
  if(st.timer){ stop(); draw(); return; }
  if(st.pm >= CLOSE) st.pm = OPEN;
  st.sel = null; st.inf = null;
  st.timer = setInterval(() => {
    if(!st.el.isConnected){ stop(); return; }
    st.pm += 5;
    if(st.pm >= CLOSE){ st.pm = CLOSE; stop(); draw(); return; }
    tick();
  }, 600 / st.speed);
  draw();
}

document.addEventListener("click", e => {
  if(!st.el || !st.el.contains(e.target) || e.target.closest("[data-c]") || e.target.closest("a")) return;
  const q = k => e.target.closest(`[data-${k}]`);
  let x;
  if((x = q("rpd"))){ stop(); st.di = +x.dataset.rpd; st.sel = st.inf = null; st.pm = CLOSE; return draw(); }
  if((x = q("rpx"))){ st.ix = x.dataset.rpx; st.inf = null; return draw(); }
  if((x = q("rps"))){ st.speed = +x.dataset.rps; if(st.timer){ stop(); play(); } return draw(); }
  if((x = q("rpf"))){ st.filt = x.dataset.rpf; st.sel = null; return draw(); }
  if(q("rpplay")) return play();
  if((x = q("rpi"))){ stop(); const i = +x.dataset.rpi; st.inf = st.inf === i ? null : i; st.sel = null; if(st.inf != null) st.pm = Math.max(st.pm, day().idx[st.ix].inf[i].m); return draw(); }
  if((x = q("rpe"))){ stop(); const i = +x.dataset.rpe; st.sel = st.sel === i ? null : i; return draw(); }
});
document.addEventListener("input", e => { if(st.el && e.target.matches && e.target.matches(".rp-scrub") && st.el.contains(e.target)){ stop(); st.pm = +e.target.value; st.sel = null; tick(); } });

window.Replay = {mount(el, D){ st.el = el; st.D = D; draw(); load().then(draw); }};
})();
