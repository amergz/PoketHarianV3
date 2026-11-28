const {test}=require('node:test'),assert=require('node:assert/strict');
const C=require('../js/phase1-core.js');

// Mocked DeepSeek: no paid call. Checks the general-answer path end to end through extract().
test('general question answered via intent other, app guide in prompt, no transaction', async () => {
  const {extract,systemPrompt}=await import('../backend/deepseek.mjs');
  assert.match(systemPrompt,/PANDUAN APLIKASI POKET HARIAN/);
  assert.match(systemPrompt,/Limit Harian/);
  const answer='Kaedah 50/30/20: 50% keperluan, 30% kehendak, 20% simpanan. '.repeat(10).trim();
  let sent;
  const fetchImpl=async(url,o)=>{sent=JSON.parse(o.body);return {ok:true,status:200,json:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify({intent:'other',operations:[],clarification:answer,query:null,analysis:null})}}]})};};
  const payload={schemaVersion:2,requestId:'general-1',message:'Apa itu kaedah 50/30/20?',referenceDate:C.malaysiaDate(),timeZone:'Asia/Kuala_Lumpur',categories:{expense:['Makan'],income:['Gaji']},context:[],recent:[],accounts:[],pending:[]};
  const r=await extract(payload,{fetchImpl,key:'fixture-only',maxAttempts:1});
  assert.equal(sent.messages[0].role,'system');
  assert.equal(r.result.intent,'other');
  assert.equal(r.result.operations.length,0);
  assert.ok(r.result.clarification.length>500);
});
