// ============================================================
// 생애주기 확장: 동의 → 나이·지역·목적 → 나이별 문항 → 위기 전화 → 결과
// 노년은 기존 문항과 결과 화면을 그대로 쓰고, 청년·중장년은 새 문항을 쓴다.
// LIFE_MODE: 'light' 간편(무료) / 'deep' 심화(유료)
// ============================================================
const LR = PersonRules;
const LIGHT_MODE = LIFE_MODE === 'light';
Object.assign(STATE, { stage: null, prof: {}, goal: null, cs: { base: false, sens: false, stat: false, third: false }, sel: [], sos: [], back: null });
const isOld = () => STATE.stage === 'o';
const stageOf = age => age < 35 ? 'y' : age < 65 ? 'm' : 'o';
const lifeEsc = LR.esc;
const lifeEl = (html, cls) => { const d = document.createElement('div'); d.className = cls || 'screen-full'; d.innerHTML = html; return d; };
const callWord = () => isOld() ? '어르신' : '회원님';

function lifeToast(t) { const o = document.querySelector('.toast'); if (o) o.remove(); const d = lifeEl(lifeEsc(t), 'toast'); d.setAttribute('role', 'status'); document.body.append(d); setTimeout(() => d.remove(), 3800); }
function lifeAsk(t, yes, cb) {
  const d = lifeEl(`<div class="ask" role="dialog" aria-modal="true"><p>${lifeEsc(t)}</p><div><button class="btn-secondary">취소</button><button class="btn-primary">${yes}</button></div></div>`, 'ask-bg');
  const [no, ok] = d.querySelectorAll('button'); no.onclick = () => d.remove(); ok.onclick = () => { d.remove(); cb(); }; document.body.append(d); ok.focus();
}

// 화면의 답을 공통 규칙에 넘긴다
function lifeSync() {
  const st = LR.st, a = {};
  for (const k in STATE.answers) {
    if (k === 'intro' || k === 'consent') continue;
    const v = STATE.answers[k], n = /^\d+$/.test(k);
    if (n) { const q = QUESTIONS.find(x => x.id === +k); const i = q && q.options ? q.options.indexOf(v.ans) : -1; a['Q' + k] = i >= 0 ? i : v.ans; }
    else a[k] = v.idx;
  }
  a['시작'] = STATE.goal == null ? 2 : STATE.goal;
  st.a = a; st.p = STATE.prof; st.mode = LIFE_MODE; st.cs = STATE.cs;
}
const AREA_HI = {
  y: { d: '먼저 요즘 하루가 어떤지 들어볼게요.', p: '이번에는 마음과 사람 이야기예요. 편한 만큼만 답해 주세요.', e: '돈과 일 이야기도 잠깐 나눠요.', l: '마지막으로 계약이나 권리에 관한 질문이에요.' },
  m: { d: '먼저 요즘 생활이 어떠신지 들어볼게요.', p: '이번에는 마음과 사람 이야기입니다. 편하신 만큼만 답해 주세요.', e: '일과 살림 이야기도 나눠볼게요.', l: '마지막으로 계약이나 가족 간의 법률 문제를 여쭤볼게요.' }
};
function lifeConv(q, domain, hi) {
  const list = LR.optList(q), t = q.t + (LR.HINT[q.id] ? '\n' + LR.HINT[q.id] : '') + (q.m ? `\n(${q.m === 2 ? '2개까지' : '여러 개'} 고를 수 있어요)` : '');
  return { id: q.id, domain, q: hi ? [hi, t] : t, options: list.map(x => x[0]), vals: list.map(x => x[1]), multi: q.m || 0 };
}
function lifeQuestions(ids) {
  lifeSync();
  if (isOld()) {
    const ok = new Set(LR.oldList().map(q => +q.id.slice(1)));
    const l = QUESTIONS.filter(q => q.id === 'intro' || (typeof q.id === 'number' && ok.has(q.id) && (!ids || ids.has(q.id))));
    if (!LIGHT_MODE) {
      const add = LR.steps().filter(s => s.k === '자').flatMap(s => s.q).filter(q => q.id !== '자2' || LR.bands()).map((q, i) => lifeConv(q, 'K. 맞춤 서비스', i ? '' : '찾은 서비스에 필요한 조건만 몇 가지 확인할게요. 모르시면 ‘잘 모르겠어요’를 누르셔도 돼요.'));
      const at = l.findIndex(q => q.id === 68); l.splice(at < 0 ? l.length : at, 0, ...add);
    }
    return l;
  }
  const s = STATE.stage, out = [{ id: 'intro', domain: '소개', q: [
    `반갑습니다! 저는 일상과 마음, 살림을 함께 살펴보는 '퍼슨'이에요 🌿`,
    `${LR.G[s]}에게 맞춘 질문으로 <b>${LIGHT_MODE ? '간편' : '심화'} 점검</b>을 시작할게요. ${LIGHT_MODE ? '꼭 필요한 것만 짧게 물어요.' : '어려움이나 관심이 있다고 답한 것만 조금 더 물어요.'}`,
    '정답은 없어요. 잘못 눌러도 언제든 앞 질문으로 돌아갈 수 있어요.'], options: ['시작할게요!'] }];
  let seen = '', fin = false;
  LR.steps().forEach(st => st.q.forEach(q => {
    if (q.id === '자2' && !LR.bands()) return;
    const end = st.ar === 'z', dom = end ? '마무리' : LR.AR[st.ar]; let hi = '';
    if (!end && st.ar !== seen) { hi = AREA_HI[s][st.ar]; seen = st.ar; }
    if (end && !fin) { hi = '거의 다 왔어요. 찾은 서비스에 필요한 것만 확인할게요. 모르면 건너뛰어도 돼요.'; fin = true; }
    out.push(lifeConv(q, dom, hi));
  }));
  return out;
}
const lifeIsNum = q => q.id !== 'intro' && q.id !== 'consent';
function lifeProgress(AQ, i) {
  const n = AQ.slice(0, i + 1).filter(lifeIsNum).length, tot = AQ.filter(lifeIsNum).length;
  if (!n) return { text: softLabel(AQ[i].domain), pct: 0 };
  // 노년은 나이를 먼저 여쭈었으므로 1번을 마친 상태에서 시작한다
  return isOld() ? { text: `${softLabel(AQ[i].domain)} · ${n + 1}/${tot + 1}`, pct: (n + 1) / (tot + 1) * 100 } : { text: `${AQ[i].domain} · ${n}번째`, pct: n / tot * 100 };
}
const lifeCount = () => Object.keys(STATE.answers).filter(k => k !== 'intro' && k !== 'consent').length;

// 여러 개 고르기
function lifeMulti(q) {
  const box = document.createElement('div'), grid = document.createElement('div'), ok = document.createElement('button');
  grid.className = 'opt-grid'; ok.className = 'btn-primary multi-ok'; STATE.sel = [];
  const solo = i => q.vals[i] < 0 || /^(지금은 없어요|없음|잘 모르겠음)$/.test(q.options[i]);
  const paint = () => { [...grid.children].forEach((b, i) => { const on = STATE.sel.includes(i); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); ok.disabled = !STATE.sel.length; ok.textContent = STATE.sel.length ? '다 골랐어요' : '하나 이상 골라 주세요'; };
  q.options.forEach((t, i) => { const b = document.createElement('button'); b.className = 'opt-btn'; b.innerHTML = `<span>${lifeEsc(t)}</span><span class="ck">✓</span>`;
    b.onclick = () => { let s = STATE.sel; if (s.includes(i)) s = s.filter(x => x !== i); else if (solo(i)) s = [i]; else { s = s.filter(x => !solo(x)); if (s.length >= q.multi) s = s.slice(1); s = [...s, i]; } STATE.sel = s; paint(); };
    grid.append(b); });
  ok.onclick = () => answerQuestion(STATE.sel.map(i => q.options[i]).join(', '), STATE.sel.map(i => q.vals[i]));
  box.append(grid, ok); paint(); return box;
}
// 답 저장 뒤 다음 화면. 위기 답변이면 전화 화면을 먼저 보인다
function lifeStore(q, text, idx) {
  if (idx === undefined && q.vals) idx = q.vals[q.options.indexOf(text)];
  STATE.answers[q.id] = { domain: q.domain, ans: text, idx };
  const i = typeof q.id === 'number' ? (q.options || []).indexOf(text) : idx;
  lifeSync(); return LR.crisisOf(typeof q.id === 'number' ? 'Q' + q.id : q.id, i);
}
function openSos() { STATE.back = STATE.screen; STATE.sos = []; STATE.screen = 'sos'; render(); }
function closeSos() { STATE.screen = STATE.back || 'chat'; STATE.sos = []; render(); }

// ===== 동의 =====
const CONSENTS = [
  ['base', '기본 정보', '필요', '나이, 사는 지역, 가구와 살림에 대한 답변이에요. 나이에 맞는 질문과 서비스를 고르는 데 써요. 동의하지 않으면 맞는 질문을 고를 수 없어 점검을 시작할 수 없어요.'],
  ['sens', '민감정보(건강·마음)', '선택', '건강, 마음, 위기 상황에 대한 답변이에요. 동의하지 않으면 이 질문들은 묻지 않고 나머지로 점검해요. 대신 안내할 수 있는 서비스가 줄어요.'],
  ['stat', '통계·연구 활용', '선택', '서비스를 고치는 통계에 쓰는 데 대한 동의예요. 동의하지 않아도 점검은 똑같이 할 수 있어요.'],
  ['third', '다른 기관에 제공', '선택', '상담이나 신청을 돕는 기관에 답변을 전하는 데 대한 동의예요. 동의하지 않아도 점검은 똑같이 할 수 있어요.']
];
function renderConsent() {
  const d = lifeEl(`<div class="lf"><h2>시작하기 전에<br>하나씩 확인해 주세요</h2><p class="lead">답변은 지금 이 기기에만 저장되고 밖으로 보내지 않아요. 결과 화면에서 언제든 지울 수 있어요.</p>
    ${CONSENTS.map(([k, t, r, p]) => `<label class="cs"><input type="checkbox" data-c="${k}" ${STATE.cs[k] ? 'checked' : ''}><span><b>${t}<span>${r}</span></b><p>${p}</p></span></label>`).join('')}
    <button class="btn-secondary" id="csAll">모두 선택</button><p class="lf-err" id="csErr" role="alert"></p></div>
    <button class="btn-primary" id="csGo">다음</button><button class="back-btn" onclick="goHome()">퍼슨 시작 화면으로</button>`);
  d.querySelectorAll('[data-c]').forEach(i => i.onchange = () => { STATE.cs[i.dataset.c] = i.checked; });
  d.querySelector('#csAll').onclick = () => { CONSENTS.forEach(c => STATE.cs[c[0]] = true); render(); };
  d.querySelector('#csGo').onclick = () => { if (!STATE.cs.base) { d.querySelector('#csErr').textContent = '기본 정보에 동의하셔야 나이에 맞는 질문을 고를 수 있어요.'; return; } STATE.screen = 'profile'; render(); };
  return d;
}
// ===== 나이 · 지역 · 목적 =====
function renderProfile() {
  const p = STATE.prof, opt = (l, v) => '<option value="">선택</option>' + l.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('');
  const gus = s => LR.REG[s] ? LR.REG[s].split(' ') : [];
  const d = lifeEl(`<div class="lf"><h2>나이와 사는 곳을 알려 주세요</h2><p class="lead">나이에 맞는 질문을 고르고, 사는 동네의 지원까지 찾는 데 써요.</p>
    <label class="t" for="pfAge">나이 (만)</label><input class="lf-in" id="pfAge" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="예: 52" value="${p.age || ''}"><p class="lf-msg" id="pfMsg" role="status"></p>
    <div class="lf-two"><div><label class="t" for="pfSido">시·도</label><select class="lf-in" id="pfSido">${opt([...Object.keys(LR.REG), '그 밖의 지역'], p.sido)}</select></div><div><label class="t" for="pfGu">시·군·구</label><select class="lf-in" id="pfGu" ${gus(p.sido).length ? '' : 'disabled'}>${opt(gus(p.sido), p.gu)}</select></div></div>
    <div id="pfGoal"><p class="t">오늘 무엇을 찾고 계신가요?</p><div class="lf-goal">${LR.D.J['시작'].o.map((t, i) => `<button class="opt-btn" data-g="${i}" aria-pressed="${STATE.goal === i}">${t}</button>`).join('')}</div></div>
    <p class="lf-err" id="pfErr" role="alert"></p></div>
    <button class="btn-primary" id="pfGo">점검 시작하기</button><button class="back-btn" id="pfBack">동의 화면으로 돌아가기</button>`);
  const $ = i => d.querySelector('#' + i), age = () => +$('pfAge').value;
  const msg = () => { const a = age(), okA = a >= 19 && a <= 120; $('pfMsg').textContent = !a ? '' : a < 19 ? '19세부터 이용할 수 있어요. 청소년 상담은 1388(24시간)이에요.' : a > 120 ? '나이를 다시 확인해 주세요.' : `${LR.G[stageOf(a)]} 질문으로 여쭤볼게요.`; $('pfGoal').style.display = okA && a < 65 ? '' : 'none'; };
  $('pfAge').oninput = e => { e.target.value = e.target.value.replace(/\D/g, ''); msg(); };
  $('pfSido').onchange = e => { const l = gus(e.target.value); $('pfGu').disabled = !l.length; $('pfGu').innerHTML = opt(l, ''); };
  d.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { STATE.goal = +b.dataset.g; d.querySelectorAll('[data-g]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('pfBack').onclick = () => { STATE.screen = 'consent'; render(); };
  $('pfGo').onclick = () => {
    const a = age(), s = $('pfSido').value, g = $('pfGu').value;
    const e = !(a >= 19 && a <= 120) ? '나이를 19세 이상으로 적어 주세요.' : !s ? '시·도를 골라 주세요.' : LR.REG[s] && !g ? '시·군·구를 골라 주세요.' : a < 65 && STATE.goal == null ? '무엇을 찾고 계신지 골라 주세요.' : '';
    if (e) { $('pfErr').textContent = e; return; }
    lifeBegin({ age: a, sido: s, gu: LR.REG[s] ? g : '' });
  };
  msg(); return d;
}
function lifeSeed() { STATE.answers = isOld() ? { 2: { domain: 'A. 기본정보', ans: String(STATE.prof.age) } } : {}; STATE.qIdx = 0; STATE.notice = null; STATE.sel = []; STATE.sos = []; }
function lifeBegin(prof) {
  STATE.prof = prof; STATE.stage = stageOf(prof.age); STATE.pack = 'full'; lifeSeed();
  STATE.screen = isOld() && !LIGHT_MODE ? 'select' : 'chat'; render();
}
// ===== 긴급 전화 =====
function renderSos() {
  const l = LR.phonesFor(STATE.sos), hit = STATE.sos.length;
  return lifeEl(`<div class="lf"><h2>${hit ? '말해 주셔서 고맙습니다.<br>지금 바로 도움을 받을 수 있어요' : '지금 도움이 필요하면<br>전화하세요'}</h2>
    <p class="lead">번호를 누르면 전화로 이어져요. 혼자 전화하기 어려우면 가까운 사람에게 이 화면을 보여 주세요.</p>
    ${l.map(([n, t]) => `<a class="call-card" href="${LR.telHref(n)}"><strong>${n}</strong>${t}</a>`).join('')}
    <p class="ord-note">퍼슨에서 먼저 전화를 드리지는 않아요. 꼭 위 번호로 직접 연락해 주세요.</p></div>
    <button class="btn-primary" onclick="closeSos()">${hit ? '점검 이어서 하기' : '이전 화면으로'}</button>`);
}
const lifeSosCard = () => { lifeSync(); const x = LR.crisisNow(); return x.length ? `<div class="crisis-card"><div class="crisis-title">혼자 견디지 않으셔도 돼요</div><div class="crisis-body">아래 번호로 지금 바로 이야기할 수 있어요.</div>${LR.phonesFor(x).map(([n, t]) => `<div class="crisis-line"><a class="tel" style="color:inherit" href="${LR.telHref(n)}">${n}</a> ${t}</div>`).join('')}</div>` : ''; };

// ===== 결과 조각: 순서 =====
function lifeOrderCard() {
  lifeSync(); const o = LR.order(), hot = o.filter(x => x.lv), calm = o.filter(x => !x.lv), all = LIGHT_MODE ? 2 : 4;
  return `<div class="res-card"><h4>먼저 도와드릴 순서</h4>
    ${hot.map((x, i) => `<div class="ord"><span class="ord-n">${i + 1}</span><div><b>${x.name}</b><p>${x.items.slice(0, all).map(t => `${t.n}: ${lifeEsc(t.a)}`).join('<br>')}</p></div></div>`).join('') || '<p style="font-size:16px;line-height:1.65">지금은 크게 어려운 곳이 없다고 답해 주셨어요.</p>'}
    ${calm.length ? `<div class="ord"><span class="ord-n z">✓</span><div><b>${calm.map(x => x.name).join(', ')}</b><p>지금은 어려움이 없다고 답해 주셨어요.</p></div></div>` : ''}
    <p class="ord-note">답변에서 어려움이 큰 곳부터 놓은 순서예요. 건강 상태를 판정한 것이 아니에요.</p></div>`;
}
// ===== 결과 조각: 서비스 =====
const fixWhy = w => /드려요$/.test(w) ? w + '.' : w.replace(/서$/, '서 골랐어요.');
function lifeSvcCard(o, first) {
  const s = o.s, tel = LR.phones(s.c)[0], cl = LR.CLOSED[o.k], u = LR.URLS[o.k] || s.u;
  return `<div class="svc-card ${first ? 'tier1' : ''}"><div class="svc-head"><span class="svc-domain-chip" style="margin:0">${lifeEsc(s.cat)}</span>${cl ? '<span class="el no">접수 마감</span>' : LIGHT_MODE ? '' : `<span class="el ${o.lv}">${LR.ELN[o.lv]}</span>`}</div>
    <div class="svc-title">${lifeEsc(s.n)}</div><div class="svc-desc">${lifeEsc(s.h)}</div><div class="svc-reason">${lifeEsc(fixWhy(o.why))}${LIGHT_MODE ? '' : `<br>${lifeEsc(cl || o.no)}.`}</div>
    ${tel ? `<a class="tel" href="${LR.telHref(tel)}">☎ ${tel}</a>` : ''}
    ${LIGHT_MODE ? '' : `<details><summary>누가, 어떻게 신청하나요</summary><dl><dt>누가 받을 수 있나요</dt><dd>${lifeEsc(s.w)}</dd><dt>신청·문의</dt><dd>${LR.linkTel(s.c)}</dd><dt>지금 상태</dt><dd>${lifeEsc(s.st || '문의처에서 확인')}</dd><dt>전화해서 이렇게 물어보세요</dt><dd>${lifeEsc(LR.script(o.k))}</dd>${u ? `<dt>더 보기</dt><dd><a href="${lifeEsc(u)}" target="_blank" rel="noopener">누리집 열기</a></dd>` : ''}</dl></details>`}</div>`;
}
const lifeLocCard = l => `<div class="svc-card"><div class="svc-head"><span class="svc-domain-chip" style="margin:0">${lifeEsc(l.cat)}</span><span class="el">${l.s} ${l.gu ? l.gu.join('·') : '전체'}${l.cl ? ', 접수 마감' : ''}</span></div><div class="svc-title">${lifeEsc(l.n)}</div><details><summary>내용과 신청 방법</summary><dl><dt>어떤 도움을 받나요</dt><dd>${lifeEsc(l.h)}</dd><dt>누가 받을 수 있나요</dt><dd>${lifeEsc(l.w)}</dd><dt>신청·문의</dt><dd>${lifeEsc(l.how)}. ${LR.linkTel(l.c)}</dd>${l.old ? '<dt>확인해 주세요</dt><dd>행정구역이 바뀌기 전에 등록된 정보예요. 지금도 받을 수 있는지 물어보세요.</dd>' : ''}<dt>자세히</dt><dd><a href="${lifeEsc(l.u)}" target="_blank" rel="noopener">복지로에서 보기</a></dd></dl></details></div>`;
const more = (n, t, html) => n > 0 ? `<details class="more"><summary>${t} ${n}개 더 보기</summary>${html}</details>` : '';
function lifeServices() {
  lifeSync(); const r = LR.recs(), yes = r.filter(o => o.lv !== 'no'), h = yes.filter(o => o.kind === 'h'), w = yes.filter(o => o.kind === 'w'), no = r.filter(o => o.lv === 'no'), loc = LR.locMatch(), gu = STATE.prof.gu;
  if (LIGHT_MODE) {
    const top = [...h.filter(o => o.w > .5).slice(0, 2), ...w].slice(0, 3); h.forEach(o => { if (top.length < 3 && !top.includes(o)) top.push(o); });
    const rest = yes.length - top.length;
    return `<div class="svc-tier-label">먼저 알아볼 서비스</div>${top.map((o, i) => lifeSvcCard(o, !i)).join('') || '<div class="res-card">지금 답변으로는 급히 안내할 서비스가 없어요.</div>'}
      ${rest + loc.length > 0 ? `<p class="ord-note" style="margin-bottom:14px">심화 점검에서는 ${[rest > 0 ? `다른 서비스 ${rest}개` : '', loc.length ? `${lifeEsc(gu)} 지원 ${loc.length}개` : ''].filter(Boolean).join('와 ')}, 신청 가능성까지 볼 수 있어요.</p>` : ''}<p class="ord-note" style="margin-bottom:14px">${LR.SRC}</p>`;
  }
  const grp = (t, l) => l.length ? `<div class="svc-tier-label">${t}</div>${l.slice(0, 4).map((o, i) => lifeSvcCard(o, !i)).join('')}${more(l.length - 4, '서비스', l.slice(4).map(o => lifeSvcCard(o)).join(''))}` : '';
  return grp('신청해 볼 수 있는 제도와 서비스', h) + grp('바라는 것에 맞는 서비스', w)
    + (yes.length ? '' : '<div class="res-card">지금 답변으로는 급히 안내할 서비스가 없어요. 상황이 바뀌면 다시 점검해 보세요.</div>')
    + (loc.length ? `<div class="svc-tier-label">${lifeEsc(gu)}에서 알아볼 지원</div>${loc.slice(0, 4).map(lifeLocCard).join('')}${more(loc.length - 4, '동네 지원', loc.slice(4).map(lifeLocCard).join(''))}` : LR.REG[STATE.prof.sido] ? '' : '<p class="ord-note" style="margin-bottom:12px">동네 지원은 지금 서울·인천·경기만 안내해요.</p>')
    + more(no.length, '답변으로는 조건이 다른 서비스', no.map(o => lifeSvcCard(o)).join(''))
    + `<p class="ord-note" style="margin-bottom:14px">신청 가능성만 알려 드려요. ${LR.SRC} 서비스 정보는 ${LR.CHECKED}에 확인했어요.</p>`;
}
// ===== 청년 · 중장년 문구 =====
// [공감 한마디, 자세히 보기 글, 이번 주에 한 가지]
const LIFE_TXT = {
  '청1': ['하루 흐름이 흐트러지면 뭐든 다시 시작하기가 버겁죠. 솔직하게 말해 줘서 고마워요.', '끼니나 잠, 외출이 흐트러졌다고 답해 주셨어요. 의지가 약해서가 아니라, 버티느라 힘을 많이 쓴 것일 수 있어요. 전부 바로잡기보다 하나만 먼저 정해 보면 좋겠어요.', '내일 한 끼를 먹을 시간을 하나만 정해 보세요.'],
  '청2': ['가족을 돌보면서 자기 생활까지 챙기는 건 정말 큰일이에요.', '가족을 돌보고 있다고 답해 주셨어요. 공부나 일까지 함께 챙기다 보면 내 몫은 자꾸 뒤로 밀리기 쉬워요. 돌봄을 나눌 수 있는 제도가 있으니 혼자 다 맡지 않아도 돼요.', '지금 맡은 돌봄 일을 종이에 적고, 나눌 수 있는 것에 표시해 보세요.'],
  '청3': ['마음이 힘든 이야기를 꺼내 줘서 고마워요. 혼자 넘기지 않아도 돼요.', '마음이 힘든 날이 있다고 답해 주셨어요. 견디는 것 말고도 방법이 있어요. 전화로 먼저 이야기해 보거나, 상담 비용을 지원받는 길을 함께 찾아 두었어요.', '믿을 만한 한 사람에게 “요즘 좀 힘들어”라고 문자를 보내 보세요.'],
  '청4': ['사람을 만나는 일이 부담스러울 때가 있죠. 편한 속도로 가면 돼요.', '사람을 만나지 않고 지내는 날이 있다고 답해 주셨어요. 혼자가 편하다면 그대로도 괜찮아요. 누군가와 이어지고 싶을 때는 온라인이나 일대일처럼 부담이 적은 방법부터 시작할 수 있어요.', '하루에 한 번, 집 앞 편의점까지라도 나가 보세요.'],
  '청5': ['매달 생활비를 맞추는 일이 만만치 않죠. 받을 수 있는 지원부터 찾아볼게요.', '생활비를 감당하기 어렵다고 답해 주셨어요. 월세, 취업 준비, 갑작스러운 어려움마다 지원 제도가 따로 있어서, 가장 부담되는 것 하나부터 알아보는 편이 빨라요.', '이번 달에 꼭 나가는 돈을 세 가지만 적어 보세요.'],
  '청6': ['빚 이야기는 꺼내기 어려운데 말해 줘서 고마워요.', '대출이나 카드값이 버겁다고 답해 주셨어요. 연체되기 전에도 상담받을 수 있고, 빠를수록 고를 수 있는 방법이 많아요.', '갚는 날짜와 금액을 한곳에 모아 적어 보세요.'],
  '청7': ['보증금 문제는 혼자 감당하기에 너무 무거운 일이에요. 순서를 함께 볼게요.', '보증금을 돌려받지 못하고 있다고 답해 주셨어요. 계약서와 주고받은 문자가 가장 중요한 자료예요. 이사를 나가기 전에 먼저 상담을 받아 보세요.', '계약서와 집주인과 나눈 문자를 사진으로 모아 두세요.'],
  '청8': ['일한 만큼 받지 못했다니 많이 속상했겠어요. 돌려받을 방법이 있어요.', '일한 돈을 받지 못했다고 답해 주셨어요. 근무 기록과 입금 내역이 있으면 노동청 신고와 무료 소송 지원을 이용해 볼 수 있어요.', '일한 날짜와 받은 돈을 표로 적어 두세요.'],
  '중1': ['급할 때 부를 사람이 마땅치 않으면 작은 일도 크게 느껴지지요.', '아프거나 급할 때 와 줄 사람이 마땅치 않다고 답해 주셨습니다. 평소에 연결해 둘 수 있는 서비스가 있으니, 급해지기 전에 하나만 정해 두시면 마음이 한결 놓이실 거예요.', '급할 때 연락할 번호 두 개를 휴대폰 첫 화면에 저장해 두세요.'],
  '중2': ['몸이 불편하신데 집안일까지 하시느라 고생 많으셨습니다.', '몸이 아파 집안일이 어렵다고 답해 주셨습니다. 식사와 집안일, 병원 동행을 도와주는 서비스가 있어요. 얼마나 오래 필요한지에 따라 맞는 제도가 달라집니다.', '가장 버거운 집안일 하나를 정해, 이번 주는 쉬어 가셔도 됩니다.'],
  '중3': ['여기까지 버텨 오신 것만으로도 애 많이 쓰셨습니다.', '지치고 힘이 빠지는 날이 있다고 답해 주셨습니다. 책임질 일이 많은 시기라 쉬는 일이 늘 맨 뒤로 밀렸을 수 있어요. 전화 상담처럼 가볍게 시작하는 방법도 있습니다.', '이번 주에 아무 일도 넣지 않은 저녁을 하루 만들어 보세요.'],
  '중4': ['큰 변화를 겪고 나면 사람 만나는 일이 멀어지기 쉽지요.', '큰 변화를 겪은 뒤 사람들과 멀어졌다고 답해 주셨습니다. 예전처럼 돌아가려 애쓰기보다, 부담 없는 만남 하나를 새로 만드는 편이 더 쉬울 수 있습니다.', '한동안 연락이 뜸했던 한 분께 안부 문자를 보내 보세요.'],
  '중5': ['일을 정리하는 시기에는 마음도 살림도 함께 흔들리지요.', '일을 그만두셨거나 곧 그만두실 예정이라고 답해 주셨습니다. 지금 가진 돈으로 버틸 수 있는 기간을 먼저 가늠하고, 구직급여와 재취업 상담을 함께 알아보시는 것이 좋습니다.', '고용센터에 물어볼 것을 세 가지만 적어 보세요.'],
  '중6': ['여러 부담이 한꺼번에 겹치면 막막하실 수밖에 없습니다.', '나가는 돈이 들어오는 돈보다 많다고 답해 주셨습니다. 빚, 교육비, 부모님 부양은 도움받는 곳이 서로 달라요. 가장 큰 것 하나부터 상담을 받아 보세요.', '매달 나가는 돈 가운데 가장 큰 세 가지를 적어 보세요.'],
  '중7': ['돈 문제로 다투는 일은 하루를 통째로 무겁게 만들지요.', '돈 문제로 다투거나 독촉받는 일이 있다고 답해 주셨습니다. 법원에서 온 서류는 답할 기한이 정해져 있을 수 있으니, 서류부터 들고 상담받으시는 것이 안전합니다.', '받은 서류를 날짜 순서로 모아 두세요.'],
  '중8': ['가족 사이의 일을 법으로 정리하는 건 누구에게나 어려운 일입니다.', '가족 사이에 법으로 정리할 일이 있다고 답해 주셨습니다. 상속된 빚이나 재판은 기한이 정해져 있을 수 있어, 혼자 결정하시기 전에 무료 법률 상담을 먼저 받아 보시길 권합니다.', '정해진 기한이 있는지부터 확인해 보세요.']
};
LIFE_TXT.m청2 = ['가족을 돌보시면서 본인 생활까지 챙기시느라 고생 많으셨습니다.', '가족을 돌보고 있다고 답해 주셨습니다. 돌봄과 집안일을 나눌 수 있는 제도가 있으니 혼자 다 맡지 않으셔도 됩니다.', '맡고 계신 돌봄 일을 적고, 나눌 수 있는 것에 표시해 보세요.'];
const lifeTxt = id => (STATE.stage === 'm' && LIFE_TXT['m' + id]) || LIFE_TXT[id];
const CALM = {
  y: { d: '하루를 잘 꾸려 가고 있네요. 이 흐름을 이어 가면 좋겠어요.', p: '마음 이야기까지 들려줘서 고마워요.', e: '돈 이야기는 편하게 꺼내기 어려운데, 답해 줘서 고마워요.', l: '어려운 질문까지 답해 줘서 고마워요.' },
  m: { d: '생활을 잘 꾸려 오셨네요. 쉽지 않은 일을 해내고 계십니다.', p: '마음 이야기까지 들려주셔서 고맙습니다.', e: '살림 이야기까지 편하게 나눠주셔서 고맙습니다.', l: '어려운 질문까지 답해 주셔서 고맙습니다.' }
};
const lifeTrig = ar => LR.qs().filter(q => q.k === 'h' && q.ar === ar && LR.trig(q) && !(q.id === '청4' && LR.has('청4-가', 0)));
function lifeEmpathy(domain) {
  lifeSync(); if (domain === '소개') return null;
  const ar = Object.keys(LR.AR).find(a => LR.AR[a] === domain);
  if (!ar) return STATE.stage === 'y' ? '끝까지 답해 줘서 고마워요. 이제 결과를 정리해 볼게요.' : '끝까지 답해 주셔서 고맙습니다. 이제 결과를 정리해 드릴게요.';
  const t = lifeTrig(ar).sort((a, b) => (LR.qScore(b) || 0) - (LR.qScore(a) || 0))[0];
  return t ? lifeTxt(t.id)[0] : CALM[STATE.stage][ar];
}
function lifeNarrative() {
  lifeSync(); const s = STATE.stage, o = LR.order(), out = [];
  const hot = o.filter(x => x.lv);
  out.push(`🌿 [지금의 하루] 만 ${STATE.prof.age}세, ${lifeEsc(LR.place())}에서 지내고 계시네요. ${hot.length ? `들려주신 이야기 가운데 먼저 도와드리고 싶은 곳은 '${hot[0].name}'이에요. 한꺼번에 다 하려 하지 말고 하나씩 풀어 가요.` : '지금은 큰 어려움이 없다고 답해 주셨어요. 해 보고 싶은 것부터 편하게 골라 보세요.'}`);
  const IC = { d: '🏠', p: '💚', e: '💼', l: '📄' };
  o.forEach(x => { const l = lifeTrig(x.code); if (!l.length) return; const m = l.sort((a, b) => (LR.qScore(b) || 0) - (LR.qScore(a) || 0));
    out.push(`${IC[x.code]} [${x.name}] ${m.map(q => lifeTxt(q.id)[1]).join('<br><br>')}<div class="week-tip">💡 <b>이번 주에 한 가지만</b> — ${lifeTxt(m[0].id)[2]}</div>`); });
  const w = LR.qs().filter(q => q.k === 'w' && LR.trig(q)).map(q => LR.ansText(q)).filter(Boolean);
  if (w.length) out.push(`🎨 [해 보고 싶은 것] ${w.map(t => `"${lifeEsc(t)}"`).join(', ')}에 관심이 있다고 답해 주셨어요. 거기에 맞는 서비스도 함께 골라 두었어요.`);
  return out;
}
// ===== 청년 · 중장년 결과 =====
function lifeTabs() {
  lifeSync(); const o = LR.order(), hot = o.filter(x => x.lv === 2);
  const DIR = { d: '식사, 집안일, 돌봄을 나눌 수 있는 곳부터 이어 드려요.', p: '전화 상담처럼 가볍게 시작할 수 있는 방법부터 안내해요.', e: '받을 수 있는 지원을 먼저 확인하고, 빚은 연체되기 전에 상담하도록 도와요.', l: '기한이 있는 일부터 무료 법률 상담으로 이어 드려요.' };
  return {
    summary: `${lifeSosCard()}${lifeOrderCard()}
      <div class="res-card"><h4>이번 점검 요약</h4><p style="font-size:16px;line-height:1.75">질문 <b class="hl-num">${lifeCount()}개</b>에 답해 주셨고, <b class="hl-num">${o.filter(x => x.lv).length}개 영역</b>에서 도움이 될 만한 것을 찾았어요.</p></div>
      ${hot.length > 1 ? '<div class="res-card" style="background:var(--primary-light);border-color:var(--primary)"><h4>한 번에 상담받아도 좋아요</h4><p style="font-size:16px;line-height:1.7">여러 어려움이 함께 있을 때는 사는 곳 행정복지센터에서 “여러 가지가 한꺼번에 어려워 상담받고 싶다”고 말해 보세요. 전화는 <a class="tel" href="tel:129">129</a>예요.</p></div>' : ''}${disclaimerBlock()}`,
    domains: `${o.map((x, i) => `<div class="domain-detail"><div class="domain-detail-head" onclick="toggleLife('${x.code}')"><div class="dd-name">${x.name}</div><div style="display:flex;gap:8px;align-items:center"><span class="sig-badge ${x.lv === 2 ? 'urgent' : 'mild'}" ${x.lv ? '' : 'style="background:var(--primary-light);color:var(--primary-dark)"'}>${['어려움 없음', '함께 살펴볼 부분', '먼저 도와드릴 부분'][x.lv]}</span><span class="dd-chev ${i ? '' : 'open'}" id="lc-${x.code}">▼</span></div></div>
      <div class="domain-detail-body ${i ? '' : 'open'}" id="lb-${x.code}"><div class="dd-section-label">이렇게 답해 주셨어요</div>${x.items.map(t => `<div class="said">${lifeEsc(t.q)}<b>${lifeEsc(t.a)}</b></div>`).join('') || '<div class="dd-strength">지금은 어려움이 없다고 답해 주셨어요.</div>'}${x.lv ? `<div class="dd-section-label">이렇게 도와드려요</div><div class="dd-solution">${DIR[x.code]}</div>` : ''}</div></div>`).join('') || '<div class="res-card">바라는 것만 고르셔서 어려움은 여쭙지 않았어요. 맞춤 서비스에서 찾은 것을 보세요.</div>'}${disclaimerBlock()}`,
    diagnosis: `<div class="res-card"><h4>들려주신 이야기, 자세히 살펴보기</h4>${lifeNarrative().map(p => `<div class="diag-p">${emph(p)}</div>`).join('')}</div>${disclaimerBlock()}`,
    services: `${lifeServices()}${disclaimerBlock()}`
  };
}
function toggleLife(c) { const b = document.getElementById('lb-' + c), open = b.classList.toggle('open'); document.getElementById('lc-' + c).classList.toggle('open', open); }
const LIFE_STEPS = [{ key: 'summary', label: '종합 결과', emoji: '📊' }, { key: 'domains', label: '영역 보기', emoji: '🧩' }, { key: 'diagnosis', label: '자세히 보기', emoji: '💡' }, { key: 'services', label: '맞춤 서비스', emoji: '📦' }].filter(s => !LIGHT_MODE || s.key !== 'domains');
const lifeProCta = () => LIGHT_MODE ? `<div class="res-card" style="border:1.5px solid var(--primary);background:var(--primary-light)"><h4>심화 점검에서 더 볼 수 있어요<span class="plan-tag" style="background:#fff">유료</span></h4><p style="font-size:15.5px;line-height:1.7;margin-bottom:12px">${isOld() ? '66문항으로 몸·마음·살림·집까지 살펴보고,' : '어려운 일의 이유와 정도까지 더 여쭤보고,'} 조건에 맞는지 확인해 신청 가능성과 우리 동네 지원까지 알려 드려요.</p><button class="btn-primary" style="margin-top:0" onclick="goPro()">심화 점검 알아보기</button></div>` : '';
const lifeTail = () => `<button class="btn-secondary" onclick="lifeAsk('이 기기에 저장된 답변을 모두 지울까요? 되돌릴 수 없어요.','모두 지우기',lifeWipe)">저장된 답변 모두 지우기</button>`;
function lifeWipe() { try { ['purson_pro_cases', 'purson_cases'].forEach(k => localStorage.removeItem(k)); } catch (e) {} memoryDB = {}; STATE.prof = {}; STATE.stage = null; STATE.goal = null; STATE.answers = {}; STATE.cs = { base: false, sens: false, stat: false, third: false }; STATE.screen = 'consent'; render(); lifeToast('저장된 답변을 모두 지웠어요.'); }
function renderLifeResult() {
  const T = lifeTabs(), S = LIFE_STEPS, title = `${LR.G[STATE.stage]} ${LIGHT_MODE ? '간편' : '심화'} 점검 결과`;
  if (STATE.resultMode === 'seq' && !LIGHT_MODE) {
    const i = Math.min(STATE.seqIdx || 0, S.length - 1), n = S[i + 1];
    return lifeEl(`<h3 style="font-size:22px;font-weight:800;margin-bottom:10px;text-align:center">${title}</h3><div class="seq-dots">${S.map((_, k) => `<div class="seq-dot ${k === i ? 'on' : ''}"></div>`).join('')}</div><div class="seq-label">${i + 1} / ${S.length} · ${S[i].emoji} ${S[i].label}</div>
      <div style="flex:1;overflow-y:auto;padding-bottom:20px">${T[S[i].key]}</div>
      ${n ? `<button class="btn-primary" onclick="STATE.seqIdx=${i + 1};render()">다음: ${n.emoji} ${n.label} →</button>` : `<button class="btn-primary" onclick="STATE.resultMode='tabs';STATE.resultTab='summary';render()">전체 결과 한눈에 보기</button>`}${i ? `<button class="btn-secondary" onclick="STATE.seqIdx=${i - 1};render()">← 이전 단계 다시 보기</button>` : ''}`);
  }
  if (!S.some(s => s.key === STATE.resultTab)) STATE.resultTab = 'summary';
  return lifeEl(`<h3 style="font-size:22px;font-weight:800;margin-bottom:16px">${title}</h3><div class="result-tabs">${S.map(s => `<div class="tab-btn ${STATE.resultTab === s.key ? 'active' : ''}" onclick="STATE.resultTab='${s.key}';render()">${s.label}</div>`).join('')}</div>
    <div style="flex:1;overflow-y:auto">${T[STATE.resultTab]}${lifeProCta()}<div style="padding:4px 0 24px"><button class="btn-secondary" onclick="STATE.screen='admin';render()">⚙️ 관리자 모드</button>${lifeTail()}<button class="back-btn" onclick="resetToSelect()">처음부터 다시 하기</button><button class="back-btn" onclick="goHome()">퍼슨 시작 화면으로</button></div></div>`);
}
// ===== 관리자 사례(청년 · 중장년) =====
const LIFE_CASES = { y: ['🎒', '24세 구직자', '서울 관악구 · 청년', '월세와 취업 준비 비용이 버거운 사례'], m: ['💼', '52세 퇴직자', '경기 수원시 · 중장년', '일을 그만둔 뒤 살림과 마음이 함께 힘든 사례'] };
const lifeCaseCards = () => Object.entries(LIFE_CASES).map(([k, [e, n, t, d]]) => `<div class="persona-card" onclick="loadLifeCase('${k}')"><div class="persona-emoji">${e}</div><div class="persona-body"><div class="persona-name">${n}</div><div class="persona-tag">${t}</div><div class="persona-desc">${d}</div></div><div class="persona-arrow">➔</div></div>`).join('');
function loadLifeCase(k) {
  const c = LR.DEMO[k]; STATE.prof = { ...c.p }; STATE.stage = k; STATE.goal = c.a['시작']; STATE.pack = 'full'; STATE.cs = { base: true, sens: true, stat: false, third: false }; STATE.answers = {};
  // 실제 응답과 같은 순서로 채워, 간편에서는 대표 문항 답만 쓴다
  for (let n = 0; n < 90; n++) { const q = lifeQuestions().find(x => x.id !== 'intro' && !STATE.answers[x.id]); if (!q) break; const v = c.a[q.id] === undefined ? (q.multi ? [q.vals[q.vals.length - 1]] : 0) : c.a[q.id]; STATE.answers[q.id] = { domain: q.domain, idx: v, ans: (Array.isArray(v) ? v : [v]).map(i => q.options[q.vals.indexOf(i)]).join(', ') }; }
  lifeSaveCase(true, LIFE_CASES[k][1]); STATE.screen = 'result'; STATE.resultMode = 'tabs'; STATE.resultTab = 'summary'; render();
}
const lifeCaseInfo = () => { lifeSync(); const f = LR.order().find(x => x.lv); return { stage: STATE.stage, prof: STATE.prof, goal: STATE.goal, cs: STATE.cs, mode: LIFE_MODE, first: f ? f.name : '어려움 없음' }; };
function lifeOldCase(p) { STATE.prof = { age: new Date().getFullYear() - +p.ans[2], sido: '서울', gu: '노원구' }; STATE.stage = 'o'; STATE.goal = null; STATE.cs = { base: true, sens: true, stat: false, third: false }; }
function lifeRestore(c) { STATE.stage = c.stage || 'o'; STATE.prof = c.prof || { age: 75, sido: '', gu: '' }; STATE.goal = c.goal == null ? null : c.goal; STATE.cs = c.cs || { base: true, sens: true }; }
// 주소 끝의 #case-y / #case-m / #case-o 로 비교용 사례 결과를 바로 연다
function lifeBoot() { const m = /^#case-([ymo])$/.exec(typeof location === 'undefined' ? '' : location.hash); if (!m) return false; if (m[1] === 'o') loadPersona('p2'); else loadLifeCase(m[1]); return true; }
// 엑셀(CSV): 연령대마다 문항이 다르므로 나온 문항을 모두 열로 쓴다
function lifeCsv(cases, name) {
  if (!cases.length) return lifeToast('저장된 답변이 없어요.');
  const keys = [...new Set(cases.flatMap(c => Object.keys(c.answers)))].filter(k => k !== 'intro' && k !== 'consent'), q = s => `"${String(s == null ? '' : s).replace(/"/g, '""')}"`;
  const head = ['ID', '점검일시', '연령대', '나이', '지역', '먼저 볼 영역', ...keys.map(k => /^\d+$/.test(k) ? '노년 Q' + k : k)];
  const rows = cases.map(c => [c.caseId, new Date(c.createdAt).toLocaleString('ko-KR'), LR.G[c.stage || 'o'], c.prof && c.prof.age, c.prof && [c.prof.sido, c.prof.gu].filter(Boolean).join(' '), c.first, ...keys.map(k => c.answers[k] && c.answers[k].ans)]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + [head, ...rows].map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = name; document.body.append(a); a.click(); a.remove();
}
