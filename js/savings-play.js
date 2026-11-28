/* UI Matlamat & Cabaran dalam tab Simpanan. Logik dalam savings-goals.js.
   Tanda "selesai" tidak memindahkan wang: pindahan sebenar direkod melalui borang + (Pindahan Simpanan). */
const PLAY_KEY='poket_savings_play_v1';
let playForm=null; // 'goal' | template kind | null
function loadPlay(){try{return PoketGoals.validate(JSON.parse(localStorage.getItem(PLAY_KEY)||'{"goals":[],"challenges":[]}'));}catch{return {goals:[],challenges:[],broken:true};}}
function savePlay(state){const {broken,...clean}=state;PoketCore.write(localStorage,{[PLAY_KEY]:JSON.stringify(PoketGoals.validate(clean))});}
const playMoney=n=>'RM'+(n/100).toLocaleString('en-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const playMonth=s=>new Intl.DateTimeFormat('ms-MY',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(s+'T00:00:00Z'));
const playDate=s=>new Intl.DateTimeFormat('ms-MY',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(s+'T00:00:00Z'));
function h(tag,attrs={},...kids){const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')e.className=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v);}for(const k of kids.flat())if(k!=null&&k!==false)e.append(k);return e;}
function bar(percent,cls=''){return h('div',{class:'sp-bar '+cls,role:'progressbar','aria-valuemin':'0','aria-valuemax':'100','aria-valuenow':String(Math.round(percent))},h('span',{style:'width:'+Math.max(2,Math.min(100,percent))+'%'}));}

function celebrate(text){
 const host=h('div',{class:'sp-celebrate',role:'status'},h('p',{},text));
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(let i=0;i<24;i++)host.append(h('i',{style:`left:${Math.random()*100}%;animation-delay:${Math.random()*.6}s`},['🎉','✨','💰','🪙'][i%4]));
 document.body.append(host);setTimeout(()=>host.remove(),2600);
}
function openSavingsTransfer(amount,label,accountId){
 prepareNewTx();setInputType('savings');
 document.getElementById('input-amount').value=(amount/100).toFixed(2);
 document.getElementById('input-text').value=label;
 const sel=document.getElementById('input-savings-account');if(sel&&accountId!=null)sel.value=String(accountId);
}
// Ubah keadaan, simpan, kemudian raikan apa-apa yang baru siap (bukan yang memang sudah siap).
function playUpdate(mutate){
 const state=loadPlay();if(state.broken){alert('Data cabaran rosak; tidak diubah. Import backup untuk pulihkan.');return;}
 const today=PoketCore.malaysiaDate(),before=PoketGoals.stats(state,transactions,savingsAccounts,today);
 mutate(state);
 try{savePlay(state);}catch(e){alert(e.message);return;}
 const after=PoketGoals.stats(state,transactions,savingsAccounts,today);
 const was=new Set(before.challenges.filter(x=>x.p.status==='complete').map(x=>x.ch.id));
 const won=after.challenges.find(x=>x.p.status==='complete'&&!was.has(x.ch.id));
 if(won)celebrate(PoketGoals.TEMPLATES[won.ch.kind].emoji+' Cabaran selesai! +100 XP');
 else if(after.level>before.level)celebrate('⬆️ Naik ke Tahap '+after.level+': '+after.title);
 renderSavingsPlay();
}

function renderSavingsPlay(){
 const host=document.getElementById('savings-play');if(!host||typeof PoketGoals==='undefined')return;
 const state=loadPlay(),today=PoketCore.malaysiaDate(),s=PoketGoals.stats(state,transactions,savingsAccounts,today);
 host.replaceChildren();
 if(state.broken)host.append(h('p',{class:'sp-note sp-warn'},'Data cabaran tidak dapat dibaca. Tiada apa dipadam; import backup untuk memulihkannya.'));

 // Tahap & XP
 const span=s.nextLevel===null?1:s.nextLevel-s.levelFloor,into=s.xp-s.levelFloor;
 host.append(h('section',{class:'sp-hero'},
  h('div',{class:'sp-hero-top'},h('div',{},h('p',{class:'sp-kicker'},'Tahap '+s.level),h('h3',{},s.title)),h('div',{class:'sp-streak',title:'Minggu berturut-turut dengan pindahan simpanan'},'🔥 ',h('b',{},String(s.streak)),' minggu')),
  bar(s.nextLevel===null?100:into/span*100,'sp-bar-light'),
  h('p',{class:'sp-hero-xp'},s.xp+' XP'+(s.nextLevel===null?' · Tahap maksimum':' · '+(s.nextLevel-s.xp)+' XP lagi ke tahap seterusnya'))));

 // Quest minggu ini
 const qDone=s.quests.filter(q=>q.done).length;
 host.append(h('section',{class:'sp-card'},
  h('div',{class:'sp-head'},h('h3',{},'⚔️ Quest Minggu Ini'),h('span',{class:'sp-pill'},qDone+'/'+s.quests.length)),
  h('ul',{class:'sp-quests'},s.quests.map(q=>h('li',{class:q.done?'done':''},h('span',{class:'sp-check','aria-hidden':'true'},q.done?'✓':''),h('span',{class:'sp-quest-title'},q.title,h('small',{},q.progress+'/'+q.target)),h('span',{class:'sp-xp'},'+'+q.xp+' XP')))),
  h('p',{class:'sp-note'},'Dikira automatik daripada rekod minggu '+playDate(s.weekStart)+' (Isnin) hingga Ahad.')));

 // Matlamat
 const goals=h('section',{class:'sp-card'},h('div',{class:'sp-head'},h('h3',{},'🎯 Matlamat'),h('button',{type:'button',class:'sp-btn sp-btn-soft',onclick:()=>{playForm=playForm==='goal'?null:'goal';renderSavingsPlay();}},playForm==='goal'?'Tutup':'+ Tambah')));
 if(playForm==='goal')goals.append(goalForm());
 if(!s.goals.length&&playForm!=='goal')goals.append(h('p',{class:'sp-empty'},'Belum ada matlamat. Contoh: Tabung kecemasan RM3,000 atau Percutian RM1,500.'));
 for(const {g,plan} of s.goals)goals.append(goalCard(g,plan));
 host.append(goals);

 // Cabaran
 const ch=h('section',{class:'sp-card'},h('div',{class:'sp-head'},h('h3',{},'🏁 Cabaran')));
 const active=s.challenges.filter(x=>x.p.status==='active'),ended=s.challenges.filter(x=>x.p.status!=='active');
 for(const x of [...active,...ended])ch.append(challengeCard(x.ch,x.p,today));
 ch.append(h('p',{class:'sp-sub'},'Mula cabaran baharu'));
 const grid=h('div',{class:'sp-templates'});
 for(const [kind,t] of Object.entries(PoketGoals.TEMPLATES)){const running=active.some(x=>x.ch.kind===kind);grid.append(h('button',{type:'button',class:'sp-template'+(playForm===kind?' open':''),disabled:running,onclick:()=>{playForm=playForm===kind?null:kind;renderSavingsPlay();}},h('span',{class:'sp-emoji'},t.emoji),h('b',{},t.name),h('small',{},running?'Sedang berjalan':t.desc)));}
 ch.append(grid);
 if(PoketGoals.TEMPLATES[playForm])ch.append(challengeForm(playForm,today));
 host.append(ch);

 // Lencana
 host.append(h('section',{class:'sp-card'},h('div',{class:'sp-head'},h('h3',{},'🏅 Lencana'),h('span',{class:'sp-pill'},s.badges.filter(b=>b.earned).length+'/'+s.badges.length)),
  h('div',{class:'sp-badges'},s.badges.map(b=>h('div',{class:'sp-badge'+(b.earned?' earned':''),title:b.earned?'Diperoleh':'Belum diperoleh'},h('span',{},b.emoji),h('small',{},b.name))))));
}

function goalCard(g,plan){
 const acc=g.accountId==null?'Semua akaun':(savingsAccounts.find(a=>String(a.id)===g.accountId)?.name||'Akaun dipadam');
 const lines=[];
 if(plan.reached)lines.push(h('p',{class:'sp-good'},'🎉 Sasaran tercapai!'));
 else{
  lines.push(h('p',{},'Baki ',h('b',{},playMoney(plan.remaining)),' lagi.'));
  lines.push(plan.eta?h('p',{},'Pada kadar ',h('b',{},playMoney(plan.rate)+'/bulan'),', anggaran capai ',h('b',{},playMonth(plan.eta)),' (~'+plan.months+' bulan).'):h('p',{class:'sp-muted'},'Belum ada pindahan simpanan dalam 90 hari terakhir, jadi tempoh belum boleh dianggar.'));
  if(plan.deadline)lines.push(plan.deadline.overdue?h('p',{class:'sp-warn'},'Tarikh sasaran '+playDate(g.deadline)+' sudah lepas.'):h('div',{class:'sp-need'},h('p',{},'Untuk capai sebelum ',h('b',{},playDate(g.deadline)),' ('+plan.deadline.daysLeft+' hari):'),h('div',{class:'sp-need-grid'},h('span',{},h('b',{},playMoney(plan.deadline.perDay)),'/hari'),h('span',{},h('b',{},playMoney(plan.deadline.perWeek)),'/minggu'),h('span',{},h('b',{},playMoney(plan.deadline.perMonth)),'/bulan')),h('p',{class:plan.deadline.onTrack?'sp-good':'sp-warn'},plan.deadline.onTrack?'✅ Kadar semasa mencukupi.':'⚠️ Kadar semasa belum cukup; tambah '+playMoney(plan.deadline.perMonth-plan.rate)+'/bulan.')));
 }
 const milestones=[25,50,75,100].map(m=>h('span',{class:plan.percent>=m?'hit':''},m+'%'));
 return h('article',{class:'sp-goal'},
  h('div',{class:'sp-goal-top'},h('span',{class:'sp-emoji'},g.emoji),h('div',{class:'sp-grow'},h('b',{},g.name),h('small',{},acc)),h('span',{class:'sp-amount'},playMoney(plan.current),h('small',{},'/ '+playMoney(g.target)))),
  bar(plan.percent,plan.reached?'sp-bar-done':''),h('div',{class:'sp-milestones'},milestones),...lines,
  h('p',{class:'sp-note'},'Kadar = pindahan simpanan 90 hari terakhir ÷ 3. Ini anggaran, bukan jaminan.'),
  h('div',{class:'sp-actions'},plan.reached?null:h('button',{type:'button',class:'sp-btn',onclick:()=>openSavingsTransfer(plan.deadline&&!plan.deadline.overdue?plan.deadline.perWeek:Math.min(plan.remaining,10000),'Simpan untuk '+g.name,g.accountId)},'💸 Rekod pindahan'),
   h('button',{type:'button',class:'sp-btn sp-btn-ghost',onclick:()=>{if(confirm('Padam matlamat "'+g.name+'"? Wang simpanan tidak terjejas.'))playUpdate(st=>{st.goals=st.goals.filter(x=>x.id!==g.id);});}},'Padam')));
}

function goalForm(){
 const emojis=['🎯','🛟','🏠','🚗','✈️','💍','📱','🎓'];let emoji=emojis[0];
 const name=h('input',{type:'text',maxlength:'60',required:true,placeholder:'cth. Tabung kecemasan'}),target=h('input',{type:'number',inputmode:'decimal',min:'1',step:'0.01',required:true,placeholder:'3000'}),deadline=h('input',{type:'date',min:PoketCore.malaysiaDate()});
 const account=h('select',{},h('option',{value:''},'Semua akaun simpanan'),savingsAccounts.map(a=>h('option',{value:String(a.id)},a.name)));
 const picks=h('div',{class:'sp-emoji-pick',role:'radiogroup','aria-label':'Ikon'},emojis.map(e=>h('button',{type:'button',role:'radio','aria-checked':e===emoji?'true':'false',onclick:ev=>{emoji=e;for(const b of picks.children)b.setAttribute('aria-checked',String(b===ev.currentTarget));}},e)));
 return h('form',{class:'sp-form',onsubmit:ev=>{ev.preventDefault();const amount=Math.round(Number(target.value)*100);if(!name.value.trim()||!(amount>0)){alert('Isi nama dan jumlah sasaran.');return;}playForm=null;playUpdate(st=>st.goals.push({id:crypto.randomUUID(),name:name.value.trim(),target:amount,accountId:account.value||null,deadline:deadline.value||null,emoji}));}},
  h('label',{},'Nama',name),h('label',{},'Sasaran (RM)',target),h('label',{},'Akaun',account),h('label',{},'Tarikh sasaran (pilihan)',deadline),h('div',{},h('span',{class:'sp-label'},'Ikon'),picks),h('button',{type:'submit',class:'sp-btn'},'Simpan matlamat'));
}

function challengeForm(kind,today){
 const t=PoketGoals.TEMPLATES[kind],fields=[];let read;
 if(kind==='week52'){const unit=h('select',{},[1,2,5].map(n=>h('option',{value:String(n*100)},'RM'+n+' × nombor minggu (jumlah '+playMoney(n*137800)+')')));fields.push(h('label',{},'Unit',unit));read=()=>({unit:Number(unit.value),ticks:[]});}
 if(kind==='daily30'){const unit=h('input',{type:'number',inputmode:'decimal',min:'0.5',step:'0.01',value:'5'});fields.push(h('label',{},'Jumlah sehari (RM)',unit));read=()=>{const n=Math.round(Number(unit.value)*100);return n>0?{unit:n,ticks:[]}:null;};}
 if(kind==='nospend'){const days=Number(PoketGoals.monthEnd(today).slice(8)),target=h('input',{type:'number',min:'1',max:String(days),value:String(Math.min(10,days))});fields.push(h('label',{},'Sasaran hari tanpa belanja ('+playMonth(today)+')',target));read=()=>{const n=Number(target.value);return Number.isInteger(n)&&n>=1&&n<=days?{target:n}:null;};}
 if(kind==='cap'){const cats=currentCategories().expense,cat=h('select',{},cats.map(c=>h('option',{value:c},c))),cap=h('input',{type:'number',inputmode:'decimal',min:'0',step:'0.01',value:'50'});fields.push(h('label',{},'Kategori',cat),h('label',{},'Had seminggu (RM)',cap));read=()=>{const n=Math.round(Number(cap.value)*100);return cat.value&&n>=0?{category:cat.value,cap:n}:null;};}
 return h('form',{class:'sp-form',onsubmit:ev=>{ev.preventDefault();const extra=read();if(!extra){alert('Semak nilai cabaran.');return;}playForm=null;playUpdate(st=>st.challenges.push({id:crypto.randomUUID(),kind,start:kind==='nospend'?today.slice(0,7)+'-01':today,...extra}));celebrate(t.emoji+' Cabaran bermula. Semoga berjaya!');}},
  h('p',{class:'sp-sub'},t.emoji+' '+t.name),h('p',{class:'sp-note'},t.desc),...fields,h('button',{type:'submit',class:'sp-btn'},'Mula cabaran'));
}

function challengeCard(c,p,today){
 const t=PoketGoals.TEMPLATES[c.kind],body=[];
 const statusText={complete:'🏆 Selesai',failed:'Tamat',active:'Sedang berjalan'}[p.status];
 if(c.kind==='week52'||c.kind==='daily30'){
  body.push(h('p',{},'Disimpan ',h('b',{},playMoney(p.saved)),' daripada '+playMoney(p.goal)+'.'));
  if(p.status==='active')body.push(h('p',{class:p.behind?'sp-warn':'sp-good'},p.behind?'Ketinggalan '+p.behind+' '+(c.kind==='week52'?'minggu':'hari')+'. Kejar sikit-sikit!':'Ikut jadual 👍'));
  const unit=c.kind==='week52'?'Minggu':'Hari',grid=h('div',{class:'sp-ticks'});
  for(let i=0;i<t.slots;i++){const done=p.ticks.includes(i),amt=t.amountFor(i,c);grid.append(h('button',{type:'button',class:'sp-tick'+(done?' done':'')+(i<p.due&&!done?' due':''),'aria-pressed':String(done),'aria-label':unit+' '+(i+1)+', '+playMoney(amt)+(done?', selesai':''),onclick:()=>playUpdate(st=>{const x=st.challenges.find(y=>y.id===c.id);x.ticks=done?x.ticks.filter(n=>n!==i):[...x.ticks,i];})},h('b',{},String(i+1)),h('small',{},'RM'+(amt/100).toFixed(amt%100?2:0))));}
  body.push(grid,h('p',{class:'sp-note'},'Tanda kotak selepas anda benar-benar menyimpan. Tanda tidak memindahkan wang.'));
  if(p.nextAmount!=null)body.push(h('div',{class:'sp-actions'},h('button',{type:'button',class:'sp-btn',onclick:()=>openSavingsTransfer(p.nextAmount,t.name,null)},'💸 Rekod pindahan '+playMoney(p.nextAmount))));
 }
 if(c.kind==='nospend'){
  body.push(h('p',{},h('b',{},p.done+' hari'),' tanpa belanja daripada sasaran '+c.target+' ('+playMonth(c.start)+').'));
  body.push(h('div',{class:'sp-days'},p.days.map(d=>h('span',{class:d.free?'free':'',title:playDate(d.date)},String(Number(d.date.slice(8)))))));
  if(p.status==='active')body.push(h('p',{class:'sp-note'},'Perlu '+Math.max(0,c.target-p.done)+' hari lagi; berbaki '+p.remainingDays+' hari dalam bulan ini.'));
 }
 if(c.kind==='cap'){
  body.push(h('p',{},'Had ',h('b',{},playMoney(c.cap)),' seminggu untuk ',h('b',{},c.category),'.'));
  body.push(h('ul',{class:'sp-weeks'},p.weeks.map((w,i)=>h('li',{class:w.state},h('span',{},'Minggu '+(i+1)),h('span',{},w.state==='upcoming'?'—':playMoney(w.spent)),h('span',{},{pass:'✅',fail:'❌',ongoing:'⏳',upcoming:'·'}[w.state])))));
 }
 return h('article',{class:'sp-challenge '+p.status},
  h('div',{class:'sp-goal-top'},h('span',{class:'sp-emoji'},t.emoji),h('div',{class:'sp-grow'},h('b',{},t.name),h('small',{},statusText+' · '+p.done+'/'+p.total)),
   h('button',{type:'button',class:'sp-btn sp-btn-ghost',onclick:()=>{if(confirm('Buang cabaran ini? Rekod transaksi tidak terjejas.'))playUpdate(st=>{st.challenges=st.challenges.filter(x=>x.id!==c.id);});}},'Buang')),
  bar(p.percent,p.status==='complete'?'sp-bar-done':''),...body);
}
