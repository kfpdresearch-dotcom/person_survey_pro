// 회귀 확인: 노년 답변에서 뽑는 생활 신호가 처음 버전과 같은지 (샘플 응답 10세트)
// 100점 점수와 등급은 생애주기 확장 때 없앴으므로 비교하지 않는다
const fs = require('fs'), vm = require('vm');
const path = require('path');
const W = path.resolve(__dirname, '..') + '/';
// 본문 스크립트와 life/*.js 를 페이지에 적힌 순서대로 읽는다
function scriptsOf(html) { return [...html.matchAll(/<script(?: src="(life\/[^"]+)")?>([\s\S]*?)<\/script>/g)].map(m => m[1] ? fs.readFileSync(W + m[1], 'utf8') : m[2]); }
function makeCtx() {
  const el = () => ({ appendChild(){}, innerHTML:'', style:{}, classList:{add(){},remove(){},toggle(){}}, addEventListener(){}, setAttribute(){}, querySelector(){return null}, querySelectorAll(){return []} });
  const store = {};
  const ctx = { console, Date, Math, JSON, parseInt, isNaN, setTimeout, clearTimeout,
    document: { getElementById: () => el(), createElement: () => el(), body: el(), head: el(), querySelector: () => null, querySelectorAll: () => [], addEventListener(){}, readyState:'complete' },
    location: { hash:'#admin', pathname:'/', search:'' }, history: { replaceState(){} },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k,v) => store[k] = String(v), removeItem: k => delete store[k] },
    alert(){}, confirm(){ return true; }, navigator: { userAgent:'node' }, addEventListener(){} };
  ctx.window = ctx; ctx.globalThis = ctx;
  return vm.createContext(ctx);
}
function run(html, withFunnel) {
  const ctx = makeCtx();
  scriptsOf(html).forEach(s => vm.runInContext(s, ctx));
  // 확장판은 연령대가 정해져 있어야 한다: 노년, 모든 문항 동의
  vm.runInContext("if ('stage' in STATE) Object.assign(STATE, { stage: 'o', prof: { age: 75, sido: '서울', gu: '노원구' }, cs: { base: true, sens: true } });", ctx);
  vm.runInContext('globalThis.__API={STATE,SERVICES,PERSONAS,QUESTIONS,buildPersonaAnswers,calcDomainScores,extractSignals,recommendServices};', ctx);
  if (withFunnel) ['meta','core'].forEach(f => vm.runInContext(fs.readFileSync(W+'funnel/'+f+'.js','utf8'), ctx));
  if (withFunnel) ctx.PERSON_CORE.attachMeta(ctx.__API.SERVICES);
  return ctx;
}
function answerSets(api) {
  const sets = Object.keys(api.PERSONAS).map(k => api.buildPersonaAnswers(api.PERSONAS[k]));
  let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let n = 0; n < 7; n++) {
    const lv = {}; ['A. 기본정보','B. 신체 건강','C. 일상 기능','D. 인지 건강','E. 정서 상태','F. 사회 관계','G. 경제 재무','H. 주거 환경','I. 여가·의미','J. 안전·권리','K. 맞춤 서비스'].forEach(d => lv[d] = Math.floor(rnd()*4));
    const ans = { 2: String(1940 + Math.floor(rnd()*25)) };
    api.QUESTIONS.filter(q => typeof q.id === 'number' && q.options).forEach(q => { if (rnd() < 0.5) ans[q.id] = q.options[Math.floor(rnd()*q.options.length)]; });
    sets.push(api.buildPersonaAnswers({ lv, ans }));
  }
  return sets;
}
function summarize(ctx, answers) {
  const api = ctx.__API;
  api.STATE.answers = JSON.parse(JSON.stringify(answers));
  return JSON.stringify(api.extractSignals().map(x => x.id + x.sev));
}
const orig = fs.readFileSync(W + 'tests/baseline/index_pro.before-funnel.html', 'utf8');
const neu = fs.readFileSync(W + 'index_pro.html', 'utf8');
const A = run(orig, false), B = run(neu, true);
const sets = answerSets(A.__API);
let same = 0;
sets.forEach((ans, i) => { const a = summarize(A, ans), b = summarize(B, ans); if (a === b) same++; else console.log('DIFF', i, a, b); });
console.log(`회귀 비교(생활 신호): ${same}/${sets.length} 세트 동일`);
if (same !== sets.length) process.exitCode = 1;
module.exports = { run, summarize, answerSets };
