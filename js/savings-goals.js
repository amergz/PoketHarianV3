/* Matlamat, cabaran, quest dan XP Simpanan. Logik tulen: tiada DOM, tiada rangkaian.
   Semua amaun dalam sen. XP dikira semula daripada rekod (tidak disimpan) supaya tidak boleh hilang atau ditipu. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PoketGoals=api;})(globalThis,function(){
 'use strict';
 const cents=n=>Math.round(Number(n||0)*100);
 const day=s=>new Date(s+'T00:00:00Z');
 const iso=x=>x.toISOString().slice(0,10);
 const addDays=(s,n)=>{const x=day(s);x.setUTCDate(x.getUTCDate()+n);return iso(x);};
 const between=(a,b)=>Math.round((day(b)-day(a))/86400000);
 const weekStart=s=>addDays(s,-((day(s).getUTCDay()+6)%7)); // Isnin
 function addMonths(s,n){const [y,m,d]=s.split('-').map(Number);const last=new Date(Date.UTC(y,m-1+n+1,0)).getUTCDate();return iso(new Date(Date.UTC(y,m-1+n,Math.min(d,last))));}
 const monthEnd=s=>iso(new Date(Date.UTC(Number(s.slice(0,4)),Number(s.slice(5,7)),0)));
 const isDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&iso(day(s))===s;

 const TEMPLATES={
  week52:{name:'Cabaran 52 Minggu',emoji:'📅',desc:'Minggu 1 simpan 1× unit, minggu 2 simpan 2× … sehingga minggu 52.',slots:52,amountFor:(i,ch)=>(i+1)*ch.unit,period:7},
  daily30:{name:'Tabung 30 Hari',emoji:'🐷',desc:'Simpan jumlah tetap setiap hari selama 30 hari.',slots:30,amountFor:(i,ch)=>ch.unit,period:1},
  nospend:{name:'Hari Tanpa Belanja',emoji:'🚫',desc:'Kumpul hari tanpa sebarang belanja dalam bulan ini. Dikira automatik: rekod semua belanja supaya kiraan adil.',auto:true},
  cap:{name:'Had Kategori 4 Minggu',emoji:'🎯',desc:'Kekalkan belanja satu kategori di bawah had setiap minggu selama 4 minggu. Dikira automatik.',auto:true}
 };

 // Ringkasan harian sekali sahaja: elak imbas semua transaksi berulang kali.
 function index(tx){const m=new Map();for(const t of tx||[]){if(!isDate(t.date))continue;const e=m.get(t.date)||{any:false,expense:0,savings:0,cat:{}};e.any=true;if(t.type==='expense'){const n=cents(t.amount);e.expense+=n;e.cat[t.category]=(e.cat[t.category]||0)+n;}if(t.type==='savings')e.savings+=cents(t.amount);m.set(t.date,e);}return m;}

 function challengeProgress(ch,tx,today,idx=index(tx)){
  const tpl=TEMPLATES[ch.kind];
  if(ch.kind==='week52'||ch.kind==='daily30'){
   const ticks=[...new Set(ch.ticks||[])].filter(i=>Number.isInteger(i)&&i>=0&&i<tpl.slots);
   const saved=ticks.reduce((n,i)=>n+tpl.amountFor(i,ch),0),total=Array.from({length:tpl.slots},(_,i)=>tpl.amountFor(i,ch)).reduce((a,b)=>a+b,0);
   const due=Math.min(tpl.slots,Math.max(0,Math.floor(between(ch.start,today)/tpl.period)+1));
   const complete=ticks.length===tpl.slots;
   return {done:ticks.length,total:tpl.slots,percent:ticks.length/tpl.slots*100,saved,goal:total,due,behind:Math.max(0,due-ticks.length),ticks,status:complete?'complete':'active',nextAmount:complete?null:tpl.amountFor(Array.from({length:tpl.slots},(_,i)=>i).find(i=>!ticks.includes(i)),ch)};
  }
  if(ch.kind==='nospend'){
   const start=ch.start.slice(0,7)+'-01',end=monthEnd(ch.start),last=today<end?today:end;let free=0;const days=[];
   for(let d=start;d<=last;d=addDays(d,1)){const ok=!(idx.get(d)?.expense>0);days.push({date:d,free:ok});if(ok)free++;}
   const complete=free>=ch.target,ended=today>end;
   return {done:free,total:ch.target,percent:Math.min(100,free/ch.target*100),days,remainingDays:Math.max(0,between(last,end)),status:complete?'complete':ended?'failed':'active'};
  }
  if(ch.kind==='cap'){
   const ws=weekStart(ch.start),weeks=[];
   for(let w=0;w<4;w++){const s=addDays(ws,w*7),e=addDays(s,6);let spent=0;for(let d=s;d<=e&&d<=today;d=addDays(d,1))spent+=idx.get(d)?.cat[ch.category]||0;weeks.push({start:s,end:e,spent,state:s>today?'upcoming':spent>ch.cap?'fail':e<today?'pass':'ongoing'});}
   const passed=weeks.filter(w=>w.state==='pass').length,failed=weeks.some(w=>w.state==='fail');
   return {done:passed,total:4,percent:passed/4*100,weeks,status:failed?'failed':passed===4?'complete':'active'};
  }
  throw Error('Jenis cabaran tidak dikenali.');
 }

 // Kadar simpanan: pindahan simpanan 90 hari terakhir dibahagi 3 → sen sebulan.
 function monthlyRate(tx,accountId,today){const from=addDays(today,-89);let n=0;for(const t of tx||[])if(t.type==='savings'&&t.date>=from&&t.date<=today&&(accountId==null||String(t.savingsAccountId)===String(accountId)))n+=cents(t.amount);return Math.round(n/3);}
 function goalCurrent(goal,accounts){return goal.accountId==null?(accounts||[]).reduce((n,a)=>n+cents(a.amount),0):cents((accounts||[]).find(a=>String(a.id)===String(goal.accountId))?.amount);}

 function goalPlan(goal,current,rate,today){
  const remaining=Math.max(0,goal.target-current),percent=goal.target>0?Math.min(100,current/goal.target*100):100;
  const out={current,remaining,percent,rate,reached:remaining===0,eta:null,months:null,deadline:null};
  if(out.reached)return out;
  if(rate>0){out.months=Math.ceil(remaining/rate);out.eta=addMonths(today,out.months);}
  if(goal.deadline){const left=between(today,goal.deadline);out.deadline=left<=0?{overdue:true,daysLeft:left}:{overdue:false,daysLeft:left,perDay:Math.ceil(remaining/left),perWeek:Math.ceil(remaining*7/left),perMonth:Math.ceil(remaining*30.4375/left),onTrack:rate>=Math.ceil(remaining*30.4375/left)};}
  return out;
 }

 const QUESTS=[
  {id:'transfer',title:'Buat sekurang-kurangnya 1 pindahan simpanan',xp:20,target:1,count:days=>days.filter(e=>e?.savings>0).length},
  // Minggu tanpa sebarang rekod tidak dikira: elak ganjaran kerana tidak merekod.
  {id:'nospend',title:'2 hari tanpa belanja (minggu yang direkod)',xp:30,target:2,count:days=>days.some(e=>e?.any)?days.filter(e=>!(e?.expense>0)).length:0},
  {id:'log',title:'Rekod transaksi pada 5 hari berbeza',xp:20,target:5,count:days=>days.filter(e=>e?.any).length}
 ];
 function weekQuests(ws,today,idx){const days=[];for(let d=ws;d<=addDays(ws,6)&&d<=today;d=addDays(d,1))days.push(idx.get(d));return QUESTS.map(q=>{const p=Math.min(q.target,q.count(days));return {id:q.id,title:q.title,xp:q.xp,target:q.target,progress:p,done:p>=q.target};});}

 const LEVELS=[[0,'Pemula Tabung'],[100,'Penabung Muda'],[250,'Pejuang Jimat'],[500,'Pakar Bajet'],[900,'Raja Tabung'],[1500,'Sultan Simpanan'],[2500,'Legenda Poket']];
 function stats(state,tx,accounts,today){
  const idx=index(tx),cur=weekStart(today),dates=[...idx.keys()].sort();
  let first=dates.length?weekStart(dates[0]):cur;const floor=addDays(cur,-7*103);if(first<floor)first=floor;
  let xp=0,questsDone=0;for(let w=first;w<=cur;w=addDays(w,7))for(const q of weekQuests(w,today,idx))if(q.done){xp+=q.xp;questsDone++;}
  const challenges=(state.challenges||[]).map(ch=>({ch,p:challengeProgress(ch,tx,today,idx)}));
  for(const {p} of challenges){xp+=(p.ticks?.length||0)*5;if(p.status==='complete')xp+=100;}
  const goals=(state.goals||[]).map(g=>({g,plan:goalPlan(g,goalCurrent(g,accounts),monthlyRate(tx,g.accountId,today),today)}));
  for(const {plan} of goals)if(plan.reached)xp+=150;
  // Streak: minggu berturut-turut dengan pindahan simpanan; minggu semasa yang belum ada pindahan tidak memutuskannya.
  let streak=0,w=cur;const hasSave=ws=>{for(let d=ws;d<=addDays(ws,6);d=addDays(d,1))if(idx.get(d)?.savings>0)return true;return false;};
  if(!hasSave(w))w=addDays(w,-7);while(w>=first&&hasSave(w)){streak++;w=addDays(w,-7);}
  let li=0;while(li+1<LEVELS.length&&xp>=LEVELS[li+1][0])li++;
  const next=LEVELS[li+1]?.[0]??null;
  const anySaving=[...idx.values()].some(e=>e.savings>0),maxNoSpend=Math.max(0,...challenges.filter(x=>x.ch.kind==='nospend').map(x=>x.p.done));
  const badges=[
   {id:'first-goal',emoji:'🎯',name:'Matlamat Pertama',earned:goals.length>0},
   {id:'first-save',emoji:'💰',name:'Pindahan Pertama',earned:anySaving},
   {id:'streak4',emoji:'🔥',name:'Streak 4 Minggu',earned:streak>=4},
   {id:'halfway',emoji:'🌗',name:'Separuh Jalan',earned:goals.some(x=>x.plan.percent>=50)||challenges.some(x=>x.p.percent>=50&&x.p.ticks)},
   {id:'nospend10',emoji:'🧘',name:'10 Hari Tanpa Belanja',earned:maxNoSpend>=10},
   {id:'challenge',emoji:'🏆',name:'Juara Cabaran',earned:challenges.some(x=>x.p.status==='complete')},
   {id:'goal',emoji:'👑',name:'Sasaran Tercapai',earned:goals.some(x=>x.plan.reached)}
  ];
  return {xp,level:li+1,title:LEVELS[li][1],levelFloor:LEVELS[li][0],nextLevel:next,streak,questsDone,quests:weekQuests(cur,today,idx),weekStart:cur,challenges,goals,badges};
 }

 function validate(v){
  const obj=x=>x&&typeof x==='object'&&!Array.isArray(x),int=x=>Number.isSafeInteger(x)&&x>=0;
  if(!obj(v)||!Array.isArray(v.goals)||!Array.isArray(v.challenges)||v.goals.length>50||v.challenges.length>50)throw Error('Data cabaran simpanan tidak sah.');
  for(const g of v.goals)if(!obj(g)||typeof g.id!=='string'||typeof g.name!=='string'||!g.name.trim()||g.name.length>60||!int(g.target)||g.target<=0||!(g.accountId==null||typeof g.accountId==='string')||!(g.deadline==null||isDate(g.deadline))||typeof g.emoji!=='string'||g.emoji.length>8)throw Error('Matlamat simpanan tidak sah.');
  for(const c of v.challenges){if(!obj(c)||typeof c.id!=='string'||!TEMPLATES[c.kind]||!isDate(c.start))throw Error('Cabaran tidak sah.');
   if((c.kind==='week52'||c.kind==='daily30')&&(!int(c.unit)||c.unit<=0||!Array.isArray(c.ticks)||c.ticks.some(i=>!Number.isInteger(i)||i<0||i>=TEMPLATES[c.kind].slots)))throw Error('Cabaran tabung tidak sah.');
   if(c.kind==='nospend'&&(!Number.isInteger(c.target)||c.target<1||c.target>31))throw Error('Sasaran hari tidak sah.');
   if(c.kind==='cap'&&(typeof c.category!=='string'||!c.category||!int(c.cap)))throw Error('Had kategori tidak sah.');}
  return v;
 }
 return {TEMPLATES,LEVELS,cents,weekStart,addMonths,monthEnd,index,challengeProgress,monthlyRate,goalCurrent,goalPlan,weekQuests,stats,validate};
});
