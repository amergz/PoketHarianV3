const {test}=require('node:test'),assert=require('node:assert/strict');
const G=require('../js/savings-goals.js'),C=require('../js/phase1-core.js');
const tx=(date,type,amount,extra={})=>({id:Math.random(),date,type,amount,text:'x',category:type==='expense'?'Makan':'Simpanan',...extra});

test('goal ETA uses 90-day savings transfers / 3, month-end safe, and deadline needs', () => {
  const today='2026-11-28';
  const list=[tx('2026-09-01','savings',300,{savingsAccountId:'1'}),tx('2026-10-01','savings',300,{savingsAccountId:'1'}),tx('2026-11-01','savings',300,{savingsAccountId:'2'}),tx('2026-08-29','savings',999,{savingsAccountId:'1'})];
  assert.equal(G.monthlyRate(list,null,today),30000);       // RM900/3, 2026-08-29 is outside 90 days
  assert.equal(G.monthlyRate(list,'1',today),20000);
  const goal={target:300000,accountId:null,deadline:'2027-05-28'};
  const p=G.goalPlan(goal,G.goalCurrent(goal,[{id:1,amount:500},{id:2,amount:250.5}]),30000,today);
  assert.equal(p.current,75050);assert.equal(p.remaining,224950);assert.equal(p.months,8);assert.equal(p.eta,'2027-07-28');
  assert.equal(p.deadline.daysLeft,181);assert.equal(p.deadline.perDay,1243);assert.equal(p.deadline.onTrack,false);
  assert.equal(G.addMonths('2027-01-31',1),'2027-02-28');
  const none=G.goalPlan({target:1000,deadline:null},0,0,today);assert.equal(none.eta,null);assert.equal(none.months,null);
  assert.equal(G.goalPlan({target:1000,deadline:null},1500,0,today).reached,true);
});

test('week52 and daily30 progress: amounts, due/behind, completion', () => {
  const ch={id:'a',kind:'week52',start:'2026-11-02',unit:100,ticks:[0,1,2]};
  const p=G.challengeProgress(ch,[],'2026-11-28');
  assert.equal(p.saved,600);assert.equal(p.goal,137800);assert.equal(p.due,4);assert.equal(p.behind,1);assert.equal(p.nextAmount,400);assert.equal(p.status,'active');
  const full=G.challengeProgress({...ch,ticks:[...Array(52).keys()]},[],'2026-11-28');assert.equal(full.status,'complete');assert.equal(full.saved,137800);
  const d=G.challengeProgress({id:'b',kind:'daily30',start:'2026-11-28',unit:500,ticks:[0]},[],'2026-11-28');assert.equal(d.due,1);assert.equal(d.behind,0);assert.equal(d.goal,15000);
});

test('no-spend counts only days without expense, ends at month end; cap fails when over', () => {
  const list=[tx('2026-11-02','expense',5),tx('2026-11-02','income',100),tx('2026-11-03','savings',50)];
  const p=G.challengeProgress({id:'n',kind:'nospend',start:'2026-11-01',target:3},list,'2026-11-04');
  assert.equal(p.done,3);assert.equal(p.status,'complete');assert.deepEqual(p.days.map(x=>x.free),[true,false,true,true]);
  const late=G.challengeProgress({id:'n',kind:'nospend',start:'2026-02-01',target:28},[tx('2026-02-10','expense',1)],'2026-03-05');
  assert.equal(late.days.length,28);assert.equal(late.status,'failed');
  const cap=G.challengeProgress({id:'c',kind:'cap',start:'2026-11-04',category:'Makan',cap:2000},[tx('2026-11-03','expense',15),tx('2026-11-10','expense',25)],'2026-11-11');
  assert.equal(cap.weeks[0].start,'2026-11-02');assert.equal(cap.weeks[0].state,'pass');assert.equal(cap.weeks[1].state,'fail');assert.equal(cap.status,'failed');
});

test('weekly quests, streak and XP are recomputed from records', () => {
  const today='2026-11-28'; // Sabtu; minggu bermula Isnin 2026-11-23
  const list=[tx('2026-11-23','savings',10),tx('2026-11-24','expense',5),tx('2026-11-25','income',1),tx('2026-11-26','expense',1),tx('2026-11-27','expense',1),tx('2026-11-16','savings',10),tx('2026-11-09','savings',10)];
  const s=G.stats({goals:[],challenges:[]},list,[],today);
  assert.equal(s.weekStart,'2026-11-23');
  assert.deepEqual(s.quests.map(q=>q.done),[true,true,true]);
  assert.equal(s.streak,3);
  assert.equal(s.xp,70+20+30+20+30); // minggu ini 70, minggu 16hb: transfer+nospend, minggu 9hb: transfer+nospend
  assert.ok(s.badges.find(b=>b.id==='first-save').earned);
  const noCurrent=G.stats({goals:[],challenges:[]},[tx('2026-11-16','savings',10)],[],today);
  assert.equal(noCurrent.streak,1); // minggu semasa belum ada pindahan tidak memutuskan streak
  assert.equal(noCurrent.quests.find(q=>q.id==='nospend').done,false); // minggu tanpa rekod tidak beri XP
  assert.equal(noCurrent.xp,20+30); // hanya minggu 16hb yang ada rekod
});

test('validation rejects bad data; backup accepts valid state and rejects invalid', () => {
  const ok={goals:[{id:'g',name:'Kecemasan',target:300000,accountId:null,deadline:null,emoji:'🛟'}],challenges:[{id:'c',kind:'week52',start:'2026-11-02',unit:100,ticks:[0]}]};
  C.validateValue('poket_savings_play_v1',JSON.stringify(ok));
  assert.throws(()=>C.validateValue('poket_savings_play_v1',JSON.stringify({...ok,challenges:[{id:'c',kind:'week52',start:'2026-11-02',unit:100,ticks:[52]}]})));
  assert.throws(()=>C.validateValue('poket_savings_play_v1',JSON.stringify({...ok,goals:[{...ok.goals[0],target:0}]})));
  assert.throws(()=>G.validate({goals:[],challenges:[{id:'x',kind:'lottery',start:'2026-11-01'}]}));
  assert.ok(C.KEYS.includes('poket_savings_play_v1'));
  const store=new Map([['poket_savings_play_v1',JSON.stringify(ok)],['poket_tx','[]']]);
  const b=C.backup({getItem:k=>store.get(k)??null});assert.equal(b.data.poket_savings_play_v1,JSON.stringify(ok));
  const changes=C.importChanges(b);assert.equal(changes.poket_savings_play_v1,JSON.stringify(ok));
});
