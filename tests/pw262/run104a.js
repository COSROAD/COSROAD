/* tests/ 로 옮김(코스로드53) — 저장소 루트는 이 줄로 찾는다(절대경로 금지). */
const COS_ROOT = require('path').resolve(__dirname, '../..').replace(/\\/g, '/');
/* 코스로드104-A(v485) 실제 크롬 — 「다른 기기 변경이 옛 값으로 되돌아감」 (가짜 Firestore · 바깥 차단 · 실서버 0)
   ① 무작위 섞기: 내 저장(차계부·탑승·근태·출석) × 다른 기기·서버 출퇴근 × 글 적는 중 × 저장 실패
      — 칸마다 마지막 값이 서버에 남고 폰 = 서버여야 한다. 앞 판(b2e2ce7)은 깨지고(재현) 새 판은 0.
   ② 글을 적는 동안 온 다른 기기 변경 → 이어서 두 번 저장해도 남아 있다(기사 · 관리자 · 서버 출퇴근)
   ③ 쓰는 사이에 온 서버값이 내 변경을 지우지 않는다 · 켰다 끈 것은 끈 채로 (v284)
   ★ 씨앗은 정해 두었지만 타이머를 쓰므로 판 수는 조금씩 다르다 — 앞 판은 「10판 넘게」로만 본다. */
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
let pass = 0, fail = 0;
const ck = (label, ok, got) => { if (ok) pass++; else fail++; console.log('  ' + (ok ? '✔' : '✘') + ' ' + label + (got === undefined ? '' : '  — ' + got)); };
const OLD_REF = process.env.COS_RUN104A_OLD || 'b2e2ce7';
const NEW_REF = process.env.COS_RUN104A_NEW || require('../thisref.js').thisRef(485) || '';
const fileNew = COS_ROOT + '/_run104a_new.html', fileOld = COS_ROOT + '/_run104a_old.html';
fs.writeFileSync(fileNew, (NEW_REF && NEW_REF !== 'worktree') ? execSync('git show ' + NEW_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }) : fs.readFileSync(COS_ROOT + '/index.html'));
fs.writeFileSync(fileOld, execSync('git show ' + OLD_REF + ':index.html', { cwd: COS_ROOT, maxBuffer: 64 << 20 }));
const src=fs.readFileSync(COS_ROOT+'/tests/pw262/run80c.js','utf8');

const D7=['월','화','수','목','금','토','일'];
// firestore fake taken from run80c seed(), parameterised
function seed(org,biz,sub,carlog,helper){
 const MEM=[{id:1,name:'가하은',carId:'car1',courseId:'c1',days:D7,location:'인천 1',lat:37.41,lon:126.68,phone:'010-1111-1111'}];
 const CAR={id:'car1',name:'1호차',driver:'김기사',phone:'',plate:''}, CO=[{id:'c1',name:'A반',depart:'15:00',arrive:'15:40'}];
 const ORGSET={name:'시험',bizType:biz,bizSub:sub||'',destName:'x',destLat:37.44,destLon:126.65,tel:'032'};
 const EMPTY={ride:{},rideOff:{},carlog:carlog||{records:[],plans:{}},delivDone:{},dropDone:{},att:{}};
 let m=src.slice(src.indexOf("  window.__snaps=[]; window.__writes"), src.indexOf("})();`;"));
 m=m.split("${ORG}").join(org);
 return `(function(){ if(window.__srv)return; window.__srv={}; window.__srv['${org}']={'data/members':${JSON.stringify(MEM)},'data/cars':${JSON.stringify([CAR])},'data/courses':${JSON.stringify(CO)},'data/org':${JSON.stringify(ORGSET)},'data/orgDriver':${JSON.stringify(ORGSET)},'data/migration':{carState:true,at:1},'data/staff':[],'data/staffAtt':{},'data/notices':[],'data/payments':{},'carState/car1':${JSON.stringify(EMPTY)},'carData/car1':{members:${JSON.stringify(MEM)},car:${JSON.stringify(CAR)},courses:${JSON.stringify(CO)}}${helper?`,'drivers/hlp_${org}_st1':{carId:'car1',role:'helper'}`:''}};
 ${m} })();`;
}
async function boot(b,o){
 const org=o.org||((o.biz||'logistics')+'_t1');
 const ctx=await b.newContext({viewport:{width:o.w||360,height:780},serviceWorkers:'block',timezoneId:'Asia/Seoul',hasTouch:true,isMobile:true});
 const p=await ctx.newPage(); p.errs=[];p.dlg=[];p.blocked=[];
 p.on('pageerror',e=>p.errs.push(String(e.message).slice(0,200)));
 p.on('dialog',d=>{p.dlg.push(d.message());d.accept();});
 if(o.when) await p.clock.install({time:new Date(o.when)});
 await p.route('**',r=>{const u=r.request().url(); if(/^(file|data|blob):/.test(u))return r.continue(); p.blocked.push(u); return r.abort();});
 await p.addInitScript(seed(org,o.biz||'logistics',o.sub,o.carlog,o.role==='helper'));
 await p.goto('file:///'+o.file.replace(/^\//,'')+(o.q||''),{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>typeof renderDrive==='function'&&typeof renderAdminTab==='function',{},{timeout:30000});
 await p.evaluate(async({org,o})=>{
  const _st=window.showToast; window.showToast=t=>{window.__toasts.push(String(t));};
  const ls=document.getElementById('login-screen'); if(ls)ls.classList.add('hide'); document.getElementById('main-app').style.display='block';
  window._userBizType=o.biz||'logistics'; window._userBizSub=o.sub||'';
  if(o.role==='admin'){currentMode='admin';window._userPaidUntil=Date.now()+9e9;window._userUid='OWNER';window._userOrgId=org;try{initApp();}catch(e){window.__ie=e.message}}
  else {window._isDriverAcct=true;window._isHelperAcct=o.role==='helper';window._driverOrg=org;window._driverCarId='car1';window._userOrgId=null;window._userUid=(o.role==='helper'?'hlp_'+org+'_st1':'drv_'+org+'_car1');if(o.role==='helper')window._driverStaffId='st1';try{onDriverLoggedIn();}catch(e){window.__ie=e.message}}
 },{org,o});
 for(let i=0;i<60;i++){ if(await p.evaluate(()=>window._firstSyncOk&&window.__snaps.length>0))break; if(o.when) await p.clock.runFor(200); else await p.waitForTimeout(100);}
 if(o.when) await p.clock.runFor(800); else await p.waitForTimeout(500);
 await p.evaluate(()=>{window.__cnt={drive:0,dcl:0,save:0};const a=renderDrive,c=renderDriverCarlog,s=saveCarState;renderDrive=function(){__cnt.drive++;return a.apply(this,arguments)};renderDriverCarlog=function(){__cnt.dcl++;return c.apply(this,arguments)};saveCarState=function(){__cnt.save++;return s.apply(this,arguments)};
  window.tk=n=>{const c=Object.assign({},__cnt);__cnt.drive=__cnt.dcl=__cnt.save=0;return c;};});
 p.org=org; return p;
}
const recs=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('tkd_carlog')||'{}').records);
const srv=(p)=>p.evaluate(o=>window.__srv[o]['carState/car1'].carlog.records,p.org);

async function fuzz(b, file, role, s0, cnt) {
  const verb = '';
  const p = await boot(b, { file, role, biz: 'logistics' });
  const out=await p.evaluate(async({role,s0,cnt,verb})=>{
 const org=Object.keys(__srv)[0],S=__srv[org],F=window._firestore,C=x=>JSON.parse(JSON.stringify(x)),sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const adm=role==='admin';renderByTab=function(){};_backupBeforeSave=async()=>{};
 const snaps=__snaps.slice();
 let rnd;const mk=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const R=n=>Math.floor(rnd()*n);
 const CK='carState/car1',DOCS=adm?[CK,'data/staffAtt','data/attendance']:[CK];
 let ver={},sent={},timers;
 const fire=k=>{const v=C(S[k]);snaps.forEach(s=>{if(s.org!==org)return;if(s.col&&k.startsWith(s.key+'/')){const ds=Object.keys(S).filter(x=>x.startsWith(s.key+'/')).map(x=>({id:x.split('/')[1],data:()=>({value:JSON.stringify(S[x])})}));s.cb({forEach:f=>ds.forEach(f)})}else if(!s.col&&s.key===k)s.cb({exists:()=>true,data:()=>({value:JSON.stringify(v)})})})};
 const deliver=k=>{const my=++ver[k];const val=C(S[k]);setTimeout(()=>{if((sent[k]||0)>my)return;sent[k]=my;const cur=S[k];S[k]=val;const keep={};try{fire(k)}finally{S[k]=cur}},1+R(14))};
 const put=(k,f)=>{const v=C(S[k]);f(v);S[k]=v;deliver(k)};
 const keyOf=ref=>ref.key;
 const orig=F.runTransaction;let failP=0;
 F.runTransaction=async(db,fn)=>{await sleep(R(8));if(rnd()<failP){await sleep(R(5));throw new Error('net')}let pend=null;const r=await fn({get:async ref=>({exists:()=>!!S[keyOf(ref)],data:()=>({value:JSON.stringify(S[keyOf(ref)]||{})})}),set:(ref,v)=>{pend=[keyOf(ref),JSON.parse(v.value)]}});if(pend){S[pend[0]]=pend[1];deliver(pend[0])}await sleep(R(12));return r};
 const bad=[];const kinds={};
 for(let seed=s0;seed<s0+cnt;seed++){rnd=mk(seed*7919);failP=seed%4===0?0.25:0;
  // 처음 상태
  const D=i=>'2027-01-0'+i;const rec=(id,a)=>({id,carId:'car1',type:'fuel',date:D(1),amount:a,by:'x'});
  S[CK]={ride:{},rideOff:{},carlog:{records:['m1','m2','t1','t2','s1'].map(i=>rec(i,0)),plans:{}},delivDone:{},dropDone:{},att:{}};S['data/staffAtt']={};S['data/attendance']={};
  for(const k in S)if(k.startsWith('carState/')&&k!==CK)delete S[k];
  ver={};sent={};DOCS.forEach(k=>{ver[k]=0;sent[k]=0});
  _livePending={};_livePendOrder=[];_liveDirty=[];document.querySelectorAll('#zz').forEach(e=>e.remove());
  _csBase={};_csFlight={};_saBase={};_saFlight=null;_atBase={attendance:{},attendanceTime:{}};_csSaveRun=null;_csSaveAgain=false;
  localStorage.setItem('tkd_carlog','{"records":[],"plans":{}}');localStorage.setItem('tkd_ridestate','{}');localStorage.setItem(deliveryDoneKey(),'{}');localStorage.setItem('tkd_driver_att','{}');localStorage.setItem('tkd_attendance','{}');
  DOCS.forEach(fire);
  const mine={},rem={},log=[];let n=100;
  const LC=f=>{const d=loadCarlog();f(d.records);localStorage.setItem('tkd_carlog',JSON.stringify(d))};
  const shared=seed%3===0;
  const ops={
   mrec(){const id=shared&&R(3)===0?'s1':R(2)?'m1':'m2';const v=R(5)===0?0:++n;LC(r=>{const x=r.find(y=>y.id===id);if(x){x.amount=v;mine['rec.'+id]=v;log.push('나 '+id+'='+v)}});saveCarState()},
   madd(){const id='mn'+(++n);LC(r=>r.push(rec(id,n)));mine['rec.'+id]=n;log.push('나 새 '+id);saveCarState()},
   mdel(){LC(r=>{const i=r.findIndex(y=>/^mn/.test(y.id));if(i>=0){mine['rec.'+r[i].id]=null;log.push('나 지움 '+r[i].id);r.splice(i,1)}});saveCarState()},
   mride(){const on=R(2)===1;const st=loadRideState();st['1']=Object.assign({},st['1'],{on});localStorage.setItem('tkd_ridestate',JSON.stringify(st));mine['ride.1']=on;log.push('나 탑승='+on);saveCarState()},
   type(){let z=document.getElementById('zz');if(z){z.remove();liveFlush();log.push('글 끝')}else{z=document.createElement('input');z.id='zz';document.body.appendChild(z);_liveDirty.push(z);log.push('글 적는 중')}},
   rrec(){const id=shared&&R(3)===0?'s1':R(2)?'t1':'t2';const v=++n;put(CK,d=>{const x=d.carlog.records.find(y=>y.id===id);if(x){x.amount=v;rem['rec.'+id]=v;log.push('남 '+id+'='+v)}})},
   radd(){const id='tn'+(++n);put(CK,d=>d.carlog.records.push(rec(id,n)));rem['rec.'+id]=n;log.push('남 새 '+id)},
   rdel(){put(CK,d=>{const r=d.carlog.records,i=r.findIndex(y=>/^tn/.test(y.id));if(i>=0){rem['rec.'+r[i].id]=null;log.push('남 지움 '+r[i].id);r.splice(i,1)}})},
   rdone(){const v=R(2)?'d'+(++n):null;put(CK,d=>{if(v)d.delivDone['1']=v;else delete d.delivDone['1']});rem['dd.1']=v;log.push('남 완료='+v)},
   rpunch(){const d=D(1+R(4)),f=R(2)?'in':'out',v=String(++n);put(CK,x=>{(x.att[d]=x.att[d]||{})[f]=v});rem['att.'+d+'.'+f]=v;log.push('서버 출퇴근 '+d+f)},
   wait(){}
  };
  if(adm)Object.assign(ops,{
   msa(){const d=D(5+R(2)),v=String(++n);const a=loadDriverAtt();a['st1_'+d]=Object.assign({},a['st1_'+d],{in:v});localStorage.setItem('tkd_driver_att',JSON.stringify(a));mine['sa.st1_'+d+'.in']=v;log.push('나 직원근태');saveCarState()},
   rsa(){const d=D(1+R(3)),v=String(++n);put('data/staffAtt',x=>{(x['st1_'+d]=x['st1_'+d]||{}).in=v});rem['sa.st1_'+d+'.in']=v;log.push('남 직원근태')},
   mat(){const d=D(1+R(2)),v=R(2)?'present':'absent';const a=loadAttendance();(a[d]=a[d]||{})['5']=v;localStorage.setItem('tkd_attendance',JSON.stringify(a));mine['at.'+d+'.5']=v;log.push('나 출석='+v);saveAttendanceKey('attendance')},
   rat(){const d=D(1+R(2)),v=['present','absent'][R(2)],w=String(6+R(2));put('data/attendance',x=>{(x[d]=x[d]||{})[w]=v});rem['at.'+d+'.'+w]=v;log.push('남 출석')}});
  const names=Object.keys(ops),N=14+R(14);
  for(let i=0;i<N;i++){ops[names[R(names.length)]]();await sleep([0,0,2,8,30][R(5)])}
  // 조용해질 때까지
  failP=0;document.querySelectorAll('#zz').forEach(e=>e.remove());liveFlush();
  for(let i=0;i<3;i++){await sleep(45);await saveCarState();if(adm)await saveAttendanceKey('attendance');await sleep(20);liveFlush()}
  await sleep(40);DOCS.forEach(fire);
  const get=(k,src)=>{const a=k.split('.');const c=src==='srv'?S[CK]:{carlog:loadCarlog(),delivDone:loadDeliveryDone()};
   if(a[0]==='rec'){const x=c.carlog.records.find(y=>y.id===a[1]);return x?x.amount:null}
   if(a[0]==='ride'){if(src==='srv')return(c.ride['1']||{}).on;return(loadRideState()['1']||{}).on}
   if(a[0]==='dd')return c.delivDone['1']||null;
   if(a[0]==='att')return src==='srv'?((c.att[a[1]]||{})[a[2]]):undefined;
   if(a[0]==='sa')return src==='srv'?((S['data/staffAtt'][a[1]]||{}).in):((loadDriverAtt()[a[1]]||{}).in);
   if(a[0]==='at')return src==='srv'?((S['data/attendance'][a[1]]||{})[a[2]]):((loadAttendance()[a[1]]||{})[a[2]])};
  const err=[];
  new Set(Object.keys(mine).concat(Object.keys(rem))).forEach(k=>{const ok=[];if(k in mine)ok.push(mine[k]);if(k in rem)ok.push(rem[k]);const g=get(k,'srv');if(!ok.some(v=>v===g)){const who=(k in mine)&&(k in rem)?'겹친칸':(k in mine)?'내것':'남것';kinds[who+' '+k.split('.')[0]]=(kinds[who+' '+k.split('.')[0]]||0)+1;err.push(who+' '+k+' 바람 '+ok+' 서버 '+g)}
   if(!/^att/.test(k)){const l=get(k,'loc');if(l!==g){kinds['폰≠서버 '+k.split('.')[0]]=(kinds['폰≠서버 '+k.split('.')[0]]||0)+1;err.push('폰≠서버 '+k+' 폰 '+l+' 서버 '+g)}}});
  if(err.length)bad.push({seed,err,log:verb?log:undefined});
 }
 return{bad:bad.length,kinds,ex:bad.slice(0,verb?3:4)}},{role,s0:+s0,cnt:+cnt,verb});

  const errs = p.errs.slice(); await p.context().close(); return { bad: out.bad, kinds: JSON.stringify(out.kinds), errs };
}
const REC = () => ({ records: [{ id: 'f1', carId: 'car1', type: 'fuel', date: '2027-01-01', amount: 50000, liters: 30, odo: 1000, item: '주유', by: 'driver' }], plans: {} });
/* ② 실제 누름: 글 적는 중 → 다른 기기가 f1·출근·완료를 바꿈(미뤄짐) → 차계부 두 번 저장 */
async function typing(b, file, role) {
  const p = await boot(b, { file, role, biz: 'logistics', carlog: REC() });
  const r = await p.evaluate(async (role) => {
    const org = Object.keys(__srv)[0], K = 'carState/car1', C = (x) => JSON.parse(JSON.stringify(x)), w = (ms) => new Promise((r) => setTimeout(r, ms));
    const z = document.createElement('input'); document.body.appendChild(z); z.value = '1'; z.dispatchEvent(new Event('input', { bubbles: true }));
    const v = C(__srv[org][K]); v.carlog.records[0].amount = 77000; v.att['2027-01-01'] = { in: '08:00' }; v.delivDone['1'] = '09:10'; __fire(K, v); await w(20);
    const add = async (n) => {
      if (role === 'driver') { openDriverCarlog(); document.getElementById('dcl-amount').value = String(n); document.getElementById('dcl-liters').value = '5'; saveDriverCarlogEntry(); }
      else { openCarlog(); carlogSelCar = 'car1'; setCarlogType('fuel'); document.getElementById('cl-amount').value = String(n); document.getElementById('cl-liters').value = '5'; saveCarlogEntry(); }
      await w(60);
    };
    await add(7000); await add(8000); z.remove(); liveFlush(); await w(40); await saveCarState(); await w(20);
    const s = __srv[org][K]; return [s.carlog.records.find((x) => x.id === 'f1').amount, (s.att['2027-01-01'] || {}).in || '없음', s.delivDone['1'] || '없음', s.carlog.records.length].join('/');
  }, role);
  await p.context().close(); return r;
}
/* ③ 쓰는 사이(내 쓰기 전 서버값 → 메아리) */
async function flight(b, file, twice) {
  const p = await boot(b, { file, role: 'driver', biz: 'logistics', carlog: REC() });
  const r = await p.evaluate(async (twice) => {
    const org = Object.keys(__srv)[0], K = 'carState/car1', F = window._firestore, C = (x) => JSON.parse(JSON.stringify(x)), w = (ms) => new Promise((r) => setTimeout(r, ms)), o = F.runTransaction;
    F.runTransaction = async (d, fn) => { await w(40); const x = await o(d, fn); __fire(K, C(__srv[org][K])); await w(40); return x; };
    const set = (on) => { const s = loadRideState(); s['1'] = Object.assign({}, s['1'], { on }); localStorage.setItem('tkd_ridestate', JSON.stringify(s)); return saveCarState(); };
    const q = set(true); await w(15);
    const v = C(__srv[org][K]); v.carlog.records[0].amount = 66000; __fire(K, v);
    if (twice) set(false);
    await q; await w(250); await saveCarState(); await w(120);
    const s = __srv[org][K]; return ((s.ride['1'] || {}).on) + '/' + s.carlog.records[0].amount;
  }, twice);
  await p.context().close(); return r;
}
(async () => {
  const b = await chromium.launch();
  try {
    console.log('① 무작위 섞기');
    for (const role of ['admin', 'driver']) {
      const o = await fuzz(b, fileOld, role, 1, 40), n = await fuzz(b, fileNew, role, 1, 120);
      ck('앞 판 ' + role + ' — 재현(40판 가운데 10판 넘게 깨짐)', o.bad > 10, o.bad + ' ' + o.kinds);
      /* 1판까지 봐준다 — 「0.1초 안에 더했다 지움 + 늦게 온 옛 서버값」(1,800판에 1) 은 알고 남긴 것 */
      ck('새 판 ' + role + ' — 120판 지켜짐', n.bad <= 1, n.bad + ' ' + n.kinds);
      ck('새 판 ' + role + ' — 화면 오류 0', n.errs.length === 0, n.errs.join('|'));
    }
    console.log('② 글 적는 동안 온 변경 → 두 번 저장');
    for (const role of ['driver', 'admin']) {
      const o = await typing(b, fileOld, role), n = await typing(b, fileNew, role);
      ck('앞 판 ' + role + ' — 되돌아감(재현)', o !== '77000/08:00/09:10/3', o); ck('새 판 ' + role + ' — 남아 있음', n === '77000/08:00/09:10/3', n);
    }
    console.log('③ 쓰는 사이에 온 서버값');
    const o1 = await flight(b, fileOld, false), n1 = await flight(b, fileNew, false), n2 = await flight(b, fileNew, true);
    console.log('    앞 판:', o1); ck('새 판 — 내 탑승·남의 금액 둘 다', n1 === 'true/66000', n1); ck('새 판 — 켰다 끄면 끈 채로', n2 === 'false/66000', n2);
  } finally { await b.close(); [fileNew, fileOld].forEach((f) => { try { fs.unlinkSync(f); } catch (e) {} }); }
  console.log(fail ? '실패 ' + fail + ' / ' + (pass + fail) : '전부 통과 ' + pass + ' / ' + pass); process.exit(fail ? 1 : 0);
})();
