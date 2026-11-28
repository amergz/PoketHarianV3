const {test}=require('node:test'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
test('without session store: 30-day box hidden, remember POST returns login HTML not JSON',async()=>{
 const env={...process.env,PORT:'8796',OWNER_PASSWORD:'fixture-password-0123456789',DEEPSEEK_API_KEY:''};
 for(const k of ['SESSION_SECRET','SESSION_STORE_URL','SESSION_STORE_TOKEN'])delete env[k];
 const child=spawn(process.execPath,['backend/server.mjs'],{env,stdio:['ignore','pipe','pipe']});
 try{
  await new Promise((ok,no)=>{child.stdout.once('data',ok);child.once('exit',c=>no(Error('exit '+c)));});
  const base='http://127.0.0.1:8796';
  const page=await (await fetch(base+'/auth/login')).text();
  assert.doesNotMatch(page,/name="remember"/);assert.match(page,/belum disediakan/);
  const r=await fetch(base+'/auth/login',{method:'POST',redirect:'manual',headers:{'Content-Type':'application/x-www-form-urlencoded',Origin:base},body:'password=fixture-password-0123456789&remember=1'});
  assert.equal(r.status,503);assert.match(r.headers.get('content-type'),/text\/html/);assert.match(await r.text(),/log masuk biasa/);
 }finally{child.kill();}
});
