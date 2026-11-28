const {test}=require('node:test'),assert=require('node:assert/strict');
const Chat=require('../js/chat-contract.js'),core=require('../js/phase1-core.js');
const cats={expense:['Makan','Shopping'],income:['Gaji']};
const op=(text,category=null,type='expense')=>({text,amount:10,date:'2026-11-09',type,category,accountAlias:null,targetId:null,isBill:false});

test('remembered choice fills only an empty category for the same type and active category', () => {
  const memory=Chat.rememberChoice([],{text:'Raihana',type:'expense',category:'Makan'});
  assert.equal(Chat.applyMemory(op('raihana'),memory,cats).category,'Makan');
  assert.equal(Chat.applyMemory(op('Raihana',null,'income'),memory,cats).category,null);
  assert.equal(Chat.applyMemory(op('Raihana','Shopping'),memory,cats).category,'Shopping');
  assert.equal(Chat.applyMemory(op('Raihana'),memory,{expense:['Shopping'],income:[]}).category,null);
});

test('remember replaces the same phrase, forget removes it, storage validation rejects bad rows', () => {
  let m=Chat.rememberChoice([],{text:'Raihana',type:'expense',category:'Makan'});
  m=Chat.rememberChoice(m,{text:'  raihana ',type:'expense',category:'Shopping'});
  assert.equal(m.length,1);assert.equal(m[0].category,'Shopping');
  assert.deepEqual(Chat.forgetChoice(m,0),[]);
  assert.throws(()=>Chat.sanitizeMemory([{key:'x',text:'x',type:'savings',category:'Simpanan'}]));
  assert.throws(()=>core.validateValue('poket_choice_memory_v1',JSON.stringify([{key:'',text:'x',type:'expense',category:'Makan'}])));
  core.validateValue('poket_choice_memory_v1',JSON.stringify(m));
});
