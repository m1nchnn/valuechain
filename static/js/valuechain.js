/* 밸류체인 화면 코드. valuechain_site.py가 valuechain_template.html에서 만든다: 여기서 고치지 않는다 */
fetch("data/valuechain.json?v=202612282021").then(r => { if(!r.ok) throw new Error(r.status); return r.json(); })
.then(D => fetch("data/caps.json?d=" + new Date().toISOString().slice(0, 13)).then(r => r.ok ? r.json() : null).catch(() => null).then(C => { if(C && C.m) for(const n in C.m) if(D.nodes[n]) D.nodes[n].mcap = C.m[n]; if(C) D.capDate = C.date; return D; }))
.then(D => {
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const built = new Date(D.built);
// 큰 메뉴: 홈(안내) · 수급 · 시장 · 종목 · 발굴 · 밸류체인. 홈·수급 지도·리플레이·발굴 화면은 공개판에만 있어 PC판은 공급망에서 시작한다
const GROUPS = [
  ["home","홈",[["home","홈","국내 상장사의 공급망·수급·실적을 한 화면에서 봅니다."]]],
  ["flow","수급",[["flow","수급 지도","어느 테마에 돈이 붙고 있는지 한눈에 봅니다. 종목은 회사 본업 기준으로 테마에 넣었습니다. 오른쪽일수록 삼성전자·SK하이닉스를 뺀 코스피보다 강하고, 위쪽일수록 오르는 날 거래대금이 시장 평균보다 더 붙습니다."],
    ["inv","외국인·기관","외국인과 기관이 어느 테마와 종목을 사고파는지 시가총액 대비 순매수로 봅니다. 신용 잔고·공매도·목표주가 괴리도 함께 봅니다."]]],
  ["market","시장",[["replay","장중 리플레이","그날 지수 움직임 위에 증권 속보를 시각대로 찍어 다시 돌려 봅니다."],
    ["issue","이슈 포착","최근 며칠 증권 속보를 이야기 단위로 묶어 무슨 일이 있었고 어떤 소식이 흐름을 바꿨는지 봅니다."],
    ["chain","사건 지도","이야기마다 소식을 시간순으로 놓고, 한 이야기가 다른 이야기로 번진 연결을 화살표로 봅니다."],
    ["cal","일정","앞으로의 매크로·실적·수출·학회 일정과 일정마다 왜 중요한지, 상승·하락 시나리오, 관련 종목을 봅니다."],
    ["macro","거시·심리","미 국채 수익률 곡선과 금리·환율·변동성·유가가 지난 5년 중 어디쯤인지 봅니다."],
    ["trade","수출 모니터","관세청 통관 통계로 품목별 월간 수출액과 단가, 나가는 나라를 보고 관련 종목으로 넘어갑니다."]]],
  ["stock","종목",[["co","종목 페이지","회사 하나의 주가·실적·증권사 추정·공급망·수출 품목·최근 공시를 한 화면에서 봅니다. 엔비디아·도쿄일렉트론·폭스콘 같은 미국·일본·대만 상장사도 주가·실적과 국내 공급망을 볼 수 있습니다. 위 검색창에 회사 이름을 넣으면 바뀝니다."]]],
  ["find","발굴",[["lead","고객사 선행","고객사가 먼저 강해졌는데 아직 뒤처져 있는 공급사를 찾습니다."],
    ["odd","특이 종목","신고가·급등·거래대금 급증 종목과 그 종목이 누구에게 납품하는지 봅니다."],
    ["node","수주 흐름","최근 수주·뉴스가 어느 고객사에 몰렸고, 그 뒤 공급사 주가가 어떻게 움직였는지 봅니다."]]],
  ["vc","밸류체인",[["splc","공급망","회사 하나의 공급사와 고객사를 양옆에 펼쳐 봅니다."],["map","지도","공급망을 여러 단계로 펼친 지도입니다."],
    ["ripple","파급","한 회사에 일이 생기면 영향받는 종목을 차수별로 봅니다."],["matrix","매트릭스","공급사와 주요 고객사를 표로 놓고 겹치는 고객을 봅니다."],
    ["prod","제품 체인","제품 하나를 공정 순서대로 놓고, 단계마다 어떤 품목을 누가 어느 회사에 넣는지 봅니다."],
    ["list","전체 관계","관계표 전체를 검색하고 걸러 봅니다."]]]];
const groupOf = t => GROUPS.find(g => g[2].some(x => x[0] === t)) || GROUPS[GROUPS.length - 1];
const st = {tab:window.Home ? "home" : "splc", center:null, inds:new Set(), procs:new Set(), listq:"", peer:false, rows:new Set(), more:new Set(), fopen:false, hist:(() => { try{ return JSON.parse(localStorage.getItem("vc-hist")) || []; }catch(e){ return []; } })(), mx:[], mxall:true, lf:{kind:"", stage:"", type:"", item:"", news:""}};
const IDX = {s:{}, c:{}};  // IDX.s[회사] = 그 회사의 공급사 줄, IDX.c[회사] = 그 회사의 고객사 줄
for(const r of D.rows){ (IDX.s[r.c] = IDX.s[r.c] || []).push(r); (IDX.c[r.s] = IDX.c[r.s] || []).push(r); }
// 근거 종류 → [색 묶음, 강도 순서(작을수록 단단함)]
const EV = {"공시":["g",0],"사업보고서":["g",1],"뉴스":["c",2],"보고서":["a",3],"내 보고서":["a",3],"동료 보고서":["a",3],
            "증권사":["b",4],"리포트":["b",4],"회사 IR":["b",4],"IR자료":["b",4],"탐방":["p",5],"녹취":["p",5],"업계 통용":["b",5],"텔레그램":["r",6],"보도·미확인":["r",6]};
const ev = k => EV[k] || ["r",9];

function cap(w){
  if(!w) return "";
  const e = Math.round(w/1e8), jo = Math.floor(e/10000), r = e%10000;
  return (jo ? jo+"조 " : "") + (jo && !r ? "" : r.toLocaleString("ko-KR")+"억");
}
function stale(d){ return (built - new Date(d))/864e5 > 365; }
function badge(k){ return `<span class="badge e-${ev(k)[0]}">${esc(k)}</span>`; }
function co(n){
  const v = D.nodes[n]||{};
  return `<span class="co" data-c="${esc(n)}">${esc(n)}</span>${v.ticker?`<span class="tk">${esc(v.ticker)}</span>`:""}`;
}
function src(r){
  const t = esc(r.src);
  return r.url ? `<a class="src" href="${esc(r.url)}" target="_blank" rel="noopener">${t}</a>` : `<span class="src">${t}</span>`;
}
function dt(r){ return `<span class="dt ${stale(r.date)?"old":""}" title="${stale(r.date)?"근거가 1년 넘음":""}">${esc(r.date)}${stale(r.date)?" ⏳":""}</span>`; }
// 한 관계에 붙은 근거 전부(대표 근거 + 나중에 쌓인 근거). 전재·재인용은 넣을 때 한 건으로 합쳐져 있다
function allEv(r){ return [{kind:r.kind, date:r.date, src:r.src, url:r.url}].concat(r.evs); }
function evBadges(r){ return allEv(r).map(x => { const c = `class="badge e-${ev(x.kind)[0]}" title="${esc(x.src+" · "+x.date)}"`;
  return x.url ? `<a ${c} href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.kind)}</a>` : `<span ${c}>${esc(x.kind)}</span>`; }).join(""); }
function evcell(r){ return `<div class="badges">${evBadges(r)}</div>${dt(r)}`; }
function evfull(r){ return allEv(r).map(x => `${badge(x.kind)} ${src(x)} ${dt(x)}`).join("<br>"); }
// 관계 유형(직접 납품·간접 공급·파트너)과 진행 단계(납품 / 협의·평가 등)는 따로 표시한다
function rank(r){ return r.stage ? 3 : r.type==="파트너" || r.type==="과거" ? 2 : r.type==="간접" ? 1 : 0; }
function live(r){ return !(r.type==="과거" || r.type==="유통" || r.type==="상사" || (r.type==="프로젝트" && stale(r.date))); }  // 파급 계산에 넣는 관계
function rel(r){
  const t = r.type==="과거" ? `<span class="rt ptn" title="예전 거래입니다. 최근 보고서에서 거래가 끊긴 것으로 확인됐습니다">과거</span>`
    : r.type==="파트너" ? `<span class="rt ptn" title="생태계·인증·제휴 관계입니다. 납품 거래로 확인된 것이 아닙니다">파트너</span>`
    : r.type==="간접" ? `<span class="rt ind" title="다른 회사를 거쳐 들어가는 간접 공급">간접</span>`
    : TY[r.type] ? `<span class="rt ty" title="${TY[r.type]}">${r.type}</span>` : `<span class="rt" title="직접 납품">직접</span>`;
  const g = r.stage ? `<span class="stg" title="개발·샘플·MOU 단계: 아직 거래가 아닙니다">${esc(r.stage)}</span>` : r.type==="파트너" || r.type==="과거" ? "" : `<span class="rt ok">납품</span>`;
  return `<div class="rel">${t}${g}</div>`;
}
function itemText(r){ return r.noitem ? "품목 미확인" : r.item; }
function itemCell(r){
  const from = r.evs.find(x => x.item && x.item === r.item);
  let h = r.noitem ? `<span class="noi" title="거래 근거(주요 매출처 등)는 있지만 품목 이름은 확인되지 않았습니다">품목 미확인</span>`
    : esc(r.item) + (from ? ` <span class="xb" title="이 품목 이름은 ${esc(from.kind)} 근거에서 나왔습니다">${esc(from.kind)}</span>` : "");
  for(const x of r.evs) if(x.item && x.item !== r.item) h += `<div class="sub">＋ ${esc(x.kind)}: ${esc(x.item)}</div>`;
  if(r.end.length) h += `<div class="sub">최종 사용처: ${r.end.map(n => D.nodes[n] ? co(n) : esc(n)).join(", ")}</div>`;
  return h;
}
function ex(r){ return r.xb ? `<span title="${esc(r.expo)}"><span class="xb">${esc(r.xb)}</span><span class="ex">${esc(r.xt)}</span></span>` : ""; }
function procOk(r){ return (!st.inds.size || r.ind.some(i => st.inds.has(i))) && (!st.procs.size || r.proc.some(p => st.procs.has(p))); }
function mc(n){ return (D.nodes[n]||{}).mcap || 0; }
function byStrength(who){ return (a,b) => rank(a)-rank(b) || ev(a.kind)[1]-ev(b.kind)[1] || mc(b[who])-mc(a[who]); }
// 규모: 시가총액(해외 상장사는 원화로 바꾼 값). 시총이 없는 비상장·공공기관은 관계표에서 그 회사에 납품하는 공급사 수로 어림한다(3곳 이상일 때 1곳 = 1조 원):
// 삼성디스플레이·한국수력원자력·방위사업청 같은 큰 발주처가 소형 상장사 아래로 밀리지 않게 하는 값이고 화면에 숫자로 보이지는 않는다
const DEG = {}; for(const r of D.rows) if(!r.stage) DEG[r.c] = (DEG[r.c]||0)+1;
function size(n){ return mc(n) || (DEG[n] >= 3 ? DEG[n]*1e12 : 0); }
function shr(r){ return r.xb === "매출 비중" ? (r.xv||0) : 0; }
// 지도·공급망 표에서 줄 세우는 순서(회사마다 같은 규칙). 이 회사 기준(기본): 고객사는 이 회사 매출에서 차지하는 비중이 공시된 곳 → 큰 회사, 공급사는 큰 회사부터.
// 상대 회사 기준(st.peer): 공급사를 그 회사 매출에서 이 회사가 차지하는 비중 순으로. 고객사의 매입 비중은 공시되지 않아 고객사 순서는 같다
function byView(who){ return (a,b) => rank(a)-rank(b) || (who === "c" || st.peer ? shr(b)-shr(a) : 0) || size(b[who])-size(a[who]) || ev(a.kind)[1]-ev(b.kind)[1]; }
// 공정 묶음 [[이름, 줄]]에서 10곳이 넘는 묶음은 품목 종류(줄의 sub: 장비·소재·부품 등)로 한 번 더 나눈다. 이름은 '공정 종류'
function bySub(groups){
  return groups.flatMap(([g, list]) => {
    if(list.length <= 10) return [[g, list]];
    const m = {}; for(const r of list){ const k = r.proc[0] === g && r.sub != null ? r.sub : "?"; (m[k] = m[k] || []).push(r); }
    const ks = Object.keys(m); if(ks.length < 2) return [[g, list]];
    const ord = k => k === "" || k === "?" ? 2 : k === "품목 미확인" ? 3 : k.startsWith("기타") ? 1 : 0;  // 이름 있는 종류 → 기타 부품 → 그 밖 → 품목 미확인
    return ks.sort((a,b) => ord(a)-ord(b) || m[b].length-m[a].length).map(k => [g + " " + (k === "" || k === "?" ? "그 밖" : k), m[k]]);
  });
}
const SEG = D.segs || {};
function segsOf(c, rows){  // 공급사를 가운데 회사의 사업부별로: [[사업부, 줄, 설명]]. 공급사가 붙은 사업부가 둘 이상일 때만
  const s = SEG[c]; if(!s) return null;
  const m = {}; for(const r of rows) (m[r.seg || s.rest] = m[r.seg || s.rest] || []).push(r);
  const named = s.list.filter(x => m[x.n]); if(named.length < 2) return null;
  return named.map(x => [x.n, m[x.n], x.p]).concat(m[s.rest] ? [[s.rest, m[s.rest], "전사 공통 구매이거나 품목만으로 사업부를 가릴 수 없는 곳"]] : []);
}
function resolve(q){
  q = q.trim().toLowerCase(); if(!q) return null;
  for(const [n,v] of Object.entries(D.nodes)) if(n.toLowerCase()===q || v.ticker===q || (v.alias||[]).includes(q)) return n;
  return Object.keys(D.nodes).find(n => n.toLowerCase().includes(q)) || null;
}
function degree(n){ return D.rows.filter(r => r.s===n || r.c===n).length; }

function peers(c){
  // 같은 공정으로 같은 고객에 납품하는 회사(겹치는 고객 수 순)
  const mine = D.rows.filter(r => r.s===c && rank(r) < 2), score = {};
  for(const m of mine) for(const r of D.rows)
    if(rank(r) < 2 && r.c===m.c && r.s!==c && r.proc.some(p => m.proc.includes(p))) (score[r.s] = score[r.s] || new Set()).add(r.c);
  return Object.entries(score).map(([n,s]) => [n,[...s]]).sort((a,b) => b[1].length-a[1].length || mc(b[0])-mc(a[0])).slice(0,8);
}

function tally(rows){ const n = [0,0,0,0]; rows.forEach(r => n[rank(r)]++);
  return `납품 ${n[0]}` + (n[1] ? ` · 간접 ${n[1]}` : "") + (n[2] ? ` · 파트너·과거 ${n[2]}` : "") + (n[3] ? ` · 진행 중 ${n[3]}` : ""); }
function hbar(v, max, soft){ return `<span class="bar-t"><span class="bar-f${soft ? " soft" : ""}" style="width:${Math.max(3, Math.min(100, v/max*100)).toFixed(0)}%"></span></span>`; }
// 검색 자동완성: 이름·종목코드·다른 이름으로 찾아 시가총액 순으로 8곳까지 보여 준다(종목이 2,500곳이라 브라우저 기본 목록으로는 고르기 어렵다)
const SIDX = Object.entries(D.nodes).map(([n, v]) => ({n, v, k:[n.toLowerCase(), v.ticker || ""].concat(v.alias || [])}));
const MKT = {KOSPI:"코스피", KOSDAQ:"코스닥"};
function matches(q){
  q = q.trim().toLowerCase(); if(!q) return [];
  const out = [];
  for(const x of SIDX){ let s = 9;
    for(const k of x.k){ if(k === q){ s = 0; break; } if(k.startsWith(q)) s = Math.min(s, 1); else if(k.includes(q)) s = Math.min(s, 2); }
    if(s < 9) out.push([s, -(x.v.mcap || 0), x]); }
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 8).map(x => x[2]);
}
function suggest(inp){
  const box = document.createElement("div"); box.className = "sug"; box.hidden = true; inp.parentNode.appendChild(box);
  let list = [], at = -1;
  const pick = n => { inp.value = ""; list = []; box.hidden = true; inp.blur(); go(st.tab==="ripple"||st.tab==="map"||st.tab==="co"?st.tab:"splc", n); };
  const paint = () => { box.hidden = !list.length;
    box.innerHTML = list.map((x, i) => `<button type="button" class="sug-i${i === at ? " on" : ""}" data-sg="${i}"><b>${esc(x.n)}</b><span>${x.v.ticker ? esc(x.v.ticker) + (x.v.market ? " · " + esc(MKT[x.v.market] || x.v.market) : "") : "비상장·해외"}</span><em>${x.v.solo ? "기업 정보" : "공급망 " + degree(x.n) + "건"}</em></button>`).join(""); };
  inp.addEventListener("input", () => { list = matches(inp.value); at = -1; paint(); });
  inp.addEventListener("focus", () => { if(inp.value.trim()){ list = matches(inp.value); paint(); } });
  inp.addEventListener("blur", () => setTimeout(() => { box.hidden = true; }, 180));
  inp.addEventListener("keydown", e => {
    if(e.key === "Escape"){ box.hidden = true; return; }
    if((e.key !== "ArrowDown" && e.key !== "ArrowUp") || !list.length) return;
    e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length; paint(); });
  box.addEventListener("pointerdown", e => { const b = e.target.closest("[data-sg]"); if(b){ e.preventDefault(); pick(list[+b.dataset.sg].n); } });
  inp.form.addEventListener("submit", e => { e.preventDefault(); const n = at >= 0 ? list[at].n : list[0] ? list[0].n : resolve(inp.value);
    if(n) pick(n); else { inp.value = ""; inp.placeholder = "찾을 수 없음"; } });
}
function exBar(r){  // 노출: 숫자 대신 막대로 비교한다. '매출 비중'만 진한 막대(같은 기준끼리 비교 가능), 나머지 기준은 옅은 막대
  if(!r.xb) return `<span class="nox" title="매출 비중은 공급계약 공시(계약 금액 ÷ 매출)나 사업보고서 주요 매출처에서만 계산합니다. 이 관계의 근거에는 금액·비중이 없습니다">비중 미확인 · 근거 ${esc(r.kind)}</span>`;
  const share = r.xb === "매출 비중";
  return `<div class="xrow" title="${esc(r.expo)}">${hbar(r.xv||0, 60, !share)}<span class="ex">${esc(r.xt)}</span>${share ? "" : `<span class="xb">${esc(r.xb)}</span>`}</div>`;
}
function about(c, v){  // 뭐 하는 회사인지: KRX 상장법인 목록의 주요제품·업종, 없으면 관계표의 납품 품목
  const items = [...new Set(D.rows.filter(r => r.s === c && !r.noitem && !r.stage).map(r => r.item))].slice(0, 3);
  if(!v.prod && !v.biz && !items.length) return "";
  // 위키에 적어 둔 설명(sector)이 있으면 그것이 소개다. 없을 때만 KRX 주요제품을 쓰고, 업종은 '분류'라고 밝혀 작게 둔다
  return `<div class="about">${v.sector ? "" : (v.prod ? `<b>${esc(v.prod)}</b>` : "") + (v.biz ? `<span>KRX 업종 분류: ${esc(v.biz)}</span>` : "")}${items.length ? `<span>관계표의 납품 품목: ${esc(items.join(" · "))}</span>` : ""}</div>`;
}
const VIEWTIP = "이 회사 기준: 큰 회사부터 세웁니다. 고객사는 이 회사 매출에서 차지하는 비중이 공시된 곳이 먼저입니다. 상대 회사 기준: 공급사를 그 회사 매출에서 이 회사가 차지하는 비중이 큰 순서로 세웁니다. 고객사가 사 가는 금액에서 이 회사가 차지하는 비중은 공시되지 않아 고객사 순서는 같습니다.";
const BUY = "이 회사 제품을 사다 쓰는 곳";
function isBuyer(r){ return (r.src||"").includes("주요 매입처"); }
// 고객사 칸에서 '주요 수요처'와 따로 묶는 관계: 유통사·상사(되파는 곳), 위탁생산 고객(생산을 맡기는 곳), 그 밖에 이 회사를 '주요 매입처'로 적은 곳
const DG = "유통사 · 상사", FG = "위탁생산 고객";
const SIDE = {[DG]:"이 회사 제품을 받아 되파는 곳입니다. 실제 수요처는 그 뒤에 있습니다", [FG]:"설계·물질을 가져와 이 회사에 생산을 맡기는 곳입니다(파운드리·CDMO·OEM 등)",
  [BUY]:"상대 회사가 자기 보고서에 이 회사를 '주요 매입처'로 적은 관계입니다. 이 회사의 원재료·제품을 받아 쓰는 쪽이라, 이 회사 실적을 좌우하는 수요처와는 구분합니다"};
function sideOf(r){ return r.type==="유통" || r.type==="상사" ? DG : r.type==="위탁생산" ? FG : isBuyer(r) ? BUY : ""; }
const TY = {"그룹":"같은 기업집단 안의 거래입니다", "유통":"고객이 이 제품을 받아 되파는 유통 관계입니다", "상사":"상사를 거쳐 파는 거래입니다. 실제 수요처는 따로 있습니다",
  "위탁생산":"고객이 설계·물질을 주고 공급사가 만들어 주는 거래입니다(파운드리·CDMO·OEM 등)", "프로젝트":"공사·구축 같은 일회성 수주입니다. 계약이 끝나면 관계도 끝날 수 있습니다"};
function trail(){  // 뒤로 가기 + 최근 본 기업
  const h = st.hist.filter(n => n !== st.center && D.nodes[n]).slice(0, 7);
  return `<div class="trail"><button class="chip" data-back="1">← 뒤로</button>${h.length ? `<span>최근 본 기업</span>` + h.map(n => `<button class="chip" data-c="${esc(n)}">${esc(n)}</button>`).join("") : ""}</div>`;
}
function viewSPLC(){
  const c = st.center, v = D.nodes[c]||{};
  const cmp = byView;
  const sup = D.rows.filter(r => r.c===c && procOk(r)).sort(cmp("s"));
  const cus = D.rows.filter(r => r.s===c && procOk(r)).sort(cmp("c"));
  // 한 줄: 회사 · 품목 · 노출 막대 · 시총. 근거·공정·단계는 줄을 눌렀을 때 펼친다
  const line = (r, who) => { const k = r.s+"|"+r.c+"|"+r.item, open = st.rows.has(k);
    return `<tr class="row ${r.stage?"pend":r.type==="파트너"?"ptn":""}${open?" open":""}" data-row="${esc(k)}"><td>${co(r[who])}${r.stage ? ` <span class="stg">${esc(r.stage)}</span>` : r.type ? ` <span class="rt ${r.type==="파트너"?"ptn":"ind"}">${esc(r.type)}</span>` : ""}</td>
      <td class="it">${esc(itemText(r))}</td><td>${exBar(r)}</td><td class="num"><span class="pr">${cap(mc(r[who]))}</span></td><td class="chev">${open?"▴":"▾"}</td></tr>`
      + (open ? `<tr class="det"><td colspan="5"><div class="detg"><div><b>품목</b>${itemCell(r)}</div><div><b>공정 · 관계</b>${esc(r.proc.join("·"))}${rel(r)}</div>${r.xb ? `<div><b>노출</b>${ex(r)}<div class="sub">${esc(r.expo)}</div></div>` : ""}<div><b>근거</b>${evfull(r)}</div></div></td></tr>` : ""); };
  // 목록: 공정·산업별로 묶고 묶음마다 5곳까지만 먼저 보여 준다(8곳 이하거나 묶음이 하나면 그냥 나열). 공급사는 사업부 표가 있는 회사면 사업부 → 공정 두 단계로 묶는다
  const side = (rows, who, title) => {
    if(!rows.length) return `<section class="pane" id="p-${who}"><h3>${title}</h3><div class="empty">관계표에 없음</div></section>`;
    const sg = who === "s" ? segsOf(c, rows) : null;
    const block = (rows, pre) => {
      const m = {}; rows.forEach(r => (m[r.proc[0]||"기타"] = m[r.proc[0]||"기타"] || []).push(r));
      let gl = bySub(Object.entries(m).sort((a,b) => b[1].length-a[1].length));
      // 고객사 칸: 상대 회사가 자기 보고서의 '주요 매입처'로 이 회사를 적은 관계는 수요처가 아니라 이 회사 물건을 사다 쓰는 곳(유통·파운드리 이용)이다
      const buy = who === "c" ? rows.filter(r => sideOf(r)).sort((a,b) => size(b.c)-size(a.c)) : [], main = buy.length ? rows.filter(r => !sideOf(r)) : rows;
      const flat = !buy.length && (gl.length < 2 || rows.length <= 8), whole = flat && !(pre && rows.length > 8); if(flat) gl = [["", rows]];
      if(buy.length){ const m2 = {}; main.forEach(r => (m2[r.proc[0]||"기타"] = m2[r.proc[0]||"기타"] || []).push(r));
        gl = (main.length > 8 && Object.keys(m2).length > 1 ? bySub(Object.entries(m2).sort((a,b) => b[1].length-a[1].length)) : main.length ? [["주요 수요처", main]] : []).concat([DG, FG, BUY].map(g => [g, buy.filter(r => sideOf(r) === g)]).filter(x => x[1].length)); }
      return gl.map(([g, list]) => { const key = who+"|"+pre+g, all = whole || st.more.has(key);
        return (g ? `<tr class="grp${SIDE[g] ? " buy" : ""}"><td colspan="5"><b>${esc(g)}</b><span>${list.length}곳${SIDE[g] ? " · "+SIDE[g] : ""}</span></td></tr>` : "") + (all ? list : list.slice(0,5)).map(r => line(r, who)).join("")
          + (!whole && list.length > 5 ? `<tr class="more"><td colspan="5"><button class="lnk" data-more="${esc(key)}">${all ? "접기 ▴" : `＋ ${list.length-5}곳 더 보기`}</button></td></tr>` : ""); }).join("");
    };
    const body = sg ? sg.map(([name, list, tip]) => `<tr class="seg"><td colspan="5"><b>${esc(name)}</b><span>${list.length}곳 · ${esc(tip)}</span></td></tr>` + block(list, name+"|")).join("") : block(rows, "");
    const dir = who === "s" ? ` · <button class="lnk" data-sx="1" title="${VIEWTIP}">보는 방향: ${st.peer ? "상대 회사 기준" : "이 회사 기준"} ⇄</button>` : "";
    const note = sg ? `<p class="segnote">사업부 이름은 <a href="${esc(SEG[c].url)}" target="_blank" rel="noopener">${esc(c)} ${esc(SEG[c].asof)}</a>의 구분입니다. 어느 사업부의 구매인지는 보고서에 없어 품목·공정으로 나눴고, 가릴 수 없는 곳은 '${esc(SEG[c].rest)}'에 뒀습니다.</p>` : "";
    return `<section class="pane" id="p-${who}"><h3>${title} <span>${tally(rows)}${dir}</span></h3>${note}
      <div class="scroll"><table class="sp"><tbody>${body}</tbody></table></div></section>`; };
  // 요약: 매출 비중이 큰 상대, 공정 분포
  const share = rows => rows.filter(r => r.xb==="매출 비중" && !r.stage).sort((a,b) => (b.xv||0)-(a.xv||0)).slice(0,4);
  const mini = (title, list, who) => list.length ? `<div class="sum"><h4>${title}</h4>${list.map(r => `<div class="srow"><span class="sn">${co(r[who])}</span>${hbar(r.xv||0, 100)}<b>${esc(r.xt)}</b></div>`).join("")}</div>` : "";
  const dist = (title, rows) => { const m = {}; rows.forEach(r => m[r.proc[0]||"기타"] = (m[r.proc[0]||"기타"]||0)+1);
    const d = Object.entries(m).sort((a,b) => b[1]-a[1]).slice(0,6); if(d.length < 2) return "";
    return `<div class="sum"><h4>${title}</h4>${d.map(([g,n]) => `<div class="srow"><span class="sn">${esc(g)}</span>${hbar(n, d[0][1], true)}<b>${n}곳</b></div>`).join("")}</div>`; };
  const pr = peers(c), n = rows => rows.filter(r => rank(r) < 2).length, w = rows => rows.length - n(rows);
  const tile = (num, label, extra) => `<div><b>${num}</b><span>${label}${extra ? ` <small>+${extra} 파트너·진행</small>` : ""}</span></div>`;
  const hid = D.rows.filter(r => r.c===c || r.s===c).length - sup.length - cus.length;
  return `<div class="splc">${hid ? `<div class="warn">산업·공정 필터 때문에 관계 ${hid}건이 가려져 있습니다. <button class="lnk" data-clearf="1">필터 풀기</button></div>` : ""}
    <section class="center">
      <div class="chead"><div><div class="nm">${esc(c)}${(v.ticker || v.fsym) && window.Company ? ` <a class="chip" href="#/co/${encodeURIComponent(c)}">종목 페이지 →</a>` : ""}</div>
        <div class="cd">${v.ticker?esc(v.ticker)+(v.market?" · "+esc(v.market):""):"비상장·해외"}</div>${v.sector?`<div class="sect">${esc(v.sector)}</div>`:""}${about(c, v)}</div>
        <div class="tiles">${tile(n(sup), "공급사", w(sup))}${tile(n(cus.filter(r => !sideOf(r))), "고객사", w(cus))}${v.mcap ? tile(cap(v.mcap), "시가총액") : ""}</div></div>
      <div class="sums">${mini("매출 비중이 큰 고객", share(cus), "c")}${mini("이 회사에 많이 기대는 공급사", share(sup), "s")}${dist("공급사 공정 분포", sup) || dist("고객사 분포", cus)}</div>
      <div class="kv"></div>
      <p class="note"><a href="#/map/${encodeURIComponent(c)}">▶ 지도로 펼쳐 보기</a> · <a href="#/ripple/${encodeURIComponent(c)}">▶ 파급 종목 보기</a></p>
      ${pr.length?`<div class="peers"><h4>같은 고객을 둔 회사</h4>${pr.map(([n,cs]) => `<div>${co(n)} <small>${esc(cs.slice(0,3).join("·"))}${cs.length>3?" 외 "+(cs.length-3):""}</small></div>`).join("")}</div>`:""}
    </section>
    <div class="sides${sup.length && cus.length ? "" : " one"}">${sup.length || !cus.length ? side(sup,"s","◀ 공급사") : ""}${cus.length || !sup.length ? side(cus,"c","고객사 ▶") : ""}</div>
  </div>`;
}

function ripple(target){
  // 1차 = target에 납품하는 회사. 2차 = 1차 회사에 납품하는 회사인데, 두 거래가 같은 사업으로 이어지는지를 같이 본다:
  //   link 0 = 근거에 최종 사용처로 target이 적혀 있음, 1 = 두 구간의 공정이 같음(경로는 미확인), 2 = 중간 회사만 같음(기타 거래처)
  const one = [], pend = [], seen = new Set([target]);
  for(const r of D.rows.filter(x => x.c===target && procOk(x) && live(x)).sort(byStrength("s"))){
    if(r.stage){ pend.push(r); continue; }
    if(seen.has(r.s)) continue; seen.add(r.s); one.push(r);
  }
  const best = {}, cmp = byStrength("s");
  for(const via of one) for(const r of IDX.s[via.s] || []){
    if(r.stage || !live(r) || seen.has(r.s)) continue;
    const link = r.end.includes(target) ? 0 : r.proc.some(p => p !== "기타" && via.proc.includes(p)) ? 1 : 2, o = best[r.s];
    if(!o || link < o.link || (link === o.link && cmp(r, o.r) < 0)) best[r.s] = {r, via, link};
  }
  for(const r of D.rows) if(!r.stage && r.end.includes(target) && r.c !== target && !seen.has(r.s) && !best[r.s]) best[r.s] = {r, via:null, link:0};
  const two = Object.values(best).sort((a,b) => a.link-b.link || cmp(a.r, b.r)), done = new Set();
  return {one, two: two.filter(x => x.link < 2), other: two.filter(x => x.link === 2),
          pend: pend.filter(r => !seen.has(r.s) && !done.has(r.s) && done.add(r.s))};
}
function viewRipple(){
  const c = st.center;
  const n = x => (IDX.s[x] || []).filter(r => !r.stage).length;
  const opts = Object.keys(D.nodes).filter(n).sort((a,b) => n(b)-n(a));
  const R = ripple(c), k0 = R.two.filter(x => x.link === 0).length;
  const tail = r => `<td class="pc" data-l="공정">${esc(r.proc.join("·"))}</td><td data-l="노출">${ex(r)}</td><td>${evcell(r)}</td><td class="num" data-l="시총"><span class="pr">${cap(mc(r.s))}</span></td>`;
  const rows = R.one.map(r => `<tr><td><span class="hop">1차</span></td><td>${co(r.s)}${rel(r)}</td><td class="route">${esc(r.s+" → "+c)}</td><td>${itemCell(r)}</td><td></td>${tail(r)}</tr>`)
    .concat(R.two.map(({r,via,link}) => `<tr><td><span class="hop h2">2차</span><div class="sub">${link===0?"최종 사용처 확인":"공정 같음 · 경로 미확인"}</div></td><td>${co(r.s)}${rel(r)}</td>
      <td class="route">${esc(r.s+" → "+r.c+" → "+c)}</td><td>${itemCell(r)}</td>
      <td data-l="다음 구간">${via ? `<span class="dt">${esc(via.s)} → ${esc(c)}</span><br>${esc(itemText(via))}` : `<span class="dt">근거에 최종 사용처로 적힘</span>`}</td>${tail(r)}</tr>`))
    .concat(R.pend.map(r => `<tr class="pend"><td><span class="stg">진행</span></td><td>${co(r.s)}${rel(r)}</td><td class="route">${esc(r.s+" → "+c)}</td><td>${itemCell(r)}</td><td></td>${tail(r)}</tr>`));
  return `<div class="bar" style="padding:0 0 10px;border:0">
      <span class="lbl">뉴스 주인공(고객사)</span>
      <select id="rsel">${opts.includes(c)?"":`<option selected>${esc(c)}</option>`}${opts.map(x=>`<option value="${esc(x)}" ${x===c?"selected":""}>${esc(x)} (${n(x)})</option>`).join("")}</select>
      <span class="lbl">1차는 위 산업·공정 칩으로 거릅니다(2차는 거르지 않음)</span>
    </div>
    <section class="pane"><h3>${esc(c)} 파급 종목 <span>RIPPLE · 1차 ${R.one.length} · 2차 ${R.two.length}(최종 사용처 확인 ${k0})${R.pend.length?` · 진행 중 ${R.pend.length}`:""}</span></h3>
    ${rows.length?`<div class="scroll"><table class="cards"><thead><tr><th>차수</th><th>종목</th><th>경로</th><th>이 회사가 파는 품목</th><th>중간 회사 → ${esc(c)}</th><th>공정</th><th>노출</th><th>근거</th><th class="num">시총</th></tr></thead><tbody>
    ${rows.join("")}
    </tbody></table></div>`:`<div class="empty">해당하는 공급사가 없습니다. 산업·공정 필터를 풀어 보세요.</div>`}</section>
    ${R.other.length?`<details class="other"><summary>1차 공급사의 기타 거래처 ${R.other.length}곳 — 중간 회사만 같고, 같은 사업으로 이어진다는 근거가 없어 파급 종목에서 뺐습니다</summary>
      <section class="pane"><div class="scroll"><table class="cards"><thead><tr><th>회사</th><th>이 회사 → 중간 회사</th><th>중간 회사 → ${esc(c)}</th><th>근거</th><th class="num">시총</th></tr></thead><tbody>
      ${R.other.map(({r,via}) => `<tr><td>${co(r.s)}</td><td><span class="dt">${esc(r.c)}에</span> ${esc(itemText(r))} <span class="dt">(${esc(r.proc.join("·"))})</span></td>
        <td>${esc(itemText(via))} <span class="dt">(${esc(via.proc.join("·"))})</span></td><td>${evcell(r)}</td><td class="num"><span class="pr">${cap(mc(r.s))}</span></td></tr>`).join("")}
      </tbody></table></div></section></details>`:""}
    <p class="note">1차 = 그 회사에 직접 납품. 2차 = 1차 회사에 납품하는 회사 가운데 ① 근거에 최종 사용처가 적혀 있거나 ② 두 구간의 공정이 같은 경우만 올렸습니다(②는 같은 사업으로 이어지는지 확인된 것이 아닙니다). 관계가 있다는 뜻이고 수혜 규모를 뜻하지는 않습니다. 노출 칸의 작은 글씨가 기준입니다: '매출 비중' = 그 고객 한 곳이 공급사 매출에서 차지하는 비율, '최대 계약/매출' = 최근 1년 공급계약 공시 중 가장 큰 계약의 매출 대비 비율, '고객 N곳 합산'·'국내 매출'은 여러 고객을 합친 값입니다.</p>`;
}

function mxCompare(){
  // 고른 고객사들에 같이 납품하는 공급사와, 고객마다 무엇을 파는지
  const cs = st.mx, cell = {}, cmp = byStrength("s");
  for(const r of D.rows){ if(!cs.includes(r.c) || !procOk(r)) continue; const m = cell[r.s] = cell[r.s] || {}; if(!m[r.c] || cmp(r, m[r.c]) < 0) m[r.c] = r; }
  const deliv = (s, c) => cell[s][c] && rank(cell[s][c]) < 2, hits = s => cs.filter(c => deliv(s, c)).length;
  const sups = Object.keys(cell).filter(s => st.mxall ? hits(s) === cs.length : true).sort((a,b) => hits(b)-hits(a) || mc(b)-mc(a));
  return `<section class="pane"><h3>${st.mxall?"공통 공급사":"고른 고객사의 공급사"} <span>${esc(cs.join(st.mxall?" ∩ ":" ∪ "))} · ${sups.length}곳${st.mxall?" (납품 기준: 파트너·진행 중은 세지 않음)":""}</span></h3>
    ${sups.length?`<div class="scroll"><table class="cmp"><thead><tr><th>공급사</th><th class="num">시총</th>${cs.map(c => `<th>${co(c)}에 파는 것</th>`).join("")}</tr></thead><tbody>
    ${sups.map(s => `<tr><td>${co(s)}</td><td class="num"><span class="pr">${cap(mc(s))}</span></td>${cs.map(c => { const r = cell[s][c];
      return r ? `<td class="${r.stage?"pend":""}">${itemCell(r)}<div class="sub">${esc(r.proc.join("·"))}</div>${rel(r)}<div style="margin-top:3px">${ex(r)}</div><div style="margin-top:3px">${evcell(r)}</div></td>` : `<td class="none">–</td>`; }).join("")}</tr>`).join("")}
    </tbody></table></div>`:`<div class="empty">고른 고객사 모두에 납품하는 공급사가 관계표에 없습니다. '모두에 납품하는 곳만'을 끄거나 필터를 풀어 보세요.</div>`}</section>`;
}
function viewMatrix(){
  const rows = D.rows.filter(r => procOk(r) && rank(r) < 2);
  const cnt = {}; for(const r of rows) (cnt[r.c] = cnt[r.c] || new Set()).add(r.s);
  const all = Object.entries(cnt).sort((a,b) => b[1].size-a[1].size).map(x => x[0]);
  const bar = `<div class="bar" style="padding:0 0 10px;border:0"><span class="lbl">고객사 비교</span>
      ${st.mx.map(n => `<button class="chip on" data-mx="${esc(n)}" title="빼기">${esc(n)} ✕</button>`).join("")}
      <form id="mxf" style="display:inline"><input class="filter" id="mxq" list="mxnames" placeholder="고객사 추가 → Enter" autocomplete="off"><datalist id="mxnames">${all.slice(0,400).map(n => `<option value="${esc(n)}">`).join("")}</datalist></form>
      <button class="chip" data-mxp="삼성전자|SK하이닉스">삼성전자 + SK하이닉스</button><button class="chip" data-mxp="현대차|기아">현대차 + 기아</button>
      ${st.mx.length>=2?`<label class="lbl"><input type="checkbox" id="mxall" ${st.mxall?"checked":""}> 모두에 납품하는 곳만</label>`:""}
      ${st.mx.length?`<button class="chip" data-mxp="">비우기</button>`:`<span class="lbl">두 곳 이상 고르면 공통 공급사와 양쪽에 파는 품목을 나란히 보여 줍니다</span>`}</div>`;
  if(st.mx.length >= 2) return bar + mxCompare();
  const cols = all.filter(c => cnt[c].size >= 3).slice(0,14);
  if(!cols.length) return bar + `<div class="empty">공급사가 3곳 이상인 고객사가 없습니다. 산업·공정 필터를 풀어 보세요.</div>`;
  const cell = {}; const sups = new Set();
  for(const r of rows){ if(!cols.includes(r.c)) continue; sups.add(r.s);
    const k = r.s+"|"+r.c; if(!cell[k] || ev(r.kind)[1] < ev(cell[k].kind)[1]) cell[k] = r; }
  const main = n => { const f = {}; for(const r of rows) if(r.s===n) for(const p of r.proc) f[p]=(f[p]||0)+1; return Object.entries(f).sort((a,b)=>b[1]-a[1])[0][0]; };
  const groups = {}; for(const n of sups){ const g = main(n); (groups[g] = groups[g] || []).push(n); }
  let body = "";
  for(const g of Object.keys(groups).sort((a,b) => groups[b].length-groups[a].length)){
    body += `<tr class="grp"><td colspan="${cols.length+2}">${esc(g)} · ${groups[g].length}</td></tr>`;
    for(const n of groups[g].sort((a,b) => mc(b)-mc(a)))
      body += `<tr><td class="name">${co(n)}</td><td class="num"><span class="pr">${cap(mc(n))}</span></td>${cols.map(c => { const r = cell[n+"|"+c];
        return `<td>${r?`<span class="dot e-${ev(r.kind)[0]}" data-c="${esc(n)}" title="${esc(n+" → "+c+": "+itemText(r)+" ("+r.kind+" "+r.date+")")}"></span>`:""}</td>`; }).join("")}</tr>`;
  }
  return bar + `<section class="pane"><h3>공급사 × 주요 고객사 <span>MATRIX · 공급사 ${sups.size} × 고객사 ${cols.length} · 납품 기준(파트너·진행 중 제외)</span></h3>
    <div class="scroll"><table class="mx"><thead><tr><th class="name">공급사</th><th class="num">시총</th>${cols.map(c => `<th class="col" data-c="${esc(c)}">${esc(c)}<br><span class="dt">${cnt[c].size}</span></th>`).join("")}</tr></thead>
    <tbody>${body}</tbody></table></div></section>
    <p class="note">네모 색 = 근거 종류(그 쌍에서 가장 단단한 근거). 네모에 마우스를 올리면 품목이 보이고, 누르면 그 공급사로 갑니다. 공급사가 3곳 이상인 고객사만 열로 올렸습니다. 고객사 이름 아래 숫자는 납품 관계만 센 것이라, 파트너·진행 중까지 세는 공급망 탭 숫자보다 작을 수 있습니다.</p>`;
}

function viewList(){
  const q = st.listq.trim().toLowerCase(), f = st.lf;
  const first = r => r.evs.find(x => x.first) || r;  // 이 관계를 처음 찾은 근거: 표시가 있으면 그것, 없으면 대표 근거
  const news = r => allEv(r).some(x => x.kind === "뉴스");
  const rows = D.rows.filter(r => procOk(r)
    && (!q || [r.s, r.c, r.item, r.type, r.stage ? "진행 중 "+r.stage : "", (D.nodes[r.s]||{}).ticker, r.end.join(" ")].concat(allEv(r).map(x => x.src+" "+x.kind+" "+(x.item||""))).join(" ").toLowerCase().includes(q))
    && (!f.kind || allEv(r).some(x => x.kind === f.kind))
    && (!f.stage || (f.stage === "납품" ? !r.stage : f.stage === "진행 중" ? !!r.stage : r.stage === f.stage))
    && (!f.type || (r.type || "직접") === f.type)
    && (!f.item || (f.item === "미확인") === r.noitem)
    && (!f.news || (f.news === "new" ? first(r).kind === "뉴스" : f.news === "add" ? news(r) && first(r).kind !== "뉴스" : allEv(r).length > 1)));
  const kinds = [...new Set(D.rows.flatMap(r => allEv(r).map(x => x.kind)))].sort((a,b) => ev(a)[1]-ev(b)[1]);
  const stages = [...new Set(D.rows.map(r => r.stage).filter(Boolean))];
  const sel = (k, label, opts) => `<select data-lf="${k}"><option value="">${label}: 전체</option>${opts.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${f[k]===v?"selected":""}>${esc(t)}</option>`; }).join("")}</select>`;
  return `<div class="bar" style="padding:0 0 10px;border:0"><input class="filter" id="lq" placeholder="검색: 기업·품목·출처" value="${esc(st.listq)}">
      ${sel("kind","출처",kinds)}${sel("stage","거래 단계",["납품","진행 중"].concat(stages))}${sel("type","관계 유형",["직접","간접","파트너","그룹","유통","상사","위탁생산","프로젝트","과거"])}${sel("item","품목",[["확인","품목 확인"],["미확인","품목 미확인"]])}
      ${sel("news","근거 누적",[["new","기사로 먼저 찾은 관계"],["add","기사로 보강한 관계"],["multi","근거 2건 이상"]])}</div>
    <section class="pane"><h3>전체 관계 <span>ALL · ${rows.length} (${tally(rows)})</span></h3><div class="scroll"><table class="cards">
    <thead><tr><th>공급사</th><th>→ 고객사</th><th>품목</th><th>공정</th><th>노출</th><th>근거</th></tr></thead><tbody>
    ${rows.map(r=>`<tr class="${r.stage?"pend":r.type==="파트너"?"ptn":""}"><td>${co(r.s)}${rel(r)}</td><td data-l="→">${co(r.c)}</td><td>${itemCell(r)}</td><td class="pc" data-l="공정">${esc(r.proc.join("·"))}</td><td data-l="노출">${ex(r)}</td><td>${evfull(r)}</td></tr>`).join("")}
    </tbody></table></div></section>
    <p class="note">'기사로 먼저 찾은 관계' = 기사로 처음 등록한 관계(이후 공시·보고서가 붙어 대표 근거가 바뀌어도 유지됩니다). '기사로 보강한 관계' = 공시·보고서 등으로 이미 있던 관계에 기사가 품목·라인 근거로 붙은 경우. 같은 기사의 전재·재인용은 한 건으로 셉니다.</p>`;
}
// ── 지도: 가운데 기업에서 공급사(왼쪽)·고객사(오른쪽)를 가지처럼 펼친다
const mp = {center:null, open:new Set(), all:new Set(), shut:new Set(), sel:null, tf:null, nodes:[], byId:{}};
const MW = {root:176, seg:196, grp:176, co:230, more:230}, MGAP = 48, MROW = 24;
function links(name, side, filt){
  // side "s" = name의 공급사, "c" = name의 고객사. 상대 회사마다 가장 단단한 줄 하나만
  const best = {}, cmp = byStrength(side);
  for(const r of IDX[side][name] || []){
    if(filt && !procOk(r)) continue;
    const o = r[side]; if(o === name) continue;
    if(!best[o] || cmp(r, best[o]) < 0) best[o] = r;
  }
  return Object.values(best).sort(byView(side));
}
function tw(s, fs){ let w = 0; for(const ch of String(s)){ const c = ch.codePointAt(0); w += c > 0x2e7f ? 1 : c === 32 ? .3 : (c >= 48 && c <= 57) || (c >= 65 && c <= 90) ? .66 : .56; } return w*fs; }
function cut(s, px, fs){ s = String(s); if(tw(s, fs) <= px) return s; let o = ""; for(const ch of s){ if(tw(o+ch+"…", fs) > px) break; o += ch; } return o ? o+"…" : ""; }
function mapTree(side){
  const c = st.center, root = {id:side, type:"root", name:c, side, kids:[]};
  const rows = links(c, side, true), lim = rows.length > 60 ? 5 : rows.length > 24 ? 8 : 99;
  const capped = (rs, pid, lim, path) => {
    const show = mp.all.has(pid) ? rs : rs.slice(0, lim);
    const out = show.map(r => {
      const name = r[side], id = pid + ">" + name, p2 = path.concat(name);
      const ks = links(name, side, false).filter(k => !p2.includes(k[side]));
      return {id, type:"co", name, side, r, cnt:ks.length, kids: mp.open.has(id) ? capped(ks, id, 8, p2) : []};
    });
    if(rs.length > show.length) out.push({id:pid+">+", type:"more", pid, side, n:rs.length-show.length, kids:[]});
    return out;
  };
  const procs = (rs, pid) => {  // 공정별 묶음
    const g = {};
    for(const r of rs){ const p = (st.procs.size && r.proc.find(x => st.procs.has(x))) || r.proc[0] || "기타"; (g[p] = g[p] || []).push(r); }
    return bySub(Object.entries(g).sort((a,b) => b[1].length-a[1].length)).map(([p, list]) => {
      const id = pid + ">#" + p, shut = mp.shut.has(id);
      return {id, type:"grp", name:p, side, n:list.length, shut, kids: shut ? [] : capped(list, id, lim, [c])};
    });
  };
  const sg = side === "s" && rows.length > 10 ? segsOf(c, rows) : null;
  if(sg) root.kids = sg.map(([name, list, tip]) => {  // 사업부 표가 있는 회사의 공급사: 사업부 → (많으면) 공정
    const id = side + ">@" + name, shut = mp.shut.has(id), many = list.length > 10 && new Set(list.map(r => r.proc[0] || "기타")).size > 1;
    return {id, type:"seg", name, tip, side, n:list.length, shut, kids: shut ? [] : many ? procs(list, id) : capped(list, id, lim, [c])};
  });
  else if(rows.length > 10) root.kids = procs(rows, side);  // 많으면 공정별로 묶는다
  else root.kids = capped(rows, side, 99, [c]);
  return root;
}
function mapInit(){
  // 처음에는 한 화면에 들어오게: 묶음이 많으면 큰 묶음부터 펼치고 나머지는 접어 둔다
  Object.assign(mp, {center:st.center, open:new Set(), all:new Set(), shut:new Set(), sel:null, tf:null});
  for(const side of ["s", "c"]){
    const gs = [], walk = ns => { for(const n of ns){ if(n.type === "grp" || (n.type === "seg" && !n.kids.some(k => k.type === "grp"))) gs.push(n); else if(n.type === "seg") walk(n.kids); } };
    walk(mapTree(side).kids);
    let rows = gs.length;
    for(const g of gs){ const need = g.kids.length - 1; if(g === gs[0] || rows + need <= 28) rows += need; else mp.shut.add(g.id); }
  }
}
function mapLayout(root, sg){
  let y = 0; const flat = [];
  const place = (n, x, par) => {
    n.x = x; n.par = par; flat.push(n);
    if(!n.kids.length){ n.y = y; y += MROW; return; }
    for(const k of n.kids) place(k, x + sg*(MW[n.type]/2 + MGAP + MW[k.type]/2), n);
    n.y = (n.kids[0].y + n.kids[n.kids.length-1].y)/2;
    if(n.type !== "root") y += 10;
  };
  place(root, 0, null);
  const dy = root.y; for(const n of flat) n.y -= dy;
  return flat;
}
function mapDraw(){
  const L = mapLayout(mapTree("s"), -1), R = mapLayout(mapTree("c"), 1);
  mp.nodes = L.concat(R.slice(1)); mp.byId = {};
  for(const n of L.concat(R)) mp.byId[n.id] = n;
  let eh = "", nh = "";
  for(const n of mp.nodes){
    const w = MW[n.type], x0 = n.x - w/2, sg = n.side === "s" ? -1 : 1, id = esc(n.id);
    if(n.par){
      const p = n.par, x1 = p.x + sg*MW[p.type]/2, x2 = n.x - sg*w/2, mx = (x1+x2)/2;
      eh += `<path class="me ${n.type==="co" ? "e-"+ev(n.r.kind)[0]+(n.r.stage?" pd":n.r.type==="파트너"?" pt":"") : ""}" d="M${x1} ${p.y}C${mx} ${p.y} ${mx} ${n.y} ${x2} ${n.y}"/>`;
    }
    if(n.type === "root"){
      nh += `<g class="mn root"><rect class="bx" x="${x0}" y="${n.y-18}" width="${w}" height="36"/><text x="${n.x}" y="${n.y}" text-anchor="middle">${esc(cut(n.name, w-16, 14))}</text></g>`;
    } else if(n.type === "seg"){
      const nm = cut(n.name, w-50, 12.5), pw = w - 50 - tw(nm, 12.5) - 8;
      nh += `<g class="mn seg" data-m="${id}"><title>${esc(n.name)} ${n.n}곳 · ${esc(n.tip)} (누르면 접기·펴기)</title><rect class="bx" x="${x0}" y="${n.y-11}" width="${w}" height="22"/>
        <text x="${x0+9}" y="${n.y}">${esc(nm)}</text>${pw > 30 ? `<text class="it" x="${x0+9+tw(nm,12.5)+7}" y="${n.y}">${esc(cut(n.tip, pw, 10.5))}</text>` : ""}<text x="${x0+w-9}" y="${n.y}" text-anchor="end">${n.shut?"+ ":""}${n.n}</text></g>`;
    } else if(n.type === "grp"){
      nh += `<g class="mn grp" data-m="${id}"><title>${esc(n.name)} ${n.n}곳 (누르면 접기·펴기)</title><rect class="bx" x="${x0}" y="${n.y-10}" width="${w}" height="20"/>
        <text x="${x0+8}" y="${n.y}">${esc(cut(n.name, w-46, 11.5))}</text><text x="${x0+w-8}" y="${n.y}" text-anchor="end">${n.shut?"+ ":""}${n.n}</text></g>`;
    } else if(n.type === "more"){
      nh += `<g class="mn more" data-m="${id}"><rect x="${x0}" y="${n.y-10}" width="${w}" height="20" fill="transparent"/>
        <text x="${sg<0 ? x0+w-6 : x0+6}" y="${n.y}" text-anchor="${sg<0?"end":"start"}">+ ${n.n}곳 더 보기</text></g>`;
    } else {
      const r = n.r, open = mp.open.has(n.id), bw = n.cnt ? 34 : 0;
      const fd = window.Flowmap ? Flowmap.dot(n.name) : null, dw = fd ? 11 : 0;  // 수급 점(공개판에만): 색 = 강도×수급 위치
      const tx = x0 + 9 + (sg < 0 ? bw : 0) + dw, budget = w - 20 - bw - dw;
      const nm = cut(n.name, budget, 12), rest = budget - tw(nm, 12) - 8;
      const mark = r.stage ? r.stage : r.type;  // 직접 납품이 아니면 품목 앞에 적는다: 협의·샘플(진행 단계), 파트너, 간접
      const it = rest > 36 ? cut((shr(r) ? "비중 "+r.xt+" · " : "") + (mark ? mark+" · " : "") + itemText(r), rest, 11) : "";
      const tip = `${r.s} → ${r.c}: ${itemText(r)} · ${r.proc.join("·")} · ${r.type || "직접"}${r.stage ? " · 진행 중("+r.stage+")" : r.type==="파트너" ? "" : " 납품"}${r.end.length ? " · 최종 사용처 "+r.end.join(", ") : ""}${r.expo ? " · "+r.expo : ""} · 근거 ${allEv(r).map(x => x.kind+" "+x.date).join(", ")}${mc(n.name) ? " · 시총 "+cap(mc(n.name)) : ""}${fd ? " · "+fd.tip : ""}`;
      nh += `<g class="mn co e-${ev(r.kind)[0]}${r.stage?" pend":r.type==="파트너"?" ptn":""}${mp.sel===n.id?" sel":""}" data-m="${id}"><title>${esc(tip)}</title>
        <rect class="bx" x="${x0}" y="${n.y-10}" width="${w}" height="20"/><rect class="br" x="${sg<0 ? x0+w-3 : x0}" y="${n.y-10}" width="3" height="20"/>
        ${fd?`<circle class="fd" cx="${tx-dw+3}" cy="${n.y}" r="3.5" fill="${fd.col}"${fd.sig?` stroke="var(--text)" stroke-width="1"`:""}/>`:""}<text class="nm" x="${tx}" y="${n.y}">${esc(nm)}</text>${it?`<text class="it" x="${tx+tw(nm,12)+8}" y="${n.y}">${esc(it)}</text>`:""}
        ${n.cnt?`<g class="mb"><rect x="${sg<0 ? x0+4 : x0+w-34}" y="${n.y-7}" width="30" height="14"/><text x="${sg<0 ? x0+19 : x0+w-19}" y="${n.y}">${open?"−":"+"+n.cnt}</text></g>`:""}</g>`;
    }
  }
  $("#mg").innerHTML = eh + nh;
  mapInfo();
}
function mapInfo(){
  const el = $("#minfo"); if(!el) return;
  const n = mp.byId[mp.sel];
  if(!n || !n.r){ el.innerHTML = `<span class="dt">기업을 누르면 그 기업의 공급사(왼쪽)·고객사(오른쪽)가 한 단계 더 펼쳐집니다. 끌어서 이동, 휠로 확대·축소.${window.Flowmap && Flowmap.loaded() ? " 이름 앞 점은 수급 위치: 초록 강하고 수급 더 붙음 · 하늘 약한데 수급 더 붙음 · 주황 강한데 수급 덜 붙음 · 회색 약하고 수급 덜 붙음(흰 테두리는 신고가·급등·신저가·급락)." : ""}</span>`; return; }
  const r = n.r;
  el.innerHTML = `<span><b>${esc(r.s)}</b> → <b>${esc(r.c)}</b></span>${rel(r)}<span>${itemCell(r)}</span><span class="dt">${esc(r.proc.join("·"))}</span>${ex(r)}<span>${evfull(r)}</span>
    <a href="#/map/${encodeURIComponent(n.name)}">▶ ${esc(n.name)} 중심으로 보기</a><a href="#/splc/${encodeURIComponent(n.name)}">표로 보기</a>`;
}
function mapApply(){ const t = mp.tf; $("#mg").setAttribute("transform", `translate(${t.x} ${t.y}) scale(${t.k})`); }
function mapFit(whole){
  const b = $("#mbox").getBoundingClientRect();
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for(const n of mp.nodes){ const w = MW[n.type]/2; x0 = Math.min(x0, n.x-w); x1 = Math.max(x1, n.x+w); y0 = Math.min(y0, n.y-MROW); y1 = Math.max(y1, n.y+MROW); }
  const bw = x1-x0+40, bh = y1-y0+40, kfit = Math.min(b.width/bw, b.height/bh, 1.1);
  // 처음에는 글씨가 읽히는 크기를 지키고(가운데 기업을 세로 중앙에), '전체 보기'는 다 들어오게 줄인다
  const k = whole ? Math.max(kfit, .06) : Math.max(kfit, Math.min(b.width/bw, .8), .35);
  mp.tf = {k, x: b.width/2 - k*(x0+x1)/2, y: bh*k <= b.height ? b.height/2 - k*(y0+y1)/2 : b.height/2};
  if(bw*k > b.width) mp.tf.x = b.width/2;
}
function mapZoom(f, cx, cy){
  const t = mp.tf, k = Math.min(2.5, Math.max(.06, t.k*f));
  t.x = cx - (cx - t.x)*k/t.k; t.y = cy - (cy - t.y)*k/t.k; t.k = k; mapApply();
}
function mapClick(id){
  const n = mp.byId[id]; if(!n) return;
  const aid = n.type === "more" ? n.par.id : id, a = mp.byId[aid], ax = a.x, ay = a.y;
  if(n.type === "grp" || n.type === "seg") mp.shut.has(id) ? mp.shut.delete(id) : mp.shut.add(id);
  else if(n.type === "more") mp.all.add(n.pid);
  else if(n.type === "co"){ mp.sel = id; if(n.cnt) mp.open.has(id) ? mp.open.delete(id) : mp.open.add(id); }
  else return;
  mapDraw();
  const m = mp.byId[aid]; // 누른 자리가 화면에서 움직이지 않게 맞춘다
  if(m){ mp.tf.x += mp.tf.k*(ax - m.x); mp.tf.y += mp.tf.k*(ay - m.y); }
  mapApply();
}
function mapTool(a){
  const b = $("#mbox").getBoundingClientRect();
  if(a === "in" || a === "out") return mapZoom(a === "in" ? 1.3 : 1/1.3, b.width/2, b.height/2);
  if(a === "all"){ mp.shut.clear(); for(const n of mp.nodes) if(n.type === "grp" || n.type === "seg") mp.all.add(n.id); }
  if(a === "deep"){ for(const n of mp.nodes) if(n.type === "co" && n.par.type !== "co" && n.cnt) mp.open.add(n.id); }
  if(a === "reset") mapInit();
  if(a !== "fit") mapDraw();
  mapFit(a === "fit"); mapApply();
}
function viewMap(){
  const c = st.center;
  if(mp.center !== c) mapInit();
  return `<section class="pane"><h3>${esc(c)} 지도 <span>MAP · 공급사 ${tally(links(c,"s",true))} · 고객사 ${tally(links(c,"c",true))}</span></h3>
    <div class="minfo"><div class="mtools"><button data-a="out" title="축소">－</button><button data-a="in" title="확대">＋</button><button data-a="fit">전체 보기</button>
      <button data-a="all">1차 전부</button><button data-a="deep">2차까지 펼치기</button><button data-a="reset">처음으로</button><button data-sx="1" title="${VIEWTIP}">보는 방향: ${st.peer ? "상대 회사 기준" : "이 회사 기준"} ⇄</button></div></div>
    <div class="mapbox" id="mbox"><span class="mside" style="left:8px">◀ 공급사</span><span class="mside" style="right:8px">고객사 ▶</span><svg id="msvg"><g id="mg"></g></svg><div id="minfo"></div></div></section>
    <p class="note">왼쪽 가지 = 가운데 기업에 납품하는 공급사, 오른쪽 가지 = 가운데 기업의 고객사. 선 색 = 근거 종류(아래 범례). 실선 = 납품, 긴 점선 = 진행 중(협의·샘플·MOU 단계, 품목 앞에 단계 표시), 촘촘한 점선 = 파트너(생태계·인증·제휴). 상자 끝의 +숫자는 그 기업에서 한 단계 더 펼칠 수 있는 회사 수입니다. 한 줄로 세우는 순서는 큰 회사부터이고, 고객사는 이 회사 매출에서 차지하는 비중이 공시된 곳이 먼저입니다(시가총액이 없는 비상장·공공기관은 관계표에 있는 공급사 수로 어림). '보는 방향'을 상대 회사 기준으로 바꾸면 공급사를 이 회사에 매출을 많이 기대는 순서로 세웁니다. 회사가 많으면 공정별로 묶고 큰 묶음부터 펼쳐 둡니다. 한 공정에 10곳이 넘으면 품목 종류(장비·소재·부품 등, 품목 글의 낱말 기준)로 한 번 더 나눕니다. 사업부가 여럿인 대기업의 공급사는 분기보고서의 사업부 구분으로 먼저 묶습니다(어느 사업부 구매인지는 품목·공정으로 나눈 것). 묶음을 누르면 펴지고 접히며, '1차 전부'는 모든 묶음을 끝까지 펼칩니다.</p>`;
}
function mapMount(){
  const box = $("#mbox"); mapDraw(); if(!mp.tf) mapFit(false); mapApply();
  const pts = new Map(); let moved = 0, pinch = 0;
  const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0]-b[0], a[1]-b[1]); };
  $("#minfo").addEventListener("pointerdown", e => e.stopPropagation());
  box.addEventListener("pointerdown", e => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = pts.size === 2 ? gap() : 0; });
  box.addEventListener("pointermove", e => {
    const o = pts.get(e.pointerId); if(!o) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if(pts.size === 1){ moved += Math.abs(e.clientX-o[0]) + Math.abs(e.clientY-o[1]);
      if(moved > 4){ mp.tf.x += e.clientX-o[0]; mp.tf.y += e.clientY-o[1]; box.classList.add("drag"); mapApply(); } }
    else if(pts.size === 2 && pinch){ const d = gap(), r = box.getBoundingClientRect(), [a, b] = [...pts.values()];
      mapZoom(d/pinch, (a[0]+b[0])/2 - r.left, (a[1]+b[1])/2 - r.top); pinch = d; moved = 9; }
  });
  const up = e => { pts.delete(e.pointerId); pinch = 0; box.classList.remove("drag"); };
  for(const t of ["pointerup", "pointercancel", "pointerleave"]) box.addEventListener(t, up);
  box.addEventListener("wheel", e => { e.preventDefault(); const r = box.getBoundingClientRect(); mapZoom(Math.exp(-e.deltaY*.0015), e.clientX-r.left, e.clientY-r.top); }, {passive:false});
  box.addEventListener("click", e => { if(moved > 4) return; const g = e.target.closest("[data-m]"); if(g) mapClick(g.dataset.m); });
  document.querySelectorAll(".mtools [data-a]").forEach(b => b.onclick = () => mapTool(b.dataset.a));
}

function legend(){
  const seen = [...new Set(D.rows.flatMap(r => allEv(r).map(x => x.kind)))].sort((a,b) => ev(a)[1]-ev(b)[1]);
  return `<span class="dt">근거</span>` + seen.map(k => badge(k)).join(" ")
    + ` <span class="dt" style="margin-left:10px">관계</span><span class="rt">직접</span><span class="rt ind">간접</span><span class="rt ptn">파트너</span><span class="rt ok">납품</span><span class="stg">진행 단계</span>`;
}

function render(){
  const G = groupOf(st.tab);  // 큰 메뉴(묶음)와 그 안의 하위 탭
  $("#nav").innerHTML = GROUPS.map(g => `<button class="navb${g === G ? " on" : ""}" data-g="${g[0]}">${g[1]}</button>`).join("");
  $("#tabs").innerHTML = G[2].map(([k, l]) => `<button class="tab${k === st.tab ? " on" : ""}" data-t="${k}">${l}</button>`).join("");
  $("#tabs").style.display = G[2].length > 1 ? "" : "none";
  const T = G[2].find(x => x[0] === st.tab);

  document.querySelectorAll("#pbar .chip").forEach(b => b.classList.toggle("on", st.procs.has(b.dataset.p)));
  document.querySelectorAll("#ibar .chip").forEach(b => b.classList.toggle("on", st.inds.has(b.dataset.i)));
  const canF = (G[0] === "vc" && st.tab !== "prod") || st.tab === "node", nF = st.inds.size + st.procs.size;
  $("#ibar").style.display = $("#pbar").style.display = canF && st.fopen ? "" : "none";  // 산업·공정 필터는 밸류체인과 수주 흐름에서만
  if((G[0] === "vc" || G[0] === "stock") && st.center && st.hist[0] !== st.center){ st.hist = [st.center, ...st.hist.filter(n => n !== st.center)].slice(0, 12); try{ localStorage.setItem("vc-hist", JSON.stringify(st.hist)); }catch(e){} }
  $("#trail").innerHTML = G[0] === "vc" || G[0] === "stock" ? trail() : "";
  $("#hero").style.display = st.tab === "co" || st.tab === "home" ? "none" : "";   // 종목 페이지는 회사 이름이, 홈은 자기 안내가 제목이라 안내 칸을 뺀다
  if(st.tab === "home"){  // 홈: static/js/home.js가 그린다(공개판에만)
    $("#main").innerHTML = `<div id="home"></div>`;
    if(window.Home) Home.mount($("#home"), D, {groups:GROUPS, stats:STATS, suggest}); else $("#home").textContent = "홈은 공개판(사이트)에서만 볼 수 있습니다.";
    return;
  }
  $("#hero").innerHTML = `<div><span class="tag">${G[1]}</span><h1>${T[1]}</h1>${canF ? `<button class="fbtn${nF ? " on" : ""}">산업·공정 필터${nF ? ` · ${[...st.inds, ...st.procs].map(esc).join(", ")}` : ""} ${st.fopen ? "▴" : "▾"}</button>` : ""}<p>${T[2]}</p></div>`;
  if(st.tab === "flow" || st.tab === "lead" || st.tab === "odd"){  // 수급 지도: static/js/flowmap.js가 그린다(공개판에만 있다)
    $("#main").innerHTML = `<div id="flowmap"></div>`;
    if(window.Flowmap) Flowmap.mount($("#flowmap"), D, {flow:"map", lead:"lead", odd:"odd"}[st.tab]); else $("#flowmap").textContent = "수급 지도는 공개판(사이트)에서만 볼 수 있습니다.";
    return;
  }
  if(st.tab === "replay"){  // 장중 리플레이: static/js/replay.js가 그린다(공개판에만)
    $("#main").innerHTML = `<div id="replay"></div>`;
    if(window.Replay) Replay.mount($("#replay"), D); else $("#replay").textContent = "리플레이는 공개판(사이트)에서만 볼 수 있습니다.";
    return;
  }
  if(st.tab === "co"){  // 종목 페이지: static/js/company.js가 그린다(공개판에만)
    $("#main").innerHTML = `<div id="company"></div>`;
    if(window.Global && (D.nodes[st.center] || {}).fsym) Global.mount($("#company"), D, st.center);  // 해외 상장사: static/js/global.js
    else if(window.Company) Company.mount($("#company"), D, st.center); else $("#company").textContent = "종목 페이지는 공개판(사이트)에서만 볼 수 있습니다.";
    return;
  }
  if(st.tab === "prod"){  // 제품 체인: static/js/prod.js가 그린다(공개판에만)
    $("#main").innerHTML = `<div id="prod"></div>`;
    if(window.Prod) Prod.mount($("#prod"), D, st.arg); else $("#prod").textContent = "제품 체인은 공개판(사이트)에서만 볼 수 있습니다.";
    return;
  }
  if(st.tab === "trade"){  // 수출 모니터: static/js/trade.js가 그린다(공개판에만)
    $("#main").innerHTML = `<div id="trade"></div>`;
    if(window.Trade) Trade.mount($("#trade"), D, st.arg); else $("#trade").textContent = "수출 모니터는 공개판(사이트)에서만 볼 수 있습니다.";
    return;
  }
  if(st.tab === "inv"){  // 외국인·기관: static/js/flows.js가 그린다(공개판에만)
    $("#main").innerHTML = `<div id="flows"></div>`;
    if(window.Flows) Flows.mount($("#flows"), D); else $("#flows").textContent = "외국인·기관 수급은 공개판(사이트)에서만 볼 수 있습니다.";
    return;
  }
  if(st.tab === "issue" || st.tab === "chain"){  // 이슈 포착·사건 지도: static/js/issues.js가 그린다(공개판에만)
    $("#main").innerHTML = `<div id="issues"></div>`;
    if(window.Issues) Issues.mount($("#issues"), D, st.tab, st.arg); else $("#issues").textContent = "이슈 포착은 공개판(사이트)에서만 볼 수 있습니다.";
    return;
  }
  if(st.tab === "cal"){  // 일정: static/js/events.js가 그린다(공개판에만)
    $("#main").innerHTML = `<div id="events"></div>`;
    if(window.Events) Events.mount($("#events"), D, st.arg); else $("#events").textContent = "일정은 공개판(사이트)에서만 볼 수 있습니다.";
    return;
  }
  if(st.tab === "macro"){  // 거시·심리: static/js/macro.js가 그린다(공개판에만)
    $("#main").innerHTML = `<div id="macro"></div>`;
    if(window.Macro) Macro.mount($("#macro"), D); else $("#macro").textContent = "거시·심리는 공개판(사이트)에서만 볼 수 있습니다.";
    return;
  }
  if(st.tab === "node"){  // 노드맵: static/js/nodemap.js가 그린다(공개판에만). 위의 산업·공정 필터를 같이 쓴다
    $("#main").innerHTML = `<div id="nodemap"></div>`;
    if(window.Nodemap) Nodemap.mount($("#nodemap"), D, procOk); else $("#nodemap").textContent = "노드맵은 공개판(사이트)에서만 볼 수 있습니다.";
    return;
  }
  $("#main").innerHTML = {splc:viewSPLC, map:viewMap, ripple:viewRipple, matrix:viewMatrix, list:viewList}[st.tab]();
  if(st.tab === "map") mapMount();
  if(st.tab === "map" && window.Flowmap && !Flowmap.loaded()) Flowmap.ready().then(ok => { if(ok && st.tab === "map" && $("#mg")) mapDraw(); });  // 수급 데이터가 오면 점을 입혀 다시 그린다
  if(window.Flowmap && (st.tab === "splc" || st.tab === "ripple")) Flowmap.decorate($("#main"), D, st.tab === "splc" ? st.center : null);  // 수급 점·수급 줄(공개판에만)
  const rs = $("#rsel"); if(rs) rs.onchange = () => go("ripple", rs.value);
  document.querySelectorAll("[data-lf]").forEach(x => x.onchange = () => { st.lf[x.dataset.lf] = x.value; render(); });
  const mf = $("#mxf"); if(mf) mf.onsubmit = e => { e.preventDefault(); const n = resolve($("#mxq").value); if(n && !st.mx.includes(n)) st.mx.push(n); render(); };
  const ma = $("#mxall"); if(ma) ma.onchange = () => { st.mxall = ma.checked; render(); };
  const lq = $("#lq"); if(lq){ lq.oninput = () => { st.listq = lq.value; const p = lq.selectionStart; render(); const n=$("#lq"); n.focus(); n.setSelectionRange(p,p); }; }
}
const solo = n => !!(D.nodes[n] || {}).solo;   // 관계 줄이 없는 상장사(종목 페이지만 있다)
const keep = tab => tab !== "co" && solo(st.center) ? null : st.center;
function go(tab, center){ location.hash = "#/" + tab + (center ? "/" + encodeURIComponent(center) : ""); }
function fromHash(){
  const m = location.hash.match(/^#\/(home|splc|map|ripple|matrix|list|flow|lead|odd|node|replay|trade|co|issue|chain|cal|macro|inv|prod)(?:\/(.+))?$/);
  st.arg = null;
  if(m){ st.tab = m[1]; if(m[2]){ const n = decodeURIComponent(m[2]); st.arg = n; if(D.nodes[n]) st.center = n; } }
  if(st.center && solo(st.center) && st.tab !== "co"){  // 관계표에 없는 상장사: 공급망 화면 대신 종목 페이지로 보낸다
    if(st.arg === st.center && ["splc","map","ripple"].includes(st.tab)){ location.replace("#/co/" + encodeURIComponent(st.center)); return; }
    st.center = null;
  }
  if(!st.center) st.center = Object.keys(D.nodes).sort((a,b)=>degree(b)-degree(a))[0];
  render(); window.scrollTo(0,0);
}

document.addEventListener("click", e => {
  const c = e.target.closest("[data-c]"); if(c){ go(st.tab==="ripple"||st.tab==="map"||st.tab==="co"?st.tab:"splc", c.dataset.c); return; }
  const t = e.target.closest(".tab"); if(t){ go(t.dataset.t, keep(t.dataset.t)); return; }
  const g = e.target.closest(".navb"); if(g){ const to = GROUPS.find(x => x[0] === g.dataset.g)[2][0][0]; go(to, keep(to)); return; }
  const x = e.target.closest("[data-sx]"); if(x){ st.peer = !st.peer; render(); return; }
  const tg = (set, k) => { set.has(k) ? set.delete(k) : set.add(k); render(); };
  if(e.target.closest("[data-back]")){ history.length > 1 ? history.back() : go("splc"); return; }
  if(e.target.closest("[data-clearf]")){ st.inds.clear(); st.procs.clear(); document.querySelectorAll("#ibar .chip.on,#pbar .chip.on").forEach(x => x.classList.remove("on")); render(); return; }
  const mo = e.target.closest("[data-more]"); if(mo){ tg(st.more, mo.dataset.more); return; }
  const rw = e.target.closest("[data-row]"); if(rw && !e.target.closest("a")){ tg(st.rows, rw.dataset.row); return; }
  if(e.target.closest(".fbtn")){ st.fopen = !st.fopen; render(); return; }
  const p = e.target.closest(".chip"); if(!p) return;
  if("mx" in p.dataset) st.mx = st.mx.filter(n => n !== p.dataset.mx);
  else if("mxp" in p.dataset) st.mx = p.dataset.mxp ? p.dataset.mxp.split("|").filter(n => D.nodes[n]) : [];
  else if("i" in p.dataset){ const k = p.dataset.i; st.inds.has(k) ? st.inds.delete(k) : st.inds.add(k); }
  else if("p" in p.dataset){ const k = p.dataset.p; st.procs.has(k) ? st.procs.delete(k) : st.procs.add(k); }
  else return;
  render();
});
suggest($("#q"));
window.addEventListener("hashchange", fromHash);

$("#ibar").insertAdjacentHTML("beforeend", D.inds.map(p => `<button class="chip" data-i="${esc(p)}">${esc(p)}</button>`).join(""));
$("#pbar").insertAdjacentHTML("beforeend", D.procs.map(p => `<button class="chip" data-p="${esc(p)}">${esc(p)}</button>`).join(""));
const dates = Object.values(D.nodes).map(v=>v.mdate).filter(Boolean).sort();
const conf = D.rows.filter(r => !r.stage), hard = conf.filter(r => ev(r.kind)[1] <= 1).length;
const STATS = {rel:conf.length, pend:D.rows.length-conf.length, news:D.rows.filter(r => allEv(r).some(x => x.kind === "뉴스")).length, cos:Object.values(D.nodes).filter(v => !v.solo).length,
  pages:Object.values(D.nodes).filter(v => v.ticker).length, hard:Math.round(hard/conf.length*100), built:D.built};
$("#strip").innerHTML = `<span>시세 기준<i><b>${D.capDate || STATS.built}</b></i></span><span>관계 갱신<b>${STATS.built}</b></span><span>상장사<b>${STATS.pages.toLocaleString("ko-KR")}곳</b></span><span>납품 관계<b>${STATS.rel.toLocaleString("ko-KR")}건</b></span><span>공시·정기보고서 근거<b>${STATS.hard}%</b></span>`;
$("#foot").innerHTML = `<div class="stamp">관계 ${STATS.rel.toLocaleString("ko-KR")}건 · 진행 중 ${STATS.pend} · 기사 근거 ${STATS.news} · 공급망에 있는 기업 ${STATS.cos.toLocaleString("ko-KR")}곳 · 종목 페이지 ${STATS.pages.toLocaleString("ko-KR")}곳 · 공시 근거 ${STATS.hard}% · 갱신 ${STATS.built}</div>` + (D.public
  ? `투자 권유가 아닙니다. 관계는 DART 공시·정기보고서, 언론 보도, 증권사 리포트, 그로쓰리서치 보고서·기업탐방에서 나온 것이고, 근거 날짜 이후 바뀌었을 수 있습니다(⏳ = 근거 1년 경과, '업계 통용' = 공시에는 없지만 시장에 알려진 납품 관계, 빨간 배지 = 원문 확인 전, 점선 표시 = 협의·샘플·MOU 단계로 아직 거래가 아님, '파트너' = 생태계·인증·제휴로 납품 거래가 아님). 공정 칸은 공급사의 본업이 아니라 그 거래에서 실제로 공급한 품목·서비스 기준입니다. 시가총액: KRX${dates.length?" "+dates[dates.length-1]+" 종가 기준":""}.`
  : `PC판: 근거를 볼트 경로로 표시합니다.`) + `<div class="legend">${legend()}</div>`;
// 밝게·어둡게: 고른 값을 이 브라우저에 기억한다
try{ const t = localStorage.getItem("vc-theme"); if(t) document.documentElement.dataset.theme = t; }catch(e){}
$("#theme").onclick = () => { const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = t; try{ localStorage.setItem("vc-theme", t); }catch(e){} };
fromHash();
}).catch(e => { document.querySelector("#main").textContent = "데이터를 불러오지 못했습니다: " + e.message; });
