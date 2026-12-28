// 퍼슨 공통 규칙: 우리 버전과 시제품이 같은 문항, 같은 연결 규칙, 같은 자격 확인을 쓴다.
// 문항·서비스 자료는 data.js(D), 기존 노년 문항은 old_questions.js(OLD)
const PersonRules=(()=>{
const CHECKED='2026년 12월 28일';
const G={y:'청년',m:'중장년',o:'노년'},AR={d:'일상생활',p:'심리',e:'경제생활',l:'법률'};
const REG={'서울':'강남구 강동구 강북구 강서구 관악구 광진구 구로구 금천구 노원구 도봉구 동대문구 동작구 마포구 서대문구 서초구 성동구 성북구 송파구 양천구 영등포구 용산구 은평구 종로구 중구 중랑구','인천':'강화군 검단구 계양구 남동구 미추홀구 부평구 서해구 연수구 영종구 옹진군 제물포구','경기':'가평군 고양시 과천시 광명시 광주시 구리시 군포시 김포시 남양주시 동두천시 부천시 성남시 수원시 시흥시 안산시 안성시 안양시 양주시 양평군 여주시 연천군 오산시 용인시 의왕시 의정부시 이천시 파주시 평택시 포천시 하남시 화성시'};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const telRe=/(?<![\d-])(0\d{1,2}-\d{3,4}-\d{4}|02-120|1\d{3}-\d{4}|1\d{3}(?=$|[(,. ])|1[0-3]\d(?=$|[(,. ]))/g;
const telHref=n=>'tel:'+n.replace(/-/g,''),phones=s=>(s.match(telRe)||[]);
const linkTel=s=>esc(s).replace(telRe,n=>`<a class="tel" href="${telHref(n)}">${n}</a>`);
// 제도별 공식 주소(엑셀에 링크가 없는 곳)
const URLS={vol:'https://www.1365.go.kr',chal:'https://www.youth-up.kr',jeon:'https://jeonse.kgeop.go.kr',ycenter:'https://www.youthcenter.go.kr'};

/* ---------- 상태 ---------- */
const blank=()=>({v:'start',k:null,p:{},a:{},old:{},cs:{base:true,sens:true},mode:'deep',plan:{},x:[]});
const st=blank();
const setSt=o=>{for(const k in st)delete st[k];Object.assign(st,blank(),o)};
const grp=()=>st.p.age<35?'y':st.p.age<65?'m':'o';
const place=()=>st.p.gu?`${st.p.sido} ${st.p.gu}`:st.p.sido||'';

/* ---------- 문항 흐름 ---------- */
const REFUSE=/^(청3|청4|청6|중3|중4|중6|중7|노3|노4)(-|$)/,NOUNK=/^(노7|중3-가)$/;
const qs=()=>D.Q[grp()].filter(q=>!(grp()=='m'&&q.id.startsWith('청2')&&st.p.age>39));
const byQ=id=>OLDQ.get(id)&&grp()=='o'?OLDQ.get(id):D.Q[grp()].find(q=>q.id==id)||(D.J[id]&&{id,...D.J[id],ar:'z',k:'j'});
const ALWAYS='노7'; // 전화 화면으로 이어지는 문항이라 '바라는 것'만 골라도 묻는다
const help=()=>grp()=='o'||st.a['시작']!==1,wish=()=>grp()=='o'||st.a['시작']!==0;
function trig(q){if(!allowed(q.id))return false;const a=st.a[q.id];if(q.k=='w'&&!wish()||q.k=='h'&&!help()&&q.id!=ALWAYS)return false;
 if(q.k=='w'){if(q.id=='노희1')return a>=0;if(q.id=='노희2')return a===0||a===1;return Array.isArray(a)&&a.some(i=>i>=0&&i<q.o.length-1)}
 return q.k=='h'&&a>0}
const on=id=>{const q=qs().find(q=>q.id==id);return!!q&&trig(q)};
// 답 읽기: 후속 문항은 대표 문항이 켜져 있을 때만 쓴다
const A=id=>{const m=id.split('-')[0];if(D.J[id])return st.a[id];return(id==m?on(m):on(m))?st.a[id]:undefined};
const has=(id,i)=>{const a=A(id);return Array.isArray(a)?a.includes(i):a===i};
const SENS=/^(청3|청4|중2|중3|중4|위1|위2|위3|자8|자9|자10|자13)(-|$)/;
const allowed=id=>st.cs.sens||!SENS.test(id);
const LIGHT=()=>st.mode=='light';
function steps(){if(grp()=='o')return oldSteps();const out=[],l=qs().filter(q=>allowed(q.id));l.forEach(q=>{if(q.k=='s')return;if(q.k=='w'&&!wish()||q.k=='h'&&!help()&&q.id!=ALWAYS)return;out.push({k:q.id,q:[q],ar:q.ar});
  if(!LIGHT()&&trig(q)){const s=l.filter(x=>x.k=='s'&&x.id.startsWith(q.id+'-'));if(s.length)out.push({k:q.id+'*',q:s,ar:q.ar,of:q})}});
 if(LIGHT())return out;
 if(l.some(q=>q.k=='w'&&trig(q)))out.push({k:'공희',q:['공희1','공희2'].map(byQ),ar:'z'});
 const n=need();if(n.length)out.push({k:'자',q:n.map(byQ),ar:'z'});return out}

/* ---------- 점수: 대표 0.5 + 나 0.3 + 다 0.2, 모르는 답은 빼고 다시 나눔 ---------- */
const NOSCORE=['청3-다','청4-다','중3-다','중4-다','노3-다','노4-다'],XQ={'위1':'d','위2':'p','위3':'l','위4':'l'};
function qScore(q){const a=st.a[q.id];if(!(a>=0))return null;if(q.id=='청4'&&has('청4-가',0))return null;if(!a)return 0;
 const v=(id,w)=>{const s=byQ(id),b=st.a[id];return s&&!NOSCORE.includes(id)&&typeof b=='number'&&b>=0?[w,b/(s.o.length-1)]:null};
 const p=[[.5,a/(q.o.length-1)],...(q.id=='노7'?[v('노7-가',.3),v('노7-나',.2)]:[v(q.id+'-나',.3),v(q.id+'-다',.2)])].filter(Boolean);
 let r=p.reduce((s,[w,x])=>s+w*x,0)/p.reduce((s,[w])=>s+w,0);return q.id=='노4'?Math.min(r,.6):r}
function scores(){const o={};for(const ar in AR){const v=qs().filter(q=>q.k=='h'&&q.ar==ar).map(qScore).filter(x=>x!=null);o[ar]=v.length?Math.max(...v):null}
 for(const x in XQ)if(st.a[x]===1)o[XQ[x]]=1;if(on('노7')&&st.a['노7']===2)o.l=1;return o}
const lvl=n=>n==null?0:n>=.7?3:n>=.4?2:1,LV=['모름','안정','주의','위험'];
const LT=['답하지 않은 문항이 많아 결과를 내지 않았어요.','지금은 큰 어려움이 없어 보여요.','지금 살펴보면 좋아요.','도움이 필요해 보여요. 먼저 확인해 보세요.'];

/* ---------- 자격: 가능성만 말한다. [ok|ask|no, 까닭] ---------- */
const MED=()=>new Date()<new Date('2027-01-01T00:00:00+09:00')?[2564238,4199292,5359036,6494738]:[2736042,4480645,5718091,6929885];
const man=n=>Math.round(n/1e4).toLocaleString()+'만 원';
function bands(){const h=st.a['자1'];if(!(h>=0))return null;const m=MED()[h],b=[.5,.75,1,1.25].map(r=>man(m*r));return[`${b[0]} 이하`,`${b[0]}~${b[1]}`,`${b[1]}~${b[2]}`,`${b[2]}~${b[3]}`,`${b[3]} 넘음`]}
const J=id=>{const a=st.a[id];return a===-1?undefined:a},aid=i=>Array.isArray(J('자3'))&&J('자3').includes(i);
const inc=()=>aid(0)||aid(1)?0:st.a['자1']>=0&&st.a['자2']>=0?st.a['자2']:null;
const ok=r=>['ok',r],ask=r=>['ask',r],no=r=>['no',r];
const incEl=(max,pct,more)=>{const i=inc();return i==null?ask(`가구 소득이 중위소득 ${pct}% 이하인지 확인해요`):i<=max?ask(`소득은 기준 안으로 보여요. ${more}`):no(`가구 소득이 중위소득 ${pct}%를 넘는 것으로 답하셨어요`)};
const EL={
 ildol:()=>st.p.age>64?no('64세까지 신청할 수 있어요'):ask(on('청2')&&J('자7')>0?'돌보는 가족과 따로 살아도 되는지 확인해요':'돌봄이 필요하다는 자료를 확인해요'),
 tong:()=>st.p.age>64?ask('의료·요양·돌봄이 함께 필요한지 확인해요'):J('자8')===0?ask('심한 장애가 있으면 65세 전에도 신청할 수 있어요'):J('자8')>0?no('65세 전에는 심한 장애가 있을 때만 받을 수 있어요'):ask('65세 전에는 심한 장애가 있어야 해요'),
 ltc:()=>aid(3)?no('이미 장기요양 등급이 있다고 답하셨어요'):st.p.age>64?ask('공단에서 방문 조사해 등급을 정해요'):J('자9')===0?ask('노인성 질환이 있으면 65세 전에도 신청할 수 있어요'):J('자9')===1?no('65세 전에는 노인성 질환이 있어야 해요'):ask('65세 전에는 노인성 질환이 있어야 해요'),
 mat:()=>aid(3)?no('장기요양 등급이 있으면 받기 어려워요'):aid(0)||aid(1)||aid(2)?ok('받고 있는 지원이 조건에 맞아 보여요'):Array.isArray(J('자3'))?ask('기초연금을 받으면 신청할 수 있어요. 기초연금부터 알아보세요'):ask('기초수급·차상위·기초연금을 받는지 확인해요'),
 mirae:()=>st.p.age>34?no('34세까지 이용할 수 있어요'):ask(J('자7')===2?'따로 사는 가족을 돌볼 때도 되는지, 우리 지역에 센터가 있는지 확인해요':'우리 지역에 센터가 있는지 확인해요'),
 vou:()=>J('자10')===0?ok('갖고 계신 서류로 신청해 볼 수 있어요'):J('자10')===1?ask('의뢰서나 소견서가 먼저 필요해요. 정신건강복지센터에 물어보세요'):ask('의뢰서, 진단서 같은 서류가 필요해요'),
 mhc:()=>ok('누구나 전화할 수 있어요'),dem:()=>ok('60세 이상이면 누구나 이용할 수 있어요'),add:()=>ok('본인과 가족 모두 상담할 수 있어요'),bok:()=>ask('동네마다 프로그램이 달라요'),
 chal:()=>ask('다음 모집 때 조건을 확인해요'),fix:()=>ask('지역마다 대상과 모집 시기가 달라요'),
 kuk:()=>st.p.age>69?no('69세까지 신청할 수 있어요'):aid(5)?ask('구직급여를 받는 동안에는 참여가 어려울 수 있어요. 언제부터 되는지 물어보세요'):J('자4')===3?ask('일할 계획이 생기면 신청해 보세요'):inc()==null?ask('소득과 재산을 확인해요'):inc()<=2||st.p.age<35&&inc()<=3?ask('소득은 기준 안팎으로 보여요. 재산도 함께 확인해요'):ask('소득이 높아도 이용할 수 있는 유형이 있는지 물어보세요'),
 mid:()=>st.p.age<40?no('40세부터 이용할 수 있어요'):ok('40세 이상이면 이용할 수 있어요'),
 rent:()=>J('자5')===0?no('본인 집이 있으면 받기 어려워요'):J('자6')===1?no('부모와 따로 살아야 해요'):J('자5')===1&&J('자6')===0?ask('집과 따로 사는 조건은 맞아 보여요. 소득은 공고에서 확인해요'):ask('소득, 집 소유, 부모와 따로 사는지를 확인해요'),
 debt:()=>ask('빚의 종류와 소득을 상담에서 확인해요'),
 emg:()=>aid(0)?ask('이미 받는 급여와 겹치는지 확인해요'):incEl(1,75,'위기 사유와 재산을 확인해요'),
 pen:()=>aid(2)?no('이미 받고 있다고 답하셨어요'):ask('소득과 재산을 합쳐 확인해요'),
 sen:()=>J('자4')===3?ask('일할 마음이 생기면 물어보세요'):aid(2)?ok('기초연금을 받으면 공익활동에 신청해 볼 수 있어요'):ask('유형마다 조건이 달라요'),
 med:()=>J('자13')===1?no('마지막 진료나 퇴원 뒤 180일 안에 신청해야 해요'):inc()>2?ask('소득이 기준을 넘어도 개별 심사가 되는지 물어보세요'):ask(J('자13')===0?'신청 기한 안이에요. 소득과 병원비를 확인해요':'180일이 지나기 전에 물어보세요'),
 jeon:()=>J('자11')===1?no('2025년 5월 31일 이전에 처음 계약해야 해요'):ask(J('자11')===0?'계약 시기는 맞아 보여요. 피해 요건을 확인해요':'처음 계약한 날과 피해 요건을 확인해요'),
 wage:()=>J('자12')===0?ok('월급 조건이 맞아 보여요'):J('자12')===1?no('마지막 석 달 평균 월급이 400만 원보다 적어야 해요'):ask('마지막 석 달 평균 월급을 확인해요'),
 dae:()=>has('청8-가',3)?ask('프리랜서도 근로자로 볼 수 있는지 노동청에 먼저 물어보세요'):ask('먼저 노동청에서 체불 확인을 받아야 해요'),reh:()=>incEl(3,125,'빚의 종류를 확인해요'),
 leg:()=>{const i=inc();return i==4?ask('소송 지원은 소득 기준이 있어요. 전화 상담부터 받아 보세요'):ask('전화 상담부터 받아 보세요')},
 guard1389:()=>ok('누구나 신고하고 상담할 수 있어요'),gua:()=>ask('본인, 배우자, 4촌 이내 친족 등이 가정법원에 청구해요'),
 // 배움·문화·준비
 gukga:()=>ask('소득 구간과 성적을 확인해요'),nuri:()=>aid(0)||aid(1)?ok('받고 있는 지원이 조건에 맞아 보여요'):Array.isArray(J('자3'))?no('기초생활수급자와 차상위계층만 받을 수 있어요'):ask('기초생활수급자나 차상위계층인지 확인해요'),
 forest:()=>aid(0)||aid(4)?ask('수급자나 장애수당을 받는지 확인해요'):Array.isArray(J('자3'))?no('기초생활수급자, 장애수당 수급자 등이 받을 수 있어요'):ask('기초생활수급자나 장애수당 수급자인지 확인해요'),
 pyung:()=>ask(st.p.age>64?'65세 이상도 신청할 수 있어요. 올해 모집을 확인해요':'저소득층이거나 디지털 교육을 원하면 신청할 수 있어요'),
 cpass:()=>ask('2027년에는 19~34세로 넓어질 예정이에요. 공고를 확인해요'),scpass:()=>ask('2027년 모집을 확인해요'),
 jeochuk:()=>J('자4')>0?no('일하고 있을 때 가입할 수 있어요'):ask('2027년 소득 기준을 확인해요'),jeok:()=>ask('소득 기준과 가입 기간을 확인해요'),
 beot:()=>J('자5')===0?no('집이 없는 세대주가 받을 수 있어요'):ask('소득과 세대주 여부를 확인해요. 갚아야 하는 돈이에요'),didim:()=>J('자5')===0?no('집이 없는 세대주가 받을 수 있어요'):ask('소득과 세대주 여부를 확인해요. 갚아야 하는 돈이에요'),
 happy:()=>ask('모집 공고마다 조건이 달라요'),loan:()=>ask('나이와 소득을 확인해요. 갚아야 하는 돈이에요'),jutaek:()=>J('자5')===1?no('본인이나 배우자의 집이 있어야 해요'):ask('집값을 확인하고, 상담을 받은 뒤 결정하세요'),
 career:()=>ask('자격증이나 훈련을 마쳤는지 확인해요'),saeil:()=>ask('일을 다시 시작하려는 여성이 이용할 수 있어요'),
 edu:()=>has('공희2',0)?ask('무료 강좌가 있는지 물어보세요'):ok('강좌마다 수강료와 일정이 달라요'),wed:()=>ask('예비부부나 신혼부부인지 확인해요'),sem:()=>st.p.sido=='서울'?ok('누구나 무료로 상담받을 수 있어요'):ask('우리 동네에도 있는지 행정복지센터에 물어보세요'),
 digi:()=>ok('누구나 배울 수 있어요'),vol:()=>ok('누구나 신청할 수 있어요'),legal:()=>ok('전화로 물어볼 수 있어요'),maeul:()=>ok('행정복지센터에서 연결해 줘요'),cancer:()=>ask('올해 검진 대상인지 확인해요'),yeon:()=>ok('원할 때 가까운 등록기관에서 상담해요'),wrist:()=>ok('10세 이상 서울시민이면 이용할 수 있어요'),nohu:()=>ok('누구나 상담받을 수 있어요'),fin:()=>ok('무료 교육 일정을 확인해 보세요'),big:()=>ok('가까운 공공도서관에서 빌릴 수 있어요'),ycenter:()=>ok('가까운 청년센터를 찾아보세요'),family:()=>ok('동네 가족센터에 물어보세요'),health:()=>ok('동네 보건소에 물어보세요'),senior:()=>ok('동네 노인복지관에 물어보세요')};
const el=k=>EL[k]?EL[k]():ask('조건과 모집 시기를 확인해요');
const CLOSED={chal:'2026년 접수가 끝났어요',rent:'2026년 접수가 끝났어요. 2027년 상반기 모집 예정'};
// 자격 문항: 추천된 서비스에 필요한 것만
const NEED={ildol:['자7'],mirae:['자7'],tong:['자8'],ltc:['자9'],mat:['자3'],vou:['자10'],kuk:['자1','자2','자3','자4'],rent:['자5','자6'],emg:['자1','자2'],pen:['자3'],sen:['자3','자4'],med:['자1','자2','자13'],jeon:['자11'],wage:['자12'],reh:['자1','자2'],leg:['자1','자2'],nuri:['자3'],forest:['자3'],jeochuk:['자4'],beot:['자5'],didim:['자5'],jutaek:['자5']};
function need(){const s=new Set;recs().forEach(r=>(NEED[r.k]||[]).forEach(j=>s.add(j)));if(!on('청2'))s.delete('자7');if(st.p.age>64){s.delete('자8');s.delete('자9')}return Object.keys(D.J).filter(j=>s.has(j)&&allowed(j)&&!(grp()=='o'&&derived.has(j)))}

/* ---------- 답 → 서비스. r(서비스, 까닭, 앞서는 정도 1~4) ---------- */
function recs(){syncOld();const m=new Map,p=st.p,r=(k,why,w=2)=>{const o=m.get(k);if(!o||w>o.w)m.set(k,{k,why,w,kind:w0})},opt=(id,i)=>byQ(id).o[i];let w0='h';
 const meet=(id,kq)=>{if(has(id,0))return;const s=['','온라인으로 만나는 자리를 원하셔서','일대일 만남이 편하다고 하셔서','작은 모임을 원하셔서'][A(id)]||'함께할 자리를 찾아볼 수 있어서';return s};
 const law='법률 상담으로 다음 할 일을 정할 수 있어서';
 /* 청년 */
 if(on('청1')){r('ildol',has('청1-다',2)?'챙겨 주는 사람이 없다고 하셔서':'끼니와 집안일을 도와줘서',has('청1-다',2)?3:1);r('chal','일상 회복과 구직 준비를 함께 도와줘서',2)}
 if(on('청2')){r('ildol',has('청2-다',2)?'돌봄을 나눌 사람이 없다고 하셔서':'가족 돌봄과 집안일을 나눌 수 있어서',has('청2-나',2)||has('청2-다',2)?3:2);if(p.age<35)r('mirae','가족을 돌보는 청년을 전담해 상담해서',3)}
 if(on('청3')){const now=has('청3-다',3);if(!has('청3-다',0)){r('mhc',now?'바로 상담받고 싶다고 하셔서':'마음이 힘든 날 전화로 상담할 수 있어서',now?4:has('청3-다',1)?1:2);r('vou','전문 상담 비용을 지원해서',has('청3-다',1)?1:3)}}
 if(on('청4')&&!has('청4-가',0)){const s=meet('청4-다');if(s){r('mirae','사람과 끊겨 지내는 청년을 전담해 도와서',has('청4-나',2)?3:2);r('ycenter',s,2);if(!has('청4-다',1))r('bok',s,2);r('chal','프로그램으로 다시 사람을 만날 수 있어서',1)}}
 if(on('청5')){if(has('청5-나',2))r('emg','월세나 공과금이 두 달 넘게 밀렸다고 하셔서',4);else r('emg',has('청5-다',2)?'급할 때 기댈 곳이 없다고 하셔서':'갑자기 생계가 어려울 때 도와줘서',has('청5-다',2)?2:1);if(has('청5-가',0))r('rent','월세와 보증금이 부담된다고 하셔서',3);if(has('청5-가',3))r('kuk','취업 준비 비용이 부담된다고 하셔서',3);else r('kuk','취업 상담과 수당을 함께 받을 수 있어서',1);if(has('청5-가',4))r('med','병원비가 부담된다고 하셔서',2)}
 if(on('청6')&&!has('청6-다',0))r('debt',has('청6-나',2)?'이미 연체됐다고 하셔서':'연체되기 전에도 상담할 수 있어서',has('청6-나',2)?4:has('청6-나',1)?3:2);
 if(on('청7')){const f=[1,2,3].some(i=>has('청7-가',i)),u=has('청7-나',2);if(f)r('jeon','사기가 의심되는 상황을 고르셔서',4);r('leg',u?'집을 비우라는 통보를 받아 상담이 급해서':'보증금을 돌려받는 절차를 상담할 수 있어서',u?5:has('청7-다',0)?1:3)}
 if(on('청8')){r('wage','못 받은 돈을 받는 소송까지 무료로 도와서',has('청8-다',0)?2:3);r('dae','체불 확인을 받으면 나라가 일부를 먼저 줘서',has('청8-다',0)||has('청8-나',2)?3:2)}
 /* 중장년 */
 if(on('중1')){const t=has('중1-가',4),h=[0,1,2].some(i=>has('중1-가',i));if(!has('중1-다',0))r('ildol',h?'병원이나 집안일을 도와줄 사람이 없다고 하셔서':'급할 때 와 줄 사람이 없다고 하셔서',h||has('중1',2)?3:2);r('bok',t?'이야기할 상대가 필요하다고 하셔서':'동네에서 안부를 나눌 수 있어서',t?3:1)}
 if(on('중2')){r('ildol','집안일을 하기 어렵다고 하셔서',has('중2-다',0)?2:3);if(has('중2-나',2)||J('자9')===0)r('ltc','오래 도움이 필요할 수 있어서',2);r('tong','심한 장애가 있으면 돌봄을 묶어 받을 수 있어서',J('자8')===0?3:1)}
 if(on('중3')){const n=has('중3-다',3);if(has('중3-나',2))r('add','술을 찾는 일이 많이 늘었다고 하셔서',3);if(!has('중3-다',0)){r('mhc',n?'바로 상담받고 싶다고 하셔서':'지친 날 전화로 상담할 수 있어서',n?4:has('중3-다',1)?1:2);r('vou','전문 상담 비용을 지원해서',has('중3-다',1)?1:3)}}
 if(on('중4')){const s=meet('중4-다');if(s)r('bok',s,3);r('mhc','큰 변화 뒤의 마음을 상담할 수 있어서',2);r('vou','전문 상담 비용을 지원해서',2);if(has('중4-가',1))r('leg','이혼이나 별거를 상담할 수 있어서',2)}
 if(on('중5')){if(p.age>39)r('mid','경력 설계와 재취업을 상담해 줘서',has('중5-다',0)?2:3);r('kuk','취업 상담과 훈련을 함께 받을 수 있어서',3);if(has('중5-나',2))r('emg','당장 생활이 어렵다고 하셔서',4);if(has('중5-가',1))r('card','새로운 일을 배우고 싶다고 하셔서',2);if(has('중5-가',2)&&p.age>39)r('startup','창업을 원한다고 하셔서',2)}
 if(on('중6')){const b=has('중6-가',0)||A('중6-나')>0;if(b&&!has('중6-다',0))r('debt',has('중6-나',2)?'대출이나 카드값이 밀렸다고 하셔서':'빚이 부담된다고 하셔서',has('중6-나',2)?4:3);if(has('중6-가',4))r('med','병원비가 부담된다고 하셔서',3);r('emg','갑자기 생계가 어려울 때 도와줘서',has('중6',2)?2:1)}
 if(on('중7')){const c=has('중7-나',2);r('leg',c?'법원 서류는 답할 기한이 있어 가장 먼저 상담해야 해서':law,has('중7-다',0)?1:c?5:3);if(has('중7-가',0)){r('wage','임금이나 퇴직금을 못 받았다고 하셔서',3);r('dae','체불 확인을 받으면 나라가 일부를 먼저 줘서',2)}if(has('중7-가',1)||has('중7-가',3))r('reh','빚을 법원 절차로 정리하는 방법을 알아볼 수 있어서',2)}
 if(on('중8')){const u=has('중8-가',3)||A('중8-나')>0;r('leg',has('중8-가',3)?'상속된 빚은 정해진 기한이 있어 먼저 상담해야 해서':u?'기한이나 재판이 가까워 먼저 상담해야 해서':law,has('중8-다',0)?1:u?5:3);if(has('중8-가',0)||has('중8-가',1))r('family','가족 상담을 함께 받을 수 있어서',1)}
 /* 노년 */
 if(on('노1')){const b=[0,1,2].some(i=>has('노1-가',i)),o=[3,4].some(i=>has('노1-가',i));if(b||has('노1',2)){r('ltc','몸을 돌보는 도움이 필요하다고 하셔서',4);r('tong','돌봄과 의료를 한 번에 연결해서',3)}else r('tong','집에서 지내도록 여러 도움을 묶어 줘서',2);r('mat',o?'장보기나 병원 가는 일을 도와줘서':'안부와 집안일을 살펴 줘서',o&&!b?4:2)}
 if(on('노2')){if([0,1,2].some(i=>has('노2-가',i))||A('노2-다')>0)r('fix','집 안에 손잡이나 미끄럼 방지가 필요해 보여서',3);if(A('노2-나')>0)r('bok','외출이 줄어 운동 모임이 도움이 될 수 있어서',2);r('tong','넘어진 뒤 필요한 돌봄을 연결해서',has('노2',2)?2:1);r('health','넘어지지 않는 운동을 배울 수 있어서',1)}
 if(on('노3')&&!has('노3-다',0)){const c=A('노3-다');r('mat',c===1?'안부 전화나 말벗을 원하셔서':'안부를 살펴 드려서',c===1?4:2);r('bok',c===2?'함께하는 모임을 원하셔서':'동네에서 사람을 만날 수 있어서',c===2?4:1);if(c===3||c==null||c<0){r('mhc','마음이 힘들 때 전화로 상담할 수 있어서',c===3?4:1);r('vou','전문 상담 비용을 지원해서',c===3?3:1)}}
 if(grp()=='o'&&help())r('dem','65세가 넘은 모든 분께 똑같이 안내해 드려요',on('노4')?2:.5);
 if(on('노4')){if(has('노4-다',3))r('bok','두뇌 활동 모임을 원하셔서',3);if(has('노4-다',2)||A('노4-나')>0)r('mat','약이나 약속을 챙겨 줄 분이 필요해 보여서',2)}
 if(on('노5')){if(!has('노5-가',0))r('pen','기초연금을 받는다고 고르지 않으셔서',3);r('sen','활동하며 소득을 보탤 수 있어서',2);const f=has('노5-나',2);r('emg',f?'식사, 난방, 약을 줄이셨다고 해서':'갑자기 생계가 어려울 때 도와줘서',f?4:1)}
 if(on('노6')){r('med',has('노6-다',0)?'받고 있는 지원과 함께 볼 수 있어서':'큰 병원비의 일부를 지원해서',has('노6-가',0)||has('노6-가',3)?4:has('노6-다',0)?1:3);r('emg','갑작스러운 병원비 위기를 도와줘서',has('노6-나',2)?3:1)}
 if(on('노7')||A('노7-가')===2)r('guard1389','다른 사람이 돈이나 통장을 쓰는 일을 상담할 수 있어서',5);
 if(on('노8')){const l=A('노8-나')>0;r('leg',l?'손해를 보신 적이 있다고 하셔서':'계약과 서류를 물어볼 수 있어서',l?4:1);if(A('노8-다')>0)r('gua','재산 일을 맡길 분을 미리 정할 수 있어서',has('노8-다',2)?3:2)}
 if(grp()=='o')oldRecs(r);
 /* 바라는 것: 점수 없이 고른 보기대로 */
 w0='w';const S=p.sido=='서울',gu=p.gu,W=(q,i,l)=>has(q,i)&&l.forEach(k=>k&&r(k,`‘${opt(q,i)}’${/[가-힣]$/.test(opt(q,i))&&(opt(q,i).charCodeAt(opt(q,i).length-1)-44032)%28?'을':'를'} 고르셔서`,2));
 const near=has('공희1',0),net=has('공희1',2);
 const cul=[p.sido=='서울'&&p.age>20&&p.age<24&&'scpass',gu=='제물포구'&&p.age<40&&'cpay'];
 W('청희1',0,['cpass',...cul,'nuri']);W('청희1',1,[S&&'wrist',gu=='영등포구'&&'owun','edu']);W('청희1',2,['edu']);W('청희1',3,['nuri']);
 W('청희2',0,['ycenter']);W('청희2',1,['vol']);W('청희2',2,['ycenter']);W('청희2',3,[(p.sido=='인천'||/파주|여주|화성|수원/.test(gu))&&'wed','family']);
 const s3=A('청희3-가');if(has('청희3',0)){if(s3===0||s3==null||s3<0)W('청희3',0,['gukga','geunro','usu','huimang','loan']);if(s3===1)W('청희3',0,['huimang','gukga']);if(s3===2||s3===3)W('청희3',0,['gukga']);if(p.sido=='인천'||p.sido=='경기'||S&&gu=='중구')W('청희3',0,['locstu'])}
 W('청희3',1,['card']);W('청희3',2,['card','abroad','ycenter']);W('청희3',3,['jeok',s3!==0&&s3!==2&&'jeochuk']);W('청희3',4,['happy','beot','didim']);
 W('청희4',0,['legal','maeul']);W('청희4',1,['legal']);W('청희4',2,['fin']);W('청희4',3,['sem']);
 W('중희1',0,['edu']);W('중희1',1,['health',S&&'wrist',gu=='군포시'&&'gunpo']);W('중희1',2,['nuri','forest']);W('중희1',3,['cancer','health']);
 W('중희2',0,['edu']);W('중희2',1,['vol',p.age>49&&S&&'shin']);W('중희2',2,['family']);W('중희2',3,['edu',p.age>49&&S&&'shin']);
 W('중희3',0,['card','pyung']);W('중희3',1,[p.age>49&&'career',p.age>39&&'mid','card','saeil']);W('중희3',2,[p.age>39&&'startup']);W('중희3',3,['nohu',p.age>54&&'jutaek']);W('중희3',4,['digi','pyung']);
 W('중희4',0,['legal','maeul']);W('중희4',1,['legal','maeul']);W('중희4',2,['nohu','legal']);W('중희4',3,['sem']);
 W('노희1-가',0,['senior','edu','nurim']);W('노희1-가',1,['senior','edu','nurim']);W('노희1-가',2,['health','senior']);W('노희1-가',3,['nuri','senior']);W('노희1-가',4,['big','nuri']);
 W('노희2-가',0,['vol','senjob']);W('노희2-가',1,['senjob']);W('노희2-가',2,['vol','senjob']);W('노희2-가',3,['senior']);
 W('노희3',0,['digi','pyung']);W('노희3',1,[gu=='성남시'&&'munhae','pyung','edu']);W('노희3',2,['senjob']);W('노희3',3,['nohu','jutaek']);
 W('노희4',0,['legal','maeul']);W('노희4',1,['gua','legal']);W('노희4',2,['yeon']);
 for(const q of['청희1-가','중희1-가']){if(has(q,0))r('nuri','비용이 아쉽다고 하셔서',2);if(has(q,2))r(q[0]=='청'?'ycenter':'edu','함께할 사람을 찾는다고 하셔서',2);if(has(q,3))r('edu','정보가 아쉽다고 하셔서',2)}
 for(const q of['청희4-가','중희4-가'])if(has(q,2))r('fin','교육으로 배우고 싶다고 하셔서',2);
 if(m.has('sen'))m.delete('senjob');
 const NEARK=['edu','senior','health','family','bok','ycenter'],NETK=['digi','edu','vol','ycenter'],FREE=['digi','vol','ycenter','fin','legal','maeul','sem','nohu','health','big'],sc=scores();
 return[...m.values()].map(o=>{const s=D.S[o.k],[lv,no]=el(o.k),ar=s.g?Object.keys(AR).find(a=>AR[a]==s.cat):null;let z=o.w+(o.kind=='h'&&ar?(sc[ar]||0):0)+(lv=='ok'?.4:0)-(lv=='no'?20:0)-(CLOSED[o.k]?2.5:0);
  if(o.kind=='w')z+=(near&&NEARK.includes(o.k)?.5:0)+(net&&NETK.includes(o.k)?.6:0)+(has('공희2',0)&&FREE.includes(o.k)?.4:0);return{...o,s,ar,lv,no,z}}).sort((a,b)=>b.z-a.z)}

/* ---------- 지자체 서비스 ---------- */
const locAll=()=>D.L.filter(l=>l.s==st.p.sido&&(!l.gu||l.gu.includes(st.p.gu))),ageOk=l=>st.p.age>=l.a[0]&&st.p.age<=l.a[1];
function locMatch(){syncOld();const ids=new Set(qs().filter(trig).map(q=>q.id));if(st.p.age<40&&grp()=='m')for(const[a,b]of[['중5','청5'],['중6','청5'],['중6','청6'],['중3','청3'],['중4','청4'],['중희3','청희3']])if(ids.has(a))ids.add(b);
 if(has('청4-가',0))ids.delete('청4');
 const c=new Set,add=(t,...x)=>t&&x.forEach(y=>c.add(y));
 add(has('청5-가',0)||has('중6-가',3)||has('청희3',4),'월세·이사·주거비');add(has('청5-가',3)||[1,2,3].some(i=>has('청희3',i))||on('중5')||on('중희3')||has('노희3',2),'취업·일자리·저축');add(has('청5-가',4)||has('중6-가',4)||on('노6'),'의료비·건강보험료');add(has('청5-나',2)||has('중5-나',2)||has('노5-나',2),'긴급 생계');add(has('중6-가',0)||on('청6'),'빚·재무');add(on('노5'),'어르신 생활비');
 return locAll().filter(l=>ageOk(l)&&l.q.some(q=>ids.has(q))).map(l=>({l,z:(l.gu?1:0)+(c.has(l.cat)?2:/월세|의료비|긴급|빚/.test(l.cat)?-1:0)+l.q.filter(q=>ids.has(q)).length*.3-(l.cl||l.old?3:0)-(/치매|암환자|무릎|뇌 MRI|스케일링/.test(l.n)?2:0)+(has('청6-가',0)&&/학자금/.test(l.n)?2:0)+(has('노6-가',4)&&/틀니|보청기|임플란트|의치/.test(l.n)?3:0)})).sort((a,b)=>b.z-a.z).map(o=>o.l)}
const byL=id=>D.L.find(l=>l.id==id),inPlan=k=>st.plan[k]!=null;


const ELN={ok:'신청 가능성 있음',ask:'확인 필요',no:'해당 없음'};
const SRC='최종 판단은 담당 기관이 합니다.';
const HINT={'자2':'세금을 떼기 전, 함께 사는 가족의 소득을 모두 더한 금액이에요.','자9':'치매, 뇌출혈·뇌경색·뇌졸중과 그 후유증, 파킨슨병, 떨림(진전) 등이 해당해요.','자11':'계약을 연장했다면 맨 처음 계약한 날로 답해 주세요.'};
/* ---------- 물어볼 말 ---------- */
function script(k){const L=k.startsWith('L:'),s=L?byL(k.slice(2)):D.S[k];if(['mhc','add'].includes(k))return'안녕하세요. 상담을 받고 싶어서 전화했습니다. 어떻게 시작하면 되는지 알려 주세요.';if(k=='guard1389')return'안녕하세요. 어르신의 돈이나 통장 문제로 상담하고 싶습니다. 무엇부터 하면 되는지 알려 주세요.';
 const t=[`안녕하세요. ${place()}에 사는 ${st.p.age}세입니다. ‘${s.n}’에 대해 여쭤보려고 합니다.`],w=!L&&!s.g;
 if(CLOSED[k]||s.cl||/마감|모집|공고/.test(s.st||''))t.push('지금 신청할 수 있는지, 아니라면 다음 모집은 언제인지 알려 주세요.');t.push('제가 대상이 되는지, 어떤 서류가 필요한지도 궁금합니다.');
 const need1={ildol:['청2-가','중2-가','중1-가'],ltc:['노1-가','중2-가'],tong:['노1-가','중2-가'],mat:['노1-가'],debt:['청6-가'],wage:['청8-가'],dae:['청8-가']}[k],f=(need1||[]).find(i=>Array.isArray(A(i))&&A(i)[0]>=0);
 if(f)t.splice(1,0,/^청8/.test(f)?`받지 못한 돈은 ${ansText(byQ(f))}입니다.`:/^청6/.test(f)?`빚 종류는 ${ansText(byQ(f))}입니다.`:/^청2/.test(f)?`가족을 돌보며 하는 일은 ${ansText(byQ(f))}입니다.`:`어려운 일은 ${ansText(byQ(f))}입니다.`);
 if(w){const tm=[A('청희2-가'),A('중희2-가')].find(x=>x>=0),d=A('노희3-가');if(tm!=null)t.push(['평일 낮','평일 저녁','주말','온라인'][tm]+'에 참여할 수 있는 것이 있나요?'.replace(/^에/,tm==3?'으로':'에'));if(d>=0)t.push(d==3?'집에서 할 수 있는 방법도 있나요?':`일주일에 ${['하루','이틀이나 사흘','나흘 이상'][d]}쯤 할 수 있는 것이 있나요?`);if(has('공희2',0))t.push('비용이 드는지도 알려 주세요.');if(has('중희3-가',0))t.push('바로 시작할 수 있으면 좋겠습니다.')}
 if(has('노희4-가',1)&&/legal|maeul|gua|yeon/.test(k))t.push('가족과 함께 상담해도 되나요?');if(has('노희4-가',2)&&/legal|maeul|gua|yeon/.test(k))t.push('담당자가 옆에서 도와주실 수 있나요?');
 return t.join(' ')}

function ansText(q){const a=st.a[q.id],o=q.id=='자2'?bands():q.o,f=i=>i==-1?'잘 모르겠어요':i==-2?'답하고 싶지 않아요':o&&o[i]||'';return a==null?'':typeof a=='string'?a:Array.isArray(a)?a.map(f).join(', '):f(a)}

/* ---------- 노년: 기존 문항(심화 66, 간편 29)을 그대로 묻고, 답을 새 서비스 규칙에 이어 준다 ---------- */
const DOM={A:'기본 정보',B:'몸 건강',C:'하루 일상',D:'기억과 생각',E:'마음',F:'곁의 사람들',G:'살림',H:'집과 안전',I:'즐거움과 보람',J:'안전과 권리',K:'맞춤 서비스'};
const OAR={A:'a',B:'d',C:'d',D:'p',E:'p',F:'p',G:'e',H:'e',I:'e',J:'e',K:'z'};
// 간편 번호 → 심화 번호
const L2D={1:1,2:2,3:6,4:11,5:12,6:15,7:16,8:17,9:20,10:27,11:29,12:30,13:31,14:35,16:37,17:38,18:44,19:47,20:48,21:49,22:53,23:54,24:55,25:58,26:62,27:57,28:64,29:68,30:69};
// 건강·마음처럼 민감정보 동의가 있어야 묻는 문항(심화 번호)
const OSENS=new Set([9,10,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,35,37,38,39,41,42,43,44,45,46,48,61,62,68]);
const deepNo=id=>{const n=+id.slice(1);return LIGHT()?L2D[n]:n};
const oq=q=>({id:q.id,t:q.t,o:q.o,k:q.ty=='choice'?'b':'t',ty:q.ty,ph:q.ph,dom:q.dom,ar:OAR[q.dom[0]]});
const oldList=()=>OLD[LIGHT()?'light':'deep'].filter(q=>deepNo(q.id)!=2&&(st.cs.sens||!OSENS.has(deepNo(q.id)))).map(oq);
const OLDQ={get:id=>{const q=/^Q\d/.test(id)&&OLD[LIGHT()?'light':'deep'].find(q=>q.id==id);return q?oq(q):null}};
function oldSteps(){const l=oldList().map(q=>({k:q.id,q:[q],ar:q.ar}));if(LIGHT())return l;const n=need();if(n.length){let i=l.findIndex(s=>s.k=='Q68');if(i<0)i=l.length;l.splice(i,0,{k:'자',q:n.map(byQ),ar:'z'})}return l}
// 심화 번호 기준으로 고른 보기의 순서를 읽는다
function dv(n){if(!st.cs.sens&&OSENS.has(n))return;let k='Q'+n;if(LIGHT()){const l=Object.keys(L2D).find(x=>L2D[x]==n);if(!l)return;k='Q'+l}const a=st.a[k];if(typeof a!='number'||a<0)return;return LIGHT()&&n==27&&a==2?3:a}
const derived=new Set;
function syncOld(){if(grp()!='o')return;const a=st.a;for(const k in a)if(/^노/.test(k))delete a[k];for(const k of derived)delete a[k];derived.clear();
 const set=(k,v)=>{if(v!=null)a[k]=v},der=(k,v)=>{if(v!=null){a[k]=v;derived.add(k)}};
 set('노희1',dv(58));set('노1',dv(30));if(dv(30)>0&&dv(31)>0)a['노1-가']=[3,4];if(dv(15)===4)a['노1-다']=2;
 set('노2',dv(29));const f=[];if(dv(56)===1)f.push(0);if(dv(56)===2)f.push(1);if(f.length)a['노2-가']=f;if(dv(55)>0)a['노2-다']=1;
 set('노3',dv(48));if(dv(64)===3)a['노3-다']=1;const m=dv(35);set('노4',m==null?null:Math.min(m,2));
 const c=dv(52);if(c<3)a['노5']=c;const b=dv(9);if(b===0)a['노5-가']=[4];if(b===2)a['노5-가']=[0];
 set('노8',dv(53));set('노8-다',dv(63));set('노희2',dv(60));if(dv(62)===1)a['노희4']=[2];
 const own=[];if(b!=null&&b<5){if(b<3)own.push(b);if(dv(10)===0)own.push(3);if(b===3&&!own.length)own.push(6);der('자3',own.length?own:[-1])}else if(dv(10)===0)der('자3',[3]);
 const w=dv(14);if(w===0)der('자4',0);if(w===2)der('자4',2);const h=dv(5);if(h===0)der('자5',0);if(h>0&&h<4)der('자5',1);const g=dv(6);if(g===0)der('자1',0);if(g===1)der('자1',1)}
function oldRecs(r){
 if(dv(61)===2)r('guard1389','힘든 일을 겪고 계신다고 하셔서',5);
 if(!(dv(30)>0)&&dv(31)>0)r('mat','집안일이나 외출에 도움이 필요하다고 하셔서',dv(31)===2?4:3);
 if(dv(32)===2)r('mat','약 챙기기를 도와 드릴 분이 필요해 보여서',2);
 if([dv(37),dv(38)].includes(2)||dv(41)>=2||dv(42)===4){r('mhc','마음이 무거운 날 전화로 상담할 수 있어서',3);r('vou','전문 상담 비용을 지원해서',2)}
 if(dv(55)===2)r('fix','집에 손볼 곳이 있다고 하셔서',3);
 if(dv(12)===4&&dv(52)==null)r('emg','살림이 많이 어렵다고 하셔서',2);
 if(dv(33)>=2||dv(34)>=2)r('digi','스마트폰이 어렵다고 하셔서',2);
 if(dv(14)===2)r('sen','일하고 싶다고 하셔서',3);
 if(dv(58)>=1||dv(64)===4){r('senior','즐길 거리를 찾아 드리려고 해서',2);r('edu','동네 강좌를 둘러볼 수 있어서',1)}
 if(dv(60)===0)r('vol','경험을 나누고 싶다고 하셔서',2);
 if(dv(62)===3)r('yeon','처음 들어 본다고 하셔서',1);
}
// 어려움의 무게(심화 번호, 보기 순서대로 0 없음, 1 살펴볼 것, 2 먼저 도울 것). 순서를 정하는 데만 쓰고 화면에 숫자로 보이지 않는다
const OSEV={6:['F',1,0,0,0],8:['F',0,0,0,1,1],15:['C',0,0,0,0,2],16:['B',0,0,0,1,2],17:['B',0,0,1,1],18:['B',0,0,2,2],19:['B',0,0,2,2],20:['B',0,0,1,1],21:['B',0,0,1,1],23:['B',0,1,2],24:['B',0,1,2],25:['B',0,0,1,2],27:['B',0,0,1,2],28:['B',1,0,0,0],29:['B',0,1,2],30:['C',0,1,2],31:['C',0,1,2],32:['C',0,1,2,0],33:['C',0,0,1,1],35:['D',0,1,2,2],37:['E',0,1,2],38:['E',0,1,2],39:['E',0,0,1,1],41:['E',0,0,2,2],42:['E',0,0,0,1,1],44:['E',0,0,0,1],45:['E',0,1,2,0],47:['F',0,2],48:['F',0,1,2],49:['F',0,0,1,1],50:['F',0,0,1],51:['F',0,0,1],12:['G',0,0,0,1,2],52:['G',0,0,2,0],53:['G',0,0,1],54:['G',0,1,2],55:['H',0,1,2],56:['H',0,2,1,0,1,0],61:['H',0,0,2,0],58:['I',0,0,1],59:['I',0,0,0,2]};
const natId=n=>{if(!LIGHT())return'Q'+n;const l=Object.keys(L2D).find(x=>L2D[x]==n);return l?'Q'+l:null};
const reasons=ar=>qs().filter(q=>q.k=='h'&&q.ar==ar&&trig(q)&&qScore(q)!=null).map(q=>{const d=!LIGHT()&&byQ(q.id+'-가'),t=d&&Array.isArray(st.a[d.id])&&st.a[d.id][0]>=0?ansText(d):'';return{n:TOPIC[q.id],q:q.t,a:ansText(q)+(t?', '+t:'')}});
// 결과에 답과 함께 보일 짧은 이름
const TOPIC={'청1':'하루 흐름','청2':'가족 돌봄','청3':'힘든 마음','청4':'사람과의 만남','청5':'생활비','청6':'대출과 카드값','청7':'보증금 못 받음','청8':'임금 못 받음','중1':'급할 때 와 줄 사람','중2':'집안일이 어려움','중3':'지치는 날','중4':'사람들과의 거리','중5':'일을 그만둠','중6':'나가는 돈이 더 많음','중7':'돈 문제 다툼','중8':'가족 간 법률 문제',
6:'가족 구성',8:'가족과의 거리',15:'도와주는 분',16:'몸 상태',17:'기운',18:'계단',19:'가까운 곳 걷기',20:'관리 중인 병',21:'드시는 약',23:'식사',24:'삼킬 때 불편',25:'밤잠',27:'몸의 불편',28:'몸 움직이기',29:'넘어짐',30:'씻기·식사·옷 입기',31:'집안일과 외출',32:'약 챙기기',33:'스마트폰',35:'깜빡하는 일',37:'즐거움이 시들함',38:'가라앉는 마음',39:'걱정으로 설친 잠',41:'막막한 마음',42:'앞날에 대한 희망',44:'하루의 의미',45:'이별',47:'의논할 분',48:'허전한 마음',49:'가족과의 만남',50:'속마음 나눌 분',51:'나가는 모임',12:'살림 형편',52:'생활비',53:'돈 관리',54:'노후 걱정',55:'집의 불편',56:'집에서 불편한 점',61:'힘든 대우',58:'취미',59:'지난 한 주'};
// 먼저 도와드릴 영역 순서: [{code,name,lv(2 먼저, 1 함께, 0 없음),w,items}]
function order(){let l;
 if(grp()=='o'){const m={};for(const n in OSEV){const v=dv(+n);if(v==null)continue;const[c,...s]=OSEV[n],d=m[c]=m[c]||{code:c,name:DOM[c],lv:0,sum:0,max:0,items:[]},x=s[v]||0;d.sum+=x;d.max+=2;d.lv=Math.max(d.lv,x);if(x){const q=OLDQ.get(natId(n));d.items.push({n:TOPIC[n],x,q:q.t.split('\n')[0],a:ansText(q)})}}l='BCDEFGHI'.split('').map(c=>m[c]).filter(Boolean).map(d=>({...d,items:d.items.sort((a,b)=>b.x-a.x),w:d.sum/d.max}))}
 else{const s=scores();l=Object.keys(AR).filter(a=>s[a]!=null).map(a=>({code:a,name:AR[a],w:s[a],lv:s[a]>=.7?2:s[a]>0?1:0,items:reasons(a)}))}
 return l.sort((a,b)=>b.lv-a.lv||b.w-a.w)}
/* ---------- 위기 답변 → 바로 전화 화면 ---------- */
function crisisOf(id,i){if(/^위\d$/.test(id)&&i===1)return[id];if(id=='노7'&&i===2)return['노7'];if(/^Q\d/.test(id)){const n=deepNo(id);if(n==41&&i>=2||n==42&&i===4)return['위2'];if(n==61&&i===2)return['노7']}return null}
const crisisNow=()=>Object.keys(st.a).flatMap(k=>crisisOf(k,st.a[k])||[]);
function phonesFor(x){const c=[],k=(n,t)=>c.some(z=>z[0]==n)||c.push([n,t]),o=st.p.age>64;
 if(x.includes('위2')){k('109','자살예방 상담, 24시간');k('1577-0199','정신건강 위기상담, 24시간')}
 if(x.includes('위3')){k('112','지금 위험하면 경찰');if(o)k('1577-1389','노인학대 신고와 상담');k('1366','여성긴급전화, 24시간')}
 if(x.includes('위4')){k('112','돈이나 통장을 빼앗겼을 때 경찰');k('132','무료 법률 상담')}
 if(x.includes('노7')){k('1577-1389','노인학대 신고와 상담');k('112','지금 위험하면 경찰')}
 if(x.includes('위1')){k('129','보건복지상담센터, 긴급복지 상담');k('119','생명이 위급할 때')}
 if(!x.length){k('112','폭력이나 범죄 피해');k('109','자살예방 상담, 24시간');k('1577-0199','정신건강 위기상담, 24시간');if(o)k('1577-1389','노인학대 신고와 상담');k('1366','여성긴급전화, 24시간');k('129','보건복지상담센터, 긴급복지 상담')}
 return c}
// 화면에 보일 보기 목록 [글, 값]
function optList(q){const o=q.id=='자2'?bands():q.o,b=(o||[]).map((t,i)=>[t,i]);if(q.k=='b'||q.k=='t')return b;if(q.k!='x'&&!NOUNK.test(q.id))b.push(['잘 모르겠어요',-1]);if(q.k=='x'||REFUSE.test(q.id))b.push(['답하고 싶지 않아요',-2]);return b}
const DEMO={y:{p:{age:24,sido:'서울',gu:'관악구'},a:{'시작':2,'청희1':[0,1],'청희1-가':0,'청1':1,'청1-가':[0,1],'청1-나':1,'청1-다':2,'청2':0,'위1':0,'청희2':[2],'청희2-가':1,'청3':1,'청3-가':[1],'청3-나':1,'청3-다':2,'청4':0,'위2':0,'청희3':[1,3],'청희3-가':2,'청5':2,'청5-가':[0,3],'청5-나':1,'청5-다':2,'청6':0,'청희4':[0],'청희4-가':0,'청7':0,'청8':0,'위3':0,'위4':0,'공희1':0,'공희2':0,'자1':0,'자2':1,'자3':[6],'자4':1,'자5':1,'자6':0,'자10':1}},
m:{p:{age:52,sido:'경기',gu:'수원시'},a:{'시작':2,'중희1':[1],'중희1-가':2,'중1':1,'중1-가':[0,4],'중1-나':1,'중1-다':2,'중2':0,'위1':0,'중희2':[3],'중희2-가':0,'중3':2,'중3-가':[2,0],'중3-나':1,'중3-다':2,'중4':1,'중4-가':[0],'중4-나':1,'중4-다':3,'위2':0,'중희3':[0,1],'중희3-가':0,'중5':2,'중5-가':0,'중5-나':1,'중5-다':2,'중6':2,'중6-가':[0,1],'중6-나':1,'중6-다':2,'중희4':[2],'중희4-가':1,'중7':1,'중7-가':[0],'중7-나':0,'중7-다':1,'중8':0,'위3':0,'위4':0,'공희1':0,'공희2':1,'자1':2,'자2':1,'자3':[6],'자4':1,'자10':1,'자12':0}},
o:{p:{age:78,sido:'서울',gu:'노원구'},a:{'시작':2,'노희1':2,'노희1-가':[0,2],'노1':1,'노1-가':[3,4],'노1-나':2,'노1-다':1,'노2':1,'노2-가':[0],'노2-나':1,'노2-다':2,'위1':0,'노희2':1,'노희2-가':[3],'노3':2,'노3-가':[1],'노3-나':1,'노3-다':1,'노4':1,'노4-가':[0],'노4-나':2,'노4-다':2,'위2':0,'노희3':[0],'노희3-가':1,'노5':1,'노5-가':[0,1],'노5-나':1,'노5-다':1,'노6':1,'노6-가':[2],'노6-나':1,'노6-다':2,'노희4':[2],'노희4-가':1,'노7':0,'노8':1,'노8-가':[0],'노8-나':0,'노8-다':2,'위3':0,'공희1':0,'공희2':0,'자1':0,'자2':0,'자3':[2],'자4':3,'자13':0}}};
DEMO.o={p:{age:79,sido:'서울',gu:'노원구'},a:OLD.demo};

return{G,AR,REG,D,st,blank,setSt,grp,place,esc,linkTel,phones,telHref,URLS,qs,byQ,help,wish,trig,on,A,has,J,steps,scores,qScore,XQ,bands,el,CLOSED,need,recs,locAll,ageOk,locMatch,byL,ELN,SRC,HINT,script,ansText,REFUSE,NOUNK,ALWAYS,CHECKED,allowed,LIGHT,oldList,OLDQ,order,crisisOf,phonesFor,DEMO,optList,reasons,SENS,dv,DOM,OAR,crisisNow,deepNo,natId}})();
